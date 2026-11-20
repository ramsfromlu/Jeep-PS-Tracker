import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { hashPassword, verifyPassword } from '../../src/lib/password';
import {
  generateRefreshToken,
  hashToken,
  signAccessToken,
  verifyAccessToken,
} from '../../src/lib/tokens';
import { AppError } from '../../src/lib/errors';

describe('auth primitives', () => {
  it('hashes and verifies passwords', async () => {
    const hash = await hashPassword('Student123!');
    assert.ok(!hash.includes('Student123!'));
    assert.equal(await verifyPassword('Student123!', hash), true);
    assert.equal(await verifyPassword('wrong-password', hash), false);
  });

  it('signs and verifies an access token', () => {
    const token = signAccessToken('user-1', 'student');
    const payload = verifyAccessToken(token);
    assert.deepEqual(payload, { userId: 'user-1', role: 'student' });
  });

  it('rejects a tampered token', () => {
    const token = signAccessToken('user-1', 'driver');
    const tampered = `${token.slice(0, -2)}xx`;
    assert.throws(() => verifyAccessToken(tampered), AppError);
  });

  it('rejects a malformed token', () => {
    assert.throws(() => verifyAccessToken('not.a.token'), AppError);
  });

  it('generates opaque refresh tokens with stable hashes', () => {
    const refresh = generateRefreshToken();
    assert.equal(refresh.token.length, 64);
    assert.equal(refresh.hash.length, 64);
    assert.equal(hashToken(refresh.token), refresh.hash);
    assert.ok(refresh.expiresAt.getTime() > Date.now());
  });
});
