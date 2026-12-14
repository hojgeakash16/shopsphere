import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';

test('rejects a weak registration and a missing token', async (t) => {
  const server = createApp({ db: { query: async () => ({ rowCount: 0, rows: [] }) }, jwtSecret: 'x' }).listen(0);
  t.after(() => server.close());
  const base = `http://127.0.0.1:${server.address().port}/api/users`;
  const bad = await fetch(`${base}/register`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ name: 'A', email: 'a@b.co', password: '123' }),
  });
  assert.equal(bad.status, 400);
  assert.equal((await fetch(`${base}/me`)).status, 401);
});
