import rateLimit from 'express-rate-limit';
import type { Request, Response } from 'express';
import { env } from '../config/env';

const rateLimitHandler = (req: Request, res: Response): void => {
  res.status(429).json({
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many requests. Please slow down and try again shortly.',
      requestId: req.requestId,
    },
  });
};

export const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 600,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: rateLimitHandler,
  skip: (req) => req.path === '/health' || req.path.endsWith('/health'),
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.LOGIN_RATE_LIMIT_PER_15_MIN,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: rateLimitHandler,
  skipSuccessfulRequests: false,
});

export const writeLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 120,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: rateLimitHandler,
});

// Student/driver submissions (waiting requests, ratings, reports, lost & found, etc.).
// Keyed per authenticated user so one noisy account cannot throttle a shared NAT/IP.
export const userContentLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: env.USER_CONTENT_RATE_LIMIT_PER_10_MIN,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: rateLimitHandler,
  keyGenerator: (req) => req.auth?.userId ?? req.ip ?? 'anonymous',
});
