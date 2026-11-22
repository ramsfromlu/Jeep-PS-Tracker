import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import request from 'supertest';
import { env } from '../../src/config/env';
import { userContentLimiter } from '../../src/middleware/rate-limit';

describe('user content rate limiting', () => {
  function makeApp(userId: string): express.Express {
    const app = express();
    app.use((req, _res, next) => {
      req.auth = { userId, role: 'student' };
      next();
    });
    app.post('/submit', userContentLimiter, (_req, res) => {
      res.json({ data: { ok: true } });
    });
    return app;
  }

  it('allows submissions up to the configured limit then returns 429', async () => {
    const app = makeApp('rate-limit-user-a');
    for (let index = 0; index < env.USER_CONTENT_RATE_LIMIT_PER_10_MIN; index += 1) {
      const response = await request(app).post('/submit');
      assert.equal(response.status, 200);
    }

    const blocked = await request(app).post('/submit');
    assert.equal(blocked.status, 429);
    assert.equal(blocked.body.error.code, 'RATE_LIMITED');
  });

  it('keys the limit per authenticated user', async () => {
    const first = makeApp('rate-limit-user-b');
    const second = makeApp('rate-limit-user-c');
    for (let index = 0; index < env.USER_CONTENT_RATE_LIMIT_PER_10_MIN; index += 1) {
      await request(first).post('/submit');
    }
    const otherUser = await request(second).post('/submit');
    assert.equal(otherUser.status, 200);
  });
});
