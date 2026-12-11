import rateLimit from 'express-rate-limit';
import { sendError } from '../lib/http';

const buildLimiter = (
    windowMs: number,
    max: number,
    code: string,
    message: string,
    options?: { skipSuccessfulRequests?: boolean; skipPaths?: string[] }
) => rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: options?.skipSuccessfulRequests ?? false,
    skip: (req) => req.method.toUpperCase() === 'OPTIONS' || Boolean(options?.skipPaths?.includes(req.path)),
    handler: (_req, res) => sendError(res, 429, message, { code }),
});

export const apiLimiter = buildLimiter(15 * 60 * 1000, 2000, 'RATE_LIMIT_API', 'Too many requests. Please try again shortly.', {
    skipPaths: ['/api/health', '/api/health/ready'],
});
export const authLimiter = buildLimiter(15 * 60 * 1000, 20, 'RATE_LIMIT_AUTH', 'Too many authentication attempts. Please wait before trying again.', {
    skipSuccessfulRequests: true,
});
export const otpLimiter = buildLimiter(10 * 60 * 1000, 8, 'RATE_LIMIT_OTP', 'Too many verification attempts. Please wait before requesting another code.');
export const bookingLimiter = buildLimiter(10 * 60 * 1000, 30, 'RATE_LIMIT_BOOKING', 'Too many booking requests. Please slow down and try again.');
export const contactLimiter = buildLimiter(15 * 60 * 1000, 10, 'RATE_LIMIT_CONTACT', 'Too many contact submissions. Please wait a few minutes before trying again.');

