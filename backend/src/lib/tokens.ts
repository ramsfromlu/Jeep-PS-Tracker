import { createHash, randomBytes } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { unauthorized } from './errors';
import type { UserRole } from '../types/domain';

interface AccessTokenPayload {
  sub: string;
  role: UserRole;
  iat?: number;
  exp?: number;
}

export interface VerifiedAccessToken {
  userId: string;
  role: UserRole;
}

export const accessTokenTtlSeconds = env.ACCESS_TOKEN_TTL_MINUTES * 60;

export function signAccessToken(userId: string, role: UserRole): string {
  return jwt.sign({ role }, env.JWT_ACCESS_SECRET, {
    subject: userId,
    expiresIn: accessTokenTtlSeconds,
    issuer: 'jeep-ps-tracker',
    audience: 'jeep-ps-clients',
  });
}

export function verifyAccessToken(token: string): VerifiedAccessToken {
  try {
    const payload = jwt.verify(token, env.JWT_ACCESS_SECRET, {
      issuer: 'jeep-ps-tracker',
      audience: 'jeep-ps-clients',
    }) as AccessTokenPayload;

    if (!payload.sub || !payload.role) throw unauthorized('Invalid access token');
    if (!['student', 'driver', 'admin'].includes(payload.role)) {
      throw unauthorized('Invalid access token role');
    }

    return { userId: payload.sub, role: payload.role };
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw unauthorized('Access token expired', 'TOKEN_EXPIRED');
    }
    // Any other verification failure (invalid signature, malformed payload, etc.) is unauthorized
    throw unauthorized('Invalid access token');
  }
}

export interface RefreshTokenPair {
  token: string;
  hash: string;
  expiresAt: Date;
}

export function generateRefreshToken(now = new Date()): RefreshTokenPair {
  const token = randomBytes(32).toString('hex');
  return {
    token,
    hash: hashToken(token),
    expiresAt: new Date(now.getTime() + env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000),
  };
}

export const hashToken = (token: string): string =>
  createHash('sha256').update(token).digest('hex');
