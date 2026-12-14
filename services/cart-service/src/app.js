import { baseApp, errorHandler, httpError, requireAuth, requireInternal } from './common.js';

const WEEK = 7 * 24 * 3600;

// A cart is a Redis hash: field = product id, value = quantity.
export function createApp({ redis, jwtSecret, internalKey, getProduct }) {
  const app = baseApp({ readiness: () => redis.ping() });
  const key = (userId) => `cart:${userId}`;
  const read = async (userId) =>
    Object.entries(await redis.hgetall(key(userId))).map(([productId, quantity]) =>
      ({ productId: Number(productId), quantity: Number(quantity) }));
  const auth = requireAuth(jwtSecret);
  const internal = requireInternal(internalKey);

  app.get('/api/cart', auth, async (req, res) => res.json({ items: await read(req.user.sub) }));

  app.put('/api/cart/items/:productId', auth, async (req, res) => {
    const productId = Number(req.params.productId);
    const quantity = Number(req.body?.quantity);
    if (!Number.isInteger(productId) || productId < 1 || !Number.isInteger(quantity) || quantity < 0 || quantity > 10) {
      throw httpError(400, 'Quantity must be between 0 and 10');
    }
    if (quantity === 0) {
      await redis.hdel(key(req.user.sub), String(productId));
    } else {
      await getProduct(productId, req.id); // rejects unknown products
      await redis.hset(key(req.user.sub), String(productId), String(quantity));
      await redis.expire(key(req.user.sub), WEEK);
    }
    res.json({ items: await read(req.user.sub) });
  });

  app.get('/internal/carts/:userId', internal, async (req, res) =>
    res.json({ items: await read(req.params.userId) }));

  app.delete('/internal/carts/:userId', internal, async (req, res) => {
    await redis.del(key(req.params.userId));
    res.json({ cleared: true });
  });

  app.use(errorHandler);
  return app;
}
