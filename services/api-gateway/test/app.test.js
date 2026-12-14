import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';

test('health is ok and unknown or internal paths are not exposed', async (t) => {
  const server = createApp({ routes: {} }).listen(0);
  t.after(() => server.close());
  const base = `http://127.0.0.1:${server.address().port}`;
  assert.equal((await fetch(`${base}/health`)).status, 200);
  assert.equal((await fetch(`${base}/internal/charges`, { method: 'POST' })).status, 404);
});
