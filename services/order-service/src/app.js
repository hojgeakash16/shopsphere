import { baseApp, errorHandler, httpError, requireAuth } from './common.js';
import { checkout } from './checkout.js';

export function createApp({ deps, jwtSecret, readiness, lock }) {
  const app = baseApp({ readiness });
  const auth = requireAuth(jwtSecret);

  app.post('/api/orders', auth, async (req, res) => {
    // One checkout at a time per user, so a double click cannot place two orders.
    const release = await lock(req.user.sub);
    if (!release) throw httpError(409, 'A checkout is already in progress');
    try {
      const order = await checkout(
        { user: req.user, method: req.body?.paymentMethod || 'card', requestId: req.id }, deps);
      res.status(201).json(order);
    } finally {
      await release().catch(() => {});
    }
  });

  app.get('/api/orders', auth, async (req, res) => res.json(await deps.orders.listByUser(req.user.sub)));

  app.use(errorHandler);
  return app;
}
