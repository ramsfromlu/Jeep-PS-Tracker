import type { NextFunction, Request, Response } from 'express';
import { verifyAccessToken } from '../lib/tokens';
import { unauthorized } from '../lib/errors';
import { findUserById } from '../modules/auth/auth.repository';
import { asyncHandler } from '../lib/http';

export const requireAuth = asyncHandler(async (req: Request, _res: Response, next: NextFunction) => {
  const header = req.header('authorization');
  if (!header?.startsWith('Bearer ')) {
    throw unauthorized('Missing bearer token');
  }

  const token = header.slice('Bearer '.length).trim();
  if (!token) throw unauthorized('Missing bearer token');

  const verified = verifyAccessToken(token);
  const user = await findUserById(verified.userId);

  if (!user || !user.isActive) {
    throw unauthorized('Account is inactive or no longer exists', 'ACCOUNT_INACTIVE');
  }

  req.auth = { userId: user.id, role: user.role };
  req.currentUser = user;
  next();
});

export function optionalAuth(req: Request, _res: Response, next: NextFunction): void {
  const header = req.header('authorization');
  if (!header?.startsWith('Bearer ')) {
    next();
    return;
  }
  requireAuth(req, _res, next);
}
