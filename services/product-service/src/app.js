import { baseApp, errorHandler, httpError, requireInternal, logger } from './common.js';

const COLUMNS = 'id, name, description, category, price_paise AS "pricePaise", mrp_paise AS "mrpPaise", image, stock';

export function createApp({ db, cache, internalKey }) {
  const app = baseApp({ readiness: () => db.query('SELECT 1') });

  // The cache is optional: if Redis is down we read from the database.
  async function cached(key, load) {
    try {
      const hit = await cache.get(key);
      if (hit) return JSON.parse(hit);
    } catch (err) { logger.warn({ err: err.message }, 'cache read failed'); }
    const value = await load();
    if (value) cache.set(key, JSON.stringify(value), 'EX', 30).catch(() => {});
    return value;
  }
  const invalidate = (ids) =>
    cache.del('products:all', ...ids.map((id) => `products:${id}`)).catch(() => {});

  app.get('/api/products', async (req, res) => {
    res.json(await cached('products:all', async () =>
      (await db.query(`SELECT ${COLUMNS} FROM products ORDER BY id`)).rows));
  });

  app.get('/api/products/:id', async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1 || id > 2147483647) throw httpError(404, 'Product not found');
    const product = await cached(`products:${id}`, async () =>
      (await db.query(`SELECT ${COLUMNS} FROM products WHERE id = $1`, [id])).rows[0]);
    if (!product) throw httpError(404, 'Product not found');
    res.json(product);
  });

  app.post('/internal/reservations', requireInternal(internalKey), async (req, res) => {
    const { orderId, items } = req.body || {};
    if (!orderId || !Array.isArray(items) || !items.length ||
        !items.every((i) => Number.isInteger(i.productId) && Number.isInteger(i.quantity) && i.quantity > 0)) {
      throw httpError(400, 'orderId and items are required');
    }
    const client = await db.connect();
    try {
      await client.query('BEGIN');
      const fresh = await client.query(
        'INSERT INTO reservations (order_id, items) VALUES ($1, $2) ON CONFLICT DO NOTHING',
        [orderId, JSON.stringify(items)]);
      const priced = [];
      // Sorted so that two checkouts lock rows in the same order (no deadlocks).
      for (const { productId, quantity } of [...items].sort((a, b) => a.productId - b.productId)) {
        const result = fresh.rowCount
          ? await client.query(
              'UPDATE products SET stock = stock - $2 WHERE id = $1 AND stock >= $2 RETURNING id, name, price_paise',
              [productId, quantity])
          : await client.query('SELECT id, name, price_paise FROM products WHERE id = $1', [productId]);
        if (!result.rowCount) throw httpError(409, `Not enough stock for product ${productId}`);
        const row = result.rows[0];
        priced.push({ productId: row.id, name: row.name, pricePaise: row.price_paise, quantity });
      }
      await client.query('COMMIT');
      await invalidate(items.map((i) => i.productId));
      res.status(201).json({ items: priced });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  });

  app.delete('/internal/reservations/:orderId', requireInternal(internalKey), async (req, res) => {
    const client = await db.connect();
    try {
      await client.query('BEGIN');
      const result = await client.query(
        'UPDATE reservations SET released = true WHERE order_id = $1 AND released = false RETURNING items',
        [req.params.orderId]);
      const items = result.rows[0]?.items || [];
      for (const { productId, quantity } of items) {
        await client.query('UPDATE products SET stock = stock + $2 WHERE id = $1', [productId, quantity]);
      }
      await client.query('COMMIT');
      await invalidate(items.map((i) => i.productId));
      res.json({ released: items.length });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  });

  app.use(errorHandler);
  return app;
}
