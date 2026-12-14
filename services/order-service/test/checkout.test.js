import test from 'node:test';
import assert from 'node:assert/strict';
import { checkout } from '../src/checkout.js';

function fakes({ decline = false } = {}) {
  const log = [];
  return {
    log,
    carts: { get: async () => ({ items: [{ productId: 1, quantity: 2 }] }), clear: async () => log.push('clear') },
    products: {
      reserve: async () => ({ items: [{ productId: 1, pricePaise: 500, quantity: 2 }] }),
      release: async () => log.push('release'),
    },
    payments: { charge: async () => { if (decline) throw Object.assign(new Error('Payment declined'), { status: 402 }); } },
    orders: { create: async () => {}, setStatus: async (id, s) => log.push(s) },
    events: { publish: async () => log.push('event') },
  };
}
const input = { user: { sub: '1', email: 'a@b.co' }, method: 'card' };

test('a successful checkout is paid, clears the cart and publishes an event', async () => {
  const deps = fakes();
  const order = await checkout(input, deps);
  assert.equal(order.totalPaise, 1000);
  assert.deepEqual(deps.log, ['PAID', 'clear', 'event']);
});

test('a declined payment releases stock and marks the order failed', async () => {
  const deps = fakes({ decline: true });
  await assert.rejects(checkout(input, deps), /declined/);
  assert.deepEqual(deps.log, ['release', 'FAILED']);
});
