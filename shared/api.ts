import { CSRF_HEADER_NAME, clearCsrfTokenCache, ensureCsrfToken, fetchCsrfToken } from './auth';
import { unwrapApiData } from './runtime';

type ApiClient = {
  (config: any): Promise<any>;
  interceptors: {
    request: {
      use: (fulfilled: (config: any) => any | Promise<any>) => void;
    };
    response: {
      use: (fulfilled: (response: any) => any, rejected: (error: any) => any) => void;
    };
  };
  post: (url: string, body?: any) => Promise<any>;
};

const SAFE_METHODS = new Set(['get', 'head', 'options']);

const isSafeMethod = (method?: string) => SAFE_METHODS.has(String(method || 'get').toLowerCase());

export const attachApiClientBehavior = (api: ApiClient, refreshPath: string) => {
  api.interceptors.request.use(async (config) => {
    if (!isSafeMethod(config.method)) {
      const csrfToken = await ensureCsrfToken();
      if (csrfToken) {
        config.headers = config.headers ?? {};
        config.headers[CSRF_HEADER_NAME] = csrfToken;
      }
    }

    if (typeof FormData !== 'undefined' && config.data instanceof FormData && config.headers) {
      if (typeof config.headers.delete === 'function') {
        config.headers.delete('Content-Type');
        config.headers.delete('content-type');
      } else {
        delete config.headers['Content-Type'];
        delete config.headers['content-type'];
      }
    }

    return config;
  });

  api.interceptors.response.use(
    (response) => {
      response.data = unwrapApiData(response.data);
      return response;
    },
    async (error) => {
        const originalRequest = error.config as { url?: string; _retry?: boolean; _csrfRetry?: boolean; headers?: Record<string, string> };
      const requestUrl = String(originalRequest?.url || '');
      const isRefreshRequest = requestUrl.includes(refreshPath);
      const isAuthCredentialRequest = /\/(login|register|forgot-password|reset-password|verify-otp|resend-otp)(\?|$)/.test(requestUrl);
      const errorCode = error.response?.data?.code;

        if (
          error.response?.status === 403
          && errorCode === 'CSRF_TOKEN_INVALID'
          && originalRequest
          && !originalRequest._csrfRetry
        ) {
          originalRequest._csrfRetry = true;
          try {
            clearCsrfTokenCache();
            const freshToken = await fetchCsrfToken();
            if (freshToken) {
              originalRequest.headers = originalRequest.headers ?? {};
              originalRequest.headers[CSRF_HEADER_NAME] = freshToken;
            }
            return api(originalRequest);
          } catch {
            return Promise.reject(error);
          }
        }

        if (
          error.response?.status === 401
          && originalRequest
          && !originalRequest._retry
          && !isRefreshRequest
          && !isAuthCredentialRequest
        ) {
          originalRequest._retry = true;
          try {
            await api.post(refreshPath);
            return api(originalRequest);
          } catch {
            return Promise.reject(error);
          }
        }

      return Promise.reject(error);
    }
  );

  return api;
};
