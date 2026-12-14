import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';

test('serves products from the database when the cache is down', async (t) => {
  const down = async () => { throw new Error('redis down'); };
  const db = { query: async () => ({ rows: [{ id: 1, name: 'Mouse' }] }) };
  const server = createApp({ db, cache: { get: down, set: down, del: down }, internalKey: 'k' }).listen(0);
  t.after(() => server.close());
  const base = `http://127.0.0.1:${server.address().port}`;
  const res = await fetch(`${base}/api/products`);
  assert.equal(res.status, 200);
  assert.equal((await res.json())[0].name, 'Mouse');
  assert.equal((await fetch(`${base}/internal/reservations`, { method: 'POST' })).status, 403);
});
