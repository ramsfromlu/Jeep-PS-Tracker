import { randomUUID } from 'node:crypto';
import { and, eq, isNull } from 'drizzle-orm';
import { db } from '../../db/client';
import { drivers, refreshTokens, users } from '../../db/schema';
import type { UserRole } from '../../types/domain';

export interface CreateUserInput {
  email: string;
  phone?: string | null;
  displayName: string;
  passwordHash: string;
  role: UserRole;
}

export async function findUserByEmail(email: string) {
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.email, email.trim().toLowerCase()))
    .limit(1);
  return user ?? null;
}

export async function findUserById(id: string) {
  const [user] = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return user ?? null;
}

export async function createUser(input: CreateUserInput) {
  const id = randomUUID();
  await db.insert(users).values({
    id,
    email: input.email.trim().toLowerCase(),
    phone: input.phone ?? null,
    displayName: input.displayName.trim(),
    passwordHash: input.passwordHash,
    role: input.role,
  });
  return (await findUserById(id))!;
}

export async function createUserWithDriver(
  input: CreateUserInput & { licenseNo?: string | null; driverId: string },
) {
  const userId = randomUUID();

  await db.transaction(async (tx) => {
    await tx.insert(users).values({
      id: userId,
      email: input.email.trim().toLowerCase(),
      phone: input.phone ?? null,
      displayName: input.displayName.trim(),
      passwordHash: input.passwordHash,
      role: input.role,
    });

    await tx.insert(drivers).values({
      id: input.driverId,
      userId,
      licenseNo: input.licenseNo ?? null,
    });
  });

  return (await findUserById(userId))!;
}

export async function updateUser(
  id: string,
  patch: Partial<Pick<typeof users.$inferInsert, 'displayName' | 'phone' | 'isActive'>>,
) {
  if (Object.keys(patch).length === 0) return findUserById(id);
  await db.update(users).set(patch).where(eq(users.id, id));
  return findUserById(id);
}

export async function setUserActive(id: string, isActive: boolean) {
  await db.update(users).set({ isActive }).where(eq(users.id, id));
}

export async function storeRefreshToken(input: {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  userAgent?: string | null;
}) {
  await db.insert(refreshTokens).values({
    id: input.id,
    userId: input.userId,
    tokenHash: input.tokenHash,
    expiresAt: input.expiresAt,
    userAgent: input.userAgent ?? null,
  });
}

export async function findActiveRefreshToken(tokenHash: string) {
  const [row] = await db
    .select()
    .from(refreshTokens)
    .where(
      and(
        eq(refreshTokens.tokenHash, tokenHash),
        isNull(refreshTokens.revokedAt),
      ),
    )
    .limit(1);

  if (!row || row.expiresAt.getTime() <= Date.now()) return null;

  const [user] = await db.select().from(users).where(eq(users.id, row.userId)).limit(1);
  if (!user || !user.isActive) return null;

  return { token: row, user };
}

export async function rotateRefreshToken(input: {
  oldId: string;
  newToken: {
    id: string;
    userId: string;
    tokenHash: string;
    expiresAt: Date;
    userAgent?: string | null;
  };
}) {
  await db.transaction(async (tx) => {
    await tx
      .update(refreshTokens)
      .set({ revokedAt: new Date(), replacedById: input.newToken.id })
      .where(and(eq(refreshTokens.id, input.oldId), isNull(refreshTokens.revokedAt)));

    await tx.insert(refreshTokens).values({
      id: input.newToken.id,
      userId: input.newToken.userId,
      tokenHash: input.newToken.tokenHash,
      expiresAt: input.newToken.expiresAt,
      userAgent: input.newToken.userAgent ?? null,
    });
  });
}

export async function revokeRefreshToken(id: string, replacedById?: string) {
  await db
    .update(refreshTokens)
    .set({ revokedAt: new Date(), replacedById: replacedById ?? null })
    .where(and(eq(refreshTokens.id, id), isNull(refreshTokens.revokedAt)));
}

export async function revokeAllUserRefreshTokens(userId: string) {
  await db
    .update(refreshTokens)
    .set({ revokedAt: new Date() })
    .where(and(eq(refreshTokens.userId, userId), isNull(refreshTokens.revokedAt)));
}
