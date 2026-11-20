import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { loginSchema, registerSchema } from '../../src/modules/auth/auth.schemas';
import { favoriteCreateSchema } from '../../src/modules/favorites/favorite.schemas';
import { routeStopsSchema } from '../../src/modules/routes/route.schemas';
import { stopAlertCreateSchema } from '../../src/modules/alerts/alert.schemas';
import {
  locationBatchSchema,
  locationPointSchema,
} from '../../src/modules/locations/location.schemas';

describe('input validation', () => {
  it('normalises email casing', () => {
    const parsed = loginSchema.parse({ email: '  MARIA@Student.PH ', password: 'secret' });
    assert.equal(parsed.email, 'maria@student.ph');
  });

  it('requires a licence for drivers', () => {
    const result = registerSchema.safeParse({
      email: 'driver@example.com',
      password: 'Password1',
      displayName: 'Driver',
      role: 'driver',
    });
    assert.equal(result.success, false);
  });

  it('rejects weak passwords', () => {
    assert.equal(
      registerSchema.safeParse({
        email: 'student@example.com',
        password: 'short',
        displayName: 'Student',
        role: 'student',
      }).success,
      false,
    );
    assert.equal(
      registerSchema.safeParse({
        email: 'student@example.com',
        password: 'onlyletters',
        displayName: 'Student',
        role: 'student',
      }).success,
      false,
    );
  });

  it('accepts a valid student registration', () => {
    assert.equal(
      registerSchema.safeParse({
        email: 'student@example.com',
        password: 'Password1',
        displayName: 'Maria Santos',
        role: 'student',
      }).success,
      true,
    );
  });

  it('rejects duplicate route stop sequences', () => {
    const result = routeStopsSchema.safeParse({
      stops: [
        { stopId: '11111111-1111-4111-8111-111111111111', sequence: 1 },
        { stopId: '22222222-2222-4222-8222-222222222222', sequence: 1 },
      ],
    });
    assert.equal(result.success, false);
  });

  it('rejects invalid latitude', () => {
    assert.equal(locationPointSchema.safeParse({ lat: 120, lng: 121 }).success, false);
  });

  it('caps location batches at 200 points', () => {
    const points = Array.from({ length: 201 }, () => ({ lat: 14.6, lng: 121 }));
    assert.equal(locationBatchSchema.safeParse({ points }).success, false);
  });

  it('requires exactly one favorite target', () => {
    assert.equal(
      favoriteCreateSchema.safeParse({ routeId: '11111111-1111-4111-8111-111111111111' }).success,
      true,
    );
    assert.equal(favoriteCreateSchema.safeParse({}).success, false);
    assert.equal(
      favoriteCreateSchema.safeParse({
        routeId: '11111111-1111-4111-8111-111111111111',
        jeepneyId: '22222222-2222-4222-8222-222222222222',
      }).success,
      false,
    );
  });

  it('enforces the stop alert radius range', () => {
    const base = {
      routeId: '11111111-1111-4111-8111-111111111111',
      stopId: '22222222-2222-4222-8222-222222222222',
    };
    assert.equal(stopAlertCreateSchema.safeParse({ ...base, radiusMeters: 400 }).success, true);
    assert.equal(stopAlertCreateSchema.safeParse({ ...base, radiusMeters: 10 }).success, false);
  });
});
