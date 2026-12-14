import { logger } from './common.js';

const STREAM = 'orders.events';
const GROUP = 'notifications';

export const formatEmail = (event) => ({
  to: event.email,
  subject: `Order ${event.orderId.slice(0, 8)} confirmed`,
  body: `We received your payment of Rs ${(event.totalPaise / 100).toFixed(2)}.`,
});

// Reads events through a consumer group, so replicas share the work.
export async function consume(redis, { name, isStopping, onSent }) {
  const ensureGroup = () => redis.xgroup('CREATE', STREAM, GROUP, '0', 'MKSTREAM')
    .catch((err) => { if (!err.message.startsWith('BUSYGROUP')) throw err; });

  const handle = async (entries) => {
    for (const [id, fields] of entries) {
      try {
        const email = formatEmail(JSON.parse(fields[1]));
        logger.info({ email }, 'email sent (simulated)');
        onSent();
      } catch (err) {
        logger.error({ id, err: err.message }, 'bad event dropped');
      }
      await redis.xack(STREAM, GROUP, id);
    }
  };

  while (!isStopping()) {
    try {
      await ensureGroup();
      // Take over events that a crashed replica read but never acknowledged.
      const [, stale] = await redis.xautoclaim(STREAM, GROUP, name, 60000, '0');
      await handle(stale.filter(Boolean));
      const result = await redis.xreadgroup('GROUP', GROUP, name, 'COUNT', 10, 'BLOCK', 2000, 'STREAMS', STREAM, '>');
      if (result) await handle(result[0][1]);
    } catch (err) {
      if (isStopping()) break;
      logger.warn({ err: err.message }, 'consumer error, retrying');
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
}
