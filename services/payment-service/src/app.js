import { baseApp, errorHandler, httpError, requireInternal } from './common.js';

// Mock gateway: the method "fail-card" is declined, anything else succeeds.
export const decide = (method) => (method === 'fail-card' ? 'DECLINED' : 'SUCCESS');

export function createApp({ db, internalKey }) {
  const app = baseApp({ readiness: () => db.query('SELECT 1') });

  app.post('/internal/charges', requireInternal(internalKey), async (req, res) => {
    const { orderId, amountPaise, method } = req.body || {};
    if (!orderId || !Number.isInteger(amountPaise) || amountPaise <= 0 || !method) {
      throw httpError(400, 'orderId, amountPaise and method are required');
    }
    // Idempotent: a retry for the same order returns the first result.
    await db.query(
      'INSERT INTO payments (order_id, amount_paise, method, status) VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING',
      [orderId, amountPaise, method, decide(method)]);
    const { rows } = await db.query('SELECT status FROM payments WHERE order_id = $1', [orderId]);
    if (rows[0].status === 'DECLINED') throw httpError(402, 'Payment declined');
    res.status(201).json({ orderId, status: rows[0].status });
  });

  app.use(errorHandler);
  return app;
}
