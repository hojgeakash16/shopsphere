import test from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { createApp } from '../src/app.js';

test('rejects a quantity above the limit', async (t) => {
  const redis = { ping: async () => 'PONG', hgetall: async () => ({}) };
  const server = createApp({ redis, jwtSecret: 's', internalKey: 'k', getProduct: async () => ({}) }).listen(0);
  t.after(() => server.close());
  const res = await fetch(`http://127.0.0.1:${server.address().port}/api/cart/items/1`, {
    method: 'PUT',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${jwt.sign({ sub: '1' }, 's')}` },
    body: JSON.stringify({ quantity: 99 }),
  });
  assert.equal(res.status, 400);
});
