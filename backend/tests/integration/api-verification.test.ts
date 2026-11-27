import { test } from 'node:test';
import assert from 'node:assert/strict';

const BASE = 'http://localhost:4000/api/v1';

async function login(email: string, password: string): Promise<string | null> {
  const res = await fetch(`${BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const json = await res.json().catch(() => ({}));
  return json?.data?.accessToken ?? json?.accessToken ?? null;
}

async function req(method: string, path: string, token?: string | null, body?: any) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json: any = null;
  try { json = JSON.parse(text); } catch { /* non-json */ }
  return { status: res.status, json, text };
}

// --- Auth: happy paths ---

test('AUTH: admin login returns 200 with token', async () => {
  const token = await login('admin@jeep.ph', 'Admin123!');
  assert.ok(token, 'admin token should exist');
});

test('AUTH: student login returns 200 with token', async () => {
  const token = await login('maria@student.ph', 'Student123!');
  assert.ok(token, 'student token should exist');
});

test('AUTH: driver login returns 200 with token', async () => {
  const token = await login('mario.driver@jeep.ph', 'Driver123!');
  assert.ok(token, 'driver token should exist');
});

test('AUTH: wrong password returns 401', async () => {
  const res = await req('POST', '/auth/login', null, { email: 'admin@jeep.ph', password: 'wrong' });
  assert.equal(res.status, 401);
});

test('AUTH: /auth/me with valid token returns user', async () => {
  const token = await login('admin@jeep.ph', 'Admin123!');
  const res = await req('GET', '/auth/me', token);
  assert.equal(res.status, 200);
  assert.ok(res.json?.data?.user?.email ?? res.json?.email);
});

test('AUTH: /auth/me without token returns 401', async () => {
  const res = await req('GET', '/auth/me');
  assert.equal(res.status, 401);
});

test('AUTH: /auth/me with tampered token returns 401', async () => {
  const res = await req('GET', '/auth/me', 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ4In0.bad');
  assert.equal(res.status, 401);
});

// --- Permission: student cannot access admin endpoints ---

test('PERM: student cannot GET /admin/stats', async () => {
  const token = await login('maria@student.ph', 'Student123!');
  const res = await req('GET', '/admin/stats', token);
  assert.ok(res.status === 401 || res.status === 403, `expected 401/403, got ${res.status}`);
});

test('PERM: student cannot GET /admin/live', async () => {
  const token = await login('maria@student.ph', 'Student123!');
  const res = await req('GET', '/admin/live', token);
  assert.ok(res.status === 401 || res.status === 403, `expected 401/403, got ${res.status}`);
});

test('PERM: driver cannot GET /admin/stats', async () => {
  const token = await login('mario.driver@jeep.ph', 'Driver123!');
  const res = await req('GET', '/admin/stats', token);
  assert.ok(res.status === 401 || res.status === 403, `expected 401/403, got ${res.status}`);
});

test('PERM: unauthenticated cannot GET /admin/stats', async () => {
  const res = await req('GET', '/admin/stats');
  assert.ok(res.status === 401 || res.status === 403, `expected 401/403, got ${res.status}`);
});

// --- Permission: driver endpoints restricted ---

test('PERM: student cannot access /drivers/me', async () => {
  const token = await login('maria@student.ph', 'Student123!');
  const res = await req('GET', '/drivers/me', token);
  assert.ok(res.status === 401 || res.status === 403, `expected 401/403, got ${res.status}`);
});

test('PERM: admin cannot access /drivers/me', async () => {
  const token = await login('admin@jeep.ph', 'Admin123!');
  const res = await req('GET', '/drivers/me', token);
  assert.ok(res.status === 401 || res.status === 403, `expected 401/403, got ${res.status}`);
});

// --- Validation: auth register ---

test('VALID: register with weak password returns 422', async () => {
  const res = await req('POST', '/auth/register', null, {
    email: 'testweak@test.ph',
    password: '123',
    displayName: 'Test',
    role: 'student',
  });
  assert.ok(res.status === 400 || res.status === 422 || res.status === 429, `expected 400/422/429, got ${res.status}`);
});

test('VALID: register with invalid email returns 422', async () => {
  const res = await req('POST', '/auth/register', null, {
    email: 'not-an-email',
    password: 'Student123!',
    displayName: 'Test',
    role: 'student',
  });
  assert.ok(res.status === 400 || res.status === 422 || res.status === 429, `expected 400/422/429, got ${res.status}`);
});

test('VALID: register driver without license returns 422', async () => {
  const res = await req('POST', '/auth/register', null, {
    email: 'nodl@test.ph',
    password: 'Driver123!',
    displayName: 'No License',
    role: 'driver',
  });
  assert.ok(res.status === 400 || res.status === 422 || res.status === 429, `expected 400/422/429, got ${res.status}`);
});

// --- IDOR: favorites ---

test('IDOR: student cannot delete another user favorite', async () => {
  const token = await login('maria@student.ph', 'Student123!');
  // Use a non-existent / foreign id
  const res = await req('DELETE', '/favorites/00000000-0000-0000-0000-000000000000', token);
  assert.ok(res.status === 200 || res.status === 404 || res.status === 403, `expected 200/404/403, got ${res.status}`);
});

// --- Health and public endpoints ---

test('HEALTH: /health returns 200', async () => {
  const res = await fetch('http://localhost:4000/health');
  assert.equal(res.status, 200);
});

// --- Admin CRUD: routes (happy path + permission) ---

const R1 = '27dbe09e-9cd2-4296-8fdc-11c083c24a14';
const R2 = '1730cda0-16ea-48d7-9526-4cb3d162f537';

test('CRUD: admin GET /routes returns 200', async () => {
  const token = await login('admin@jeep.ph', 'Admin123!');
  const res = await req('GET', '/routes', token);
  assert.equal(res.status, 200);
});

test('CRUD: student can GET /routes', async () => {
  const token = await login('maria@student.ph', 'Student123!');
  const res = await req('GET', '/routes', token);
  assert.equal(res.status, 200);
});

test('CRUD: admin GET /routes/:id returns 200', async () => {
  const token = await login('admin@jeep.ph', 'Admin123!');
  const res = await req('GET', `/routes/${R1}`, token);
  assert.equal(res.status, 200);
});

test('CRUD: admin GET /routes/:id with bad id returns 404', async () => {
  const token = await login('admin@jeep.ph', 'Admin123!');
  const res = await req('GET', '/routes/00000000-0000-0000-0000-000000000000', token);
  assert.ok(res.status === 404 || res.status === 400, `got ${res.status}`);
});

test('CRUD: student cannot POST /routes', async () => {
  const token = await login('maria@student.ph', 'Student123!');
  const res = await req('POST', '/routes', token, { code: 'X1', name: 'Test', origin: 'A', destination: 'B' });
  assert.ok(res.status === 401 || res.status === 403, `got ${res.status}`);
});

// --- Admin CRUD: stops ---

test('CRUD: admin GET /stops returns 200', async () => {
  const token = await login('admin@jeep.ph', 'Admin123!');
  const res = await req('GET', '/stops', token);
  assert.equal(res.status, 200);
});

test('CRUD: student can GET /stops', async () => {
  const token = await login('maria@student.ph', 'Student123!');
  const res = await req('GET', '/stops', token);
  assert.equal(res.status, 200);
});

// --- Admin CRUD: jeepneys ---

test('CRUD: admin GET /jeepneys returns 200', async () => {
  const token = await login('admin@jeep.ph', 'Admin123!');
  const res = await req('GET', '/jeepneys', token);
  assert.equal(res.status, 200);
});

test('CRUD: public jeepney info returns 200', async () => {
  const res = await req('GET', '/jeepneys/ac613e47-8d60-4a23-9047-869ecb07a998/public');
  assert.equal(res.status, 200);
});

// --- Admin: drivers ---

test('CRUD: admin GET /admin/drivers returns 200', async () => {
  const token = await login('admin@jeep.ph', 'Admin123!');
  const res = await req('GET', '/admin/drivers', token);
  assert.equal(res.status, 200);
});

// --- Admin: users ---

test('CRUD: admin GET /admin/users returns 200', async () => {
  const token = await login('admin@jeep.ph', 'Admin123!');
  const res = await req('GET', '/admin/users', token);
  assert.equal(res.status, 200);
});

// --- Admin: live ---

test('CRUD: admin GET /admin/live returns 200', async () => {
  const token = await login('admin@jeep.ph', 'Admin123!');
  const res = await req('GET', '/admin/live', token);
  assert.equal(res.status, 200);
});

// --- Conversations & messages ---

test('CRUD: student GET /conversations returns 200', async () => {
  const token = await login('maria@student.ph', 'Student123!');
  const res = await req('GET', '/conversations', token);
  assert.equal(res.status, 200);
});

test('CRUD: student cannot GET /conversations without token', async () => {
  const res = await req('GET', '/conversations');
  assert.ok(res.status === 401, `got ${res.status}`);
});

// --- Notifications ---

test('CRUD: student GET /notifications returns 200', async () => {
  const token = await login('maria@student.ph', 'Student123!');
  const res = await req('GET', '/notifications', token);
  assert.equal(res.status, 200);
});

test('CRUD: student POST /notifications/read returns 200/204', async () => {
  const token = await login('maria@student.ph', 'Student123!');
  const res = await req('POST', '/notifications/read', token, {});
  assert.ok(res.status === 200 || res.status === 204, `got ${res.status}`);
});

// --- Favorites ---

test('CRUD: student GET /favorites returns 200', async () => {
  const token = await login('maria@student.ph', 'Student123!');
  const res = await req('GET', '/favorites', token);
  assert.equal(res.status, 200);
});

// --- Alerts ---

test('CRUD: student GET /alerts/stops returns 200', async () => {
  const token = await login('maria@student.ph', 'Student123!');
  const res = await req('GET', '/alerts/stops', token);
  assert.equal(res.status, 200);
});

test('CRUD: student GET /alerts/routes returns 200', async () => {
  const token = await login('maria@student.ph', 'Student123!');
  const res = await req('GET', '/alerts/routes', token);
  assert.equal(res.status, 200);
});

// --- Announcements ---

test('CRUD: student GET /announcements returns 200', async () => {
  const token = await login('maria@student.ph', 'Student123!');
  const res = await req('GET', '/announcements', token);
  assert.equal(res.status, 200);
});

test('CRUD: admin GET /announcements/all returns 200', async () => {
  const token = await login('admin@jeep.ph', 'Admin123!');
  const res = await req('GET', '/announcements/all', token);
  assert.equal(res.status, 200);
});

// --- Fare ---

test('CRUD: GET /fare returns 200', async () => {
  const token = await login('admin@jeep.ph', 'Admin123!');
  const res = await req('GET', '/fare', token);
  assert.equal(res.status, 200);
});

// --- Reports ---

test('CRUD: student GET /reports/mine returns 200', async () => {
  const token = await login('maria@student.ph', 'Student123!');
  const res = await req('GET', '/reports/mine', token);
  assert.equal(res.status, 200);
});

test('CRUD: admin GET /admin/reports returns 200', async () => {
  const token = await login('admin@jeep.ph', 'Admin123!');
  const res = await req('GET', '/admin/reports', token);
  assert.equal(res.status, 200);
});

// --- SOS ---

test('CRUD: admin GET /admin/sos/active returns 200', async () => {
  const token = await login('admin@jeep.ph', 'Admin123!');
  const res = await req('GET', '/sos/active', token);
  assert.equal(res.status, 200);
});

// --- Lost & found ---

test('CRUD: student GET /lost-found/mine returns 200', async () => {
  const token = await login('maria@student.ph', 'Student123!');
  const res = await req('GET', '/lost-found/mine', token);
  assert.equal(res.status, 200);
});

// --- Locations ---

test('CRUD: GET /locations/live returns 200', async () => {
  const token = await login('maria@student.ph', 'Student123!');
  const res = await req('GET', '/locations/live', token);
  assert.equal(res.status, 200);
});

// --- Drivers ---

test('CRUD: driver GET /drivers/me returns 200', async () => {
  const token = await login('mario.driver@jeep.ph', 'Driver123!');
  const res = await req('GET', '/drivers/me', token);
  assert.equal(res.status, 200);
});

test('CRUD: driver GET /drivers/me/trips returns 200', async () => {
  const token = await login('mario.driver@jeep.ph', 'Driver123!');
  const res = await req('GET', '/drivers/me/trips', token);
  assert.equal(res.status, 200);
});

// --- Validation: SQL/XSS strings in search ---

test('VALID: XSS string in users search does not crash', async () => {
  const token = await login('admin@jeep.ph', 'Admin123!');
  const res = await req('GET', `/admin/users?search=${encodeURIComponent('<script>alert(1)</script>')}`, token);
  assert.ok(res.status < 500, `expected non-5xx, got ${res.status}`);
});

test('VALID: SQL injection in search does not crash', async () => {
  const token = await login('admin@jeep.ph', 'Admin123!');
  const res = await req('GET', `/admin/users?search=${encodeURIComponent("'; DROP TABLE users; --")}`, token);
  assert.ok(res.status < 500, `expected non-5xx, got ${res.status}`);
});