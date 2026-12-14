import Redis from 'ioredis';
import { required, serve, callService, logger } from './common.js';
import { createApp } from './app.js';

const redis = new Redis(required('REDIS_URL'), { maxRetriesPerRequest: 1 });
redis.on('error', (err) => logger.warn({ err: err.message }, 'redis error'));
const productUrl = required('PRODUCT_SERVICE_URL');

const app = createApp({
  redis,
  jwtSecret: required('JWT_SECRET'),
  internalKey: required('INTERNAL_API_KEY'),
  getProduct: (id, requestId) => callService(`${productUrl}/api/products/${id}`, { requestId }),
});
serve(app, Number(process.env.PORT || 3003), async () => redis.disconnect());
