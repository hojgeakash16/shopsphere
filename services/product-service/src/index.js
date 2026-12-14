import pg from 'pg';
import Redis from 'ioredis';
import { required, serve, logger } from './common.js';
import { createApp } from './app.js';

const db = new pg.Pool({ connectionString: required('DATABASE_URL'), connectionTimeoutMillis: 3000 });
db.on('error', (err) => logger.error({ err: err.message }, 'database connection lost'));
const cache = new Redis(required('REDIS_URL'), { maxRetriesPerRequest: 1 });
cache.on('error', (err) => logger.warn({ err: err.message }, 'redis error'));

const app = createApp({ db, cache, internalKey: required('INTERNAL_API_KEY') });
serve(app, Number(process.env.PORT || 3002), async () => { await db.end(); cache.disconnect(); });
