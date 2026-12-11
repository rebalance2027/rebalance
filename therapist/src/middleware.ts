import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getApiBaseUrl } from './lib/runtime';
import { CSRF_HEADER_NAME } from '../../shared/auth';

const PUBLIC_AUTH_PATHS = new Set(['/login', '/forgot-password', '/reset-password']);

const canShareApiCookies = (request: NextRequest) => {
  try {
    const apiHost = new URL(getApiBaseUrl()).hostname;
    const reqHost = request.nextUrl.hostname;
    if (reqHost === apiHost) return true;
    const isLocal = (h: string) => h === 'localhost' || h === '127.0.0.1';
    if (isLocal(reqHost) && isLocal(apiHost)) return true;
    const apiDomain = apiHost.split('.').slice(-3).join('.');
    return Boolean(apiDomain && reqHost.endsWith(`.${apiDomain}`));
  } catch {
    return true;
  }
};

const hasTherapistCookies = (request: NextRequest) => {
  const accessToken = request.cookies.get('therapistAccessToken')?.value;
  const refreshToken = request.cookies.get('therapistRefreshToken')?.value;
  return Boolean(accessToken || refreshToken);
};

// Try /therapist-auth/me. If the access token is expired (401), silently refresh
// it first. Returns whether valid and any new cookies from the refresh.
const resolveTherapistAuth = async (
  request: NextRequest,
): Promise<{ isValid: boolean; setCookieHeaders?: string[] }> => {
  const cookieHeader = request.headers.get('cookie') || '';
  const resolveCsrfToken = async () => {
    const cookieToken = request.cookies.get('csrfToken')?.value;
    if (cookieToken) return cookieToken;

    const csrfRes = await fetch(`${getApiBaseUrl()}/auth/csrf`, {
      headers: { cookie: cookieHeader },
      cache: 'no-store',
    });

    if (!csrfRes.ok) return null;
    const payload = await csrfRes.json();
    return payload?.data?.csrfToken || payload?.csrfToken || null;
  };

  try {
    const meRes = await fetch(`${getApiBaseUrl()}/therapist-auth/me`, {
      headers: { cookie: cookieHeader },
      cache: 'no-store',
    });

    if (meRes.ok) return { isValid: true };

    // Non-401 (e.g. 403 suspended) — not recoverable.
    if (meRes.status !== 401) return { isValid: false };

    // Access token expired — try the refresh endpoint.
    const csrfToken = await resolveCsrfToken();
    const refreshRes = await fetch(`${getApiBaseUrl()}/therapist-auth/refresh`, {
      method: 'POST',
      headers: {
        cookie: cookieHeader,
        ...(csrfToken ? { [CSRF_HEADER_NAME]: csrfToken } : {}),
      },
      cache: 'no-store',
    });

    if (!refreshRes.ok) return { isValid: false };

    const headersWithGetSetCookie = refreshRes.headers as Headers & { getSetCookie?: () => string[] };
    const setCookieHeaders = typeof headersWithGetSetCookie.getSetCookie === 'function'
      ? headersWithGetSetCookie.getSetCookie()
      : (refreshRes.headers.get('set-cookie') ? [refreshRes.headers.get('set-cookie')!] : []);
    return { isValid: true, setCookieHeaders };
  } catch {
    return { isValid: false };
  }
};

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isAuthenticated = hasTherapistCookies(request);

  if (PUBLIC_AUTH_PATHS.has(pathname)) {
    if (pathname === '/login' && isAuthenticated) {
      const { isValid } = await resolveTherapistAuth(request);
      if (isValid) return NextResponse.redirect(new URL('/availability', request.url));
    }
    return NextResponse.next();
  }

  if (!canShareApiCookies(request)) {
    return NextResponse.next();
  }

  if (!isAuthenticated) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  const { isValid, setCookieHeaders } = await resolveTherapistAuth(request);

  if (!isValid) {
    return NextResponse.redirect(new URL('/login?reason=unauthorized', request.url));
  }

  const response = NextResponse.next();
  // Forward refreshed cookies so the browser gets the new access token
  // without the therapist being logged out every 15 minutes.
  if (setCookieHeaders?.length) {
    setCookieHeaders.forEach((cookie) => response.headers.append('set-cookie', cookie));
  }
  return response;
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|images|favicon.ico).*)',
  ],
};
