import { randomUUID } from 'node:crypto';
import { conflict, forbidden, unauthorized } from '../../lib/errors';
import { hashPassword, verifyPassword } from '../../lib/password';
import {
  accessTokenTtlSeconds,
  generateRefreshToken,
  hashToken,
  signAccessToken,
} from '../../lib/tokens';
import { findDriverByUserId, findActiveTrip } from '../drivers/driver.repository';
import { toDriverDto, type DriverDto } from '../drivers/driver.mapper';
import {
  createUser,
  createUserWithDriver,
  findActiveRefreshToken,
  findUserByEmail,
  findUserById,
  rotateRefreshToken,
  revokeRefreshToken,
  storeRefreshToken,
  updateUser,
} from './auth.repository';
import type { LoginInput, RegisterInput, UpdateMeInput } from './auth.schemas';
import type { User } from '../../db/schema';

export interface PublicUser {
  id: string;
  email: string;
  phone: string | null;
  displayName: string;
  role: User['role'];
  isActive: boolean;
  createdAt: Date;
}

export interface AuthResponse {
  user: PublicUser;
  driver: DriverDto | null;
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    email: user.email,
    phone: user.phone,
    displayName: user.displayName,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt,
  };
}

async function loadDriverForUser(userId: string): Promise<DriverDto | null> {
  const row = await findDriverByUserId(userId);
  return row ? toDriverDto(row) : null;
}

async function issueSession(user: User, userAgent: string | null): Promise<AuthResponse> {
  const refresh = generateRefreshToken();
  await storeRefreshToken({
    id: randomUUID(),
    userId: user.id,
    tokenHash: refresh.hash,
    expiresAt: refresh.expiresAt,
    userAgent: userAgent?.slice(0, 255) ?? null,
  });

  return {
    user: toPublicUser(user),
    driver: await loadDriverForUser(user.id),
    accessToken: signAccessToken(user.id, user.role),
    refreshToken: refresh.token,
    expiresIn: accessTokenTtlSeconds,
  };
}

export async function register(
  input: RegisterInput,
  userAgent: string | null,
): Promise<AuthResponse> {
  const existing = await findUserByEmail(input.email);
  if (existing) throw conflict('An account with this email already exists', 'EMAIL_TAKEN');

  const passwordHash = await hashPassword(input.password);

  try {
    const user =
      input.role === 'driver'
        ? await createUserWithDriver({
            email: input.email,
            passwordHash,
            displayName: input.displayName,
            phone: input.phone ?? null,
            role: 'driver',
            licenseNo: input.licenseNo ?? null,
            driverId: randomUUID(),
          })
        : await createUser({
            email: input.email,
            passwordHash,
            displayName: input.displayName,
            phone: input.phone ?? null,
            role: 'student',
          });

    return issueSession(user, userAgent);
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error) {
      if ((error as { code?: string }).code === 'ER_DUP_ENTRY') {
        throw conflict('An account with this email already exists', 'EMAIL_TAKEN');
      }
    }
    throw error;
  }
}

export async function login(input: LoginInput, userAgent: string | null): Promise<AuthResponse> {
  const user = await findUserByEmail(input.email);
  if (!user) throw unauthorized('Incorrect email or password', 'INVALID_CREDENTIALS');
  if (!user.isActive) {
    throw forbidden('This account has been deactivated. Contact the admin.', 'ACCOUNT_INACTIVE');
  }

  const matches = await verifyPassword(input.password, user.passwordHash);
  if (!matches) throw unauthorized('Incorrect email or password', 'INVALID_CREDENTIALS');

  return issueSession(user, userAgent);
}

export async function refresh(refreshToken: string, userAgent: string | null): Promise<AuthResponse> {
  const stored = await findActiveRefreshToken(hashToken(refreshToken));
  if (!stored) throw unauthorized('Refresh token is invalid or expired', 'INVALID_REFRESH_TOKEN');

  const next = generateRefreshToken();
  await rotateRefreshToken({
    oldId: stored.token.id,
    newToken: {
      id: randomUUID(),
      userId: stored.user.id,
      tokenHash: next.hash,
      expiresAt: next.expiresAt,
      userAgent: userAgent?.slice(0, 255) ?? null,
    },
  });

  return {
    user: toPublicUser(stored.user),
    driver: await loadDriverForUser(stored.user.id),
    accessToken: signAccessToken(stored.user.id, stored.user.role),
    refreshToken: next.token,
    expiresIn: accessTokenTtlSeconds,
  };
}

export async function logout(refreshToken: string): Promise<void> {
  const stored = await findActiveRefreshToken(hashToken(refreshToken));
  if (stored) await revokeRefreshToken(stored.token.id);
}

export async function me(userId: string) {
  const user = await findUserById(userId);
  if (!user) throw unauthorized();
  const driverRow = await findDriverByUserId(userId);
  return {
    user: toPublicUser(user),
    driver: driverRow ? toDriverDto(driverRow) : null,
    activeTrip: driverRow ? await findActiveTrip(driverRow.driver.id) : null,
  };
}

export async function updateMe(userId: string, input: UpdateMeInput) {
  const patch: { displayName?: string; phone?: string | null } = {};
  if (input.displayName !== undefined) patch.displayName = input.displayName;
  if (input.phone !== undefined) patch.phone = input.phone;

  const user = await updateUser(userId, patch);
  if (!user) throw unauthorized();
  return { user: toPublicUser(user) };
}
