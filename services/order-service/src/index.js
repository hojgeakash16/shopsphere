import pg from 'pg';
import Redis from 'ioredis';
import crypto from 'node:crypto';
import { required, serve, callService, logger } from './common.js';
import { createApp } from './app.js';

const db = new pg.Pool({ connectionString: required('DATABASE_URL'), connectionTimeoutMillis: 3000 });
db.on('error', (err) => logger.error({ err: err.message }, 'database connection lost'));
const redis = new Redis(required('REDIS_URL'), { maxRetriesPerRequest: 1 });
redis.on('error', (err) => logger.warn({ err: err.message }, 'redis error'));

const key = required('INTERNAL_API_KEY');
const cartUrl = required('CART_SERVICE_URL');
const productUrl = required('PRODUCT_SERVICE_URL');
const paymentUrl = required('PAYMENT_SERVICE_URL');

const deps = {
  carts: {
    get: (userId, requestId) => callService(`${cartUrl}/internal/carts/${userId}`, { key, requestId }),
    clear: (userId, requestId) => callService(`${cartUrl}/internal/carts/${userId}`, { method: 'DELETE', key, requestId }),
  },
  products: {
    reserve: (orderId, items, requestId) =>
      callService(`${productUrl}/internal/reservations`, { method: 'POST', body: { orderId, items }, key, requestId }),
    release: (orderId, requestId) =>
      callService(`${productUrl}/internal/reservations/${orderId}`, { method: 'DELETE', key, requestId }),
  },
  payments: {
    charge: (body, requestId) =>
      callService(`${paymentUrl}/internal/charges`, { method: 'POST', body, key, requestId }),
  },
  orders: {
    create: (o) => db.query(
      'INSERT INTO orders (id, user_id, email, status, total_paise, items) VALUES ($1, $2, $3, $4, $5, $6)',
      [o.id, o.userId, o.email, o.status, o.totalPaise, JSON.stringify(o.items)]),
    setStatus: (id, status) => db.query('UPDATE orders SET status = $2 WHERE id = $1', [id, status]),
    listByUser: async (userId) => (await db.query(
      'SELECT id, status, total_paise AS "totalPaise", items, created_at AS "createdAt" FROM orders WHERE user_id = $1 ORDER BY created_at DESC LIMIT 50',
      [userId])).rows,
  },
  events: {
    publish: (event) => redis.xadd('orders.events', 'MAXLEN', '~', 10000, '*', 'data', JSON.stringify(event)),
  },
};

async function lock(userId) {
  const name = `lock:checkout:${userId}`;
  const token = crypto.randomUUID();
  if (!(await redis.set(name, token, 'EX', 30, 'NX'))) return null;
  // Delete only if we still own the lock.
  return () => redis.eval("if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('del', KEYS[1]) end return 0", 1, name, token);
}

const app = createApp({
  deps,
  lock,
  jwtSecret: required('JWT_SECRET'),
  readiness: async () => { await db.query('SELECT 1'); await redis.ping(); },
});
serve(app, Number(process.env.PORT || 3004), async () => { await db.end(); redis.disconnect(); });
