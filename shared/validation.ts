export type FormErrors<T extends string = string> = Partial<Record<T, string>>;

export const NAME_MIN_LENGTH = 2;
export const PASSWORD_MIN_LENGTH = 8;
export const OTP_LENGTH = 6;

export const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const otpPattern = /^\d{6}$/;
export const isoDatePattern = /^\d{4}-\d{2}-\d{2}$/;

export function validateNameField(value: string, label = 'Full name'): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return `${label} is required.`;
  if (trimmed.length < NAME_MIN_LENGTH) return `${label} must be at least ${NAME_MIN_LENGTH} characters.`;
  return undefined;
}

export function validateEmailField(value: string, label = 'Email'): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return `${label} is required.`;
  if (!emailPattern.test(trimmed)) return 'Enter a valid email address.';
  return undefined;
}

export function validatePasswordField(
  value: string,
  options?: { minLength?: number; label?: string; required?: boolean }
): string | undefined {
  const minLength = options?.minLength ?? PASSWORD_MIN_LENGTH;
  const label = options?.label ?? 'Password';
  const required = options?.required ?? true;
  if (!value) return required ? `${label} is required.` : undefined;
  if (value.length < minLength) return `${label} must be at least ${minLength} characters long.`;
  return undefined;
}

export function getErrorMessages<T extends string>(errors: Partial<Record<T, string | undefined>>) {
  return Object.values(errors).filter((value): value is string => Boolean(value));
}

export function hasErrors<T extends string>(errors: Partial<Record<T, string | undefined>>) {
  return getErrorMessages(errors).length > 0;
}

type ApiErrorShape = {
  error?: string;
  message?: string;
};

type AxiosLikeError = {
  response?: {
    data?: ApiErrorShape;
  };
};

export function getApiErrorMessage(error: unknown, fallback: string) {
  const responseError = (error as AxiosLikeError)?.response?.data;
  if (responseError?.error || responseError?.message) {
    return responseError.error || responseError.message || fallback;
  }
  if (error instanceof Error && !('isAxiosError' in error) && error.message) {
    return error.message;
  }
  return fallback;
}

export function isValidUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}
