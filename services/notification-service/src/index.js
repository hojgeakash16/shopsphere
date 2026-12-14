import os from 'node:os';
import Redis from 'ioredis';
import { baseApp, required, serve, logger } from './common.js';
import { consume } from './consumer.js';

const url = required('REDIS_URL');
// A blocking read needs its own connection, separate from health checks.
const reader = new Redis(url);
const redis = new Redis(url, { maxRetriesPerRequest: 1 });
for (const c of [reader, redis]) c.on('error', (err) => logger.warn({ err: err.message }, 'redis error'));

let sent = 0;
let stopping = false;
const app = baseApp({ readiness: () => redis.ping() });
app.get('/stats', (req, res) => res.json({ sent }));

serve(app, Number(process.env.PORT || 3006), async () => {
  stopping = true;
  reader.disconnect();
  redis.disconnect();
});
consume(reader, { name: os.hostname(), isStopping: () => stopping, onSent: () => { sent += 1; } });
