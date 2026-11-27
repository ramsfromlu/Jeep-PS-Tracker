import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../../src/app';
import { pool } from '../../src/db/client';
import { extractRoutes } from '../../src/test-helpers/extract-routes';
import { EXPECTED_ACCESS, tamperToken } from './role-matrix';

const app = createApp();

let adminToken: string;
let studentToken: string;
let driverToken: string;
let tamperedToken: string;
const expiredToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIwMzM1MDM2ZS1iOGI3LTRlNWQtOTFhNC02N2I4ZDMwMmNiZmQifQ.invalid';

before(async () => {
  console.log('BEFORE HOOK RUNNING');
  const adminRes = await request(app).post('/api/v1/auth/login').send({ email: 'admin@jeep.ph', password: 'Admin123!' });
  adminToken = adminRes.body?.data?.accessToken;
  console.log('adminToken set:', !!adminToken);
  const studentRes = await request(app).post('/api/v1/auth/login').send({ email: 'maria@student.ph', password: 'Student123!' });
  studentToken = studentRes.body?.data?.accessToken;
  const driverRes = await request(app).post('/api/v1/auth/login').send({ email: 'mario.driver@jeep.ph', password: 'Driver123!' });
  driverToken = driverRes.body?.data?.accessToken;
  tamperedToken = tamperToken(adminToken);
});

// Replace path params with valid seeded IDs
function resolvePath(path: string): string {
  return path
    .replace(/:routeId/g, '27dbe09e-9cd2-4296-8fdc-11c083c24a14')
    .replace(/:stopId/g, 'c72f0e9d-4b9d-4bd5-abbc-1cf8a3afa0fc')
    .replace(/:jeepneyId/g, 'ac613e47-8d60-4a23-9047-869ecb07a998')
    .replace(/:driverId/g, '98e08921-465e-4d50-95d2-5e2357975fca')
    .replace(/:conversationId/g, '00000000-0000-0000-0000-000000000000')
    .replace(/:favoriteId/g, '00000000-0000-0000-0000-000000000000')
    .replace(/:alertId/g, '00000000-0000-0000-0000-000000000000')
    .replace(/:reportId/g, '00000000-0000-0000-0000-000000000000')
    .replace(/:sosId/g, '00000000-0000-0000-0000-000000000000')
    .replace(/:id/g, '00000000-0000-0000-0000-000000000000')
    .replace(/:token/g, 'nonexistent-token')
    .replace(/:stopId/g, 'c72f0e9d-4b9d-4bd5-abbc-1cf8a3afa0fc');
}

function getRoles() {
  return [
    { name: 'public', token: null },
    { name: 'student', token: studentToken },
    { name: 'driver', token: driverToken },
    { name: 'admin', token: adminToken },
  ];
}

test('ROLE-MATRIX: every registered route is in EXPECTED_ACCESS', () => {
  const routes = extractRoutes();
  const missing: string[] = [];
  for (const r of routes) {
    const key = `${r.method} ${r.path}`;
    if (!EXPECTED_ACCESS[key]) {
      missing.push(key);
    }
  }
  assert.deepEqual(missing, [], `Missing routes in EXPECTED_ACCESS: ${missing.join(', ')}`);
});

test('ROLE-MATRIX: no extra routes in EXPECTED_ACCESS', () => {
  const routes = extractRoutes();
  const registered = new Set(routes.map(r => `${r.method} ${r.path}`));
  const extra: string[] = [];
  for (const key of Object.keys(EXPECTED_ACCESS)) {
    if (!registered.has(key)) {
      extra.push(key);
    }
  }
  assert.deepEqual(extra, [], `Extra routes in EXPECTED_ACCESS not registered: ${extra.join(', ')}`);
});

// Test each route with each role
const routes = extractRoutes();
for (const route of routes) {
  const key = `${route.method} ${route.path}`;
  const allowed = EXPECTED_ACCESS[key] ?? [];
  const resolvedPath = resolvePath(route.path);

  for (const roleName of ['public', 'student', 'driver', 'admin']) {
    const actuallyAllowed = allowed.includes(roleName as any) || allowed.includes('public');

    test(`ROLE-MATRIX: ${route.method} ${route.path} - ${roleName} -> ${actuallyAllowed ? 'allowed' : 'denied'}`, async () => {
      const roleObj = getRoles().find(r => r.name === roleName)!;
      const token = roleObj.token;
      const res = await (request(app) as any)[route.method.toLowerCase()](resolvedPath)
        .set(token ? { Authorization: `Bearer ${token}` } : {})
        .send({});

      if (actuallyAllowed) {
        assert.ok(res.status !== 401 && res.status !== 403,
          `${roleName} should be allowed but got ${res.status} for ${route.method} ${route.path}`);
      } else {
        assert.ok(res.status === 401 || res.status === 403,
          `${roleName} should be denied but got ${res.status} for ${route.method} ${route.path}`);
      }
    });
  }

  // Tampered token test
  test(`ROLE-MATRIX: ${route.method} ${route.path} - tampered token -> 401`, async () => {
    const res = await (request(app) as any)[route.method.toLowerCase()](resolvedPath)
      .set({ Authorization: `Bearer ${tamperedToken}` })
      .send({});
    // Tampered token should always be rejected (unless public route)
    if (!allowed.includes('public')) {
      assert.ok(res.status === 401 || res.status === 403,
        `tampered token should be rejected but got ${res.status} for ${route.method} ${route.path}`);
    }
  });
}

after(async () => {
  await pool.end();
});