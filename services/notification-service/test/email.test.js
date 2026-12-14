import test from 'node:test';
import assert from 'node:assert/strict';
import { formatEmail } from '../src/consumer.js';

test('formats the confirmation email', () => {
  const email = formatEmail({ orderId: 'abcdef12-0000', email: 'a@b.co', totalPaise: 12345 });
  assert.equal(email.subject, 'Order abcdef12 confirmed');
  assert.match(email.body, /123\.45/);
});
