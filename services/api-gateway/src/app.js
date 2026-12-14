import rateLimit from 'express-rate-limit';
import { createProxyMiddleware } from 'http-proxy-middleware';
import { baseApp, errorHandler, logger } from './common.js';

export function createApp({ routes, limitPerMinute = 300, trustProxy = 0 }) {
  // json: false so request bodies are streamed to the services untouched.
  const app = baseApp({ json: false });
  // Number of proxies (Nginx, load balancer) in front, so limits apply per client IP.
  app.set('trust proxy', trustProxy);
  app.use('/api', rateLimit({ windowMs: 60_000, limit: limitPerMinute, standardHeaders: true, legacyHeaders: false }));

  for (const [prefix, target] of Object.entries(routes)) {
    // Label metrics by prefix; proxied requests have no Express route.
    app.use(prefix, (req, res, next) => { res.locals.route = prefix; next(); });
    app.use(createProxyMiddleware({
      target,
      pathFilter: (path) => path === prefix || path.startsWith(`${prefix}/`) || path.startsWith(`${prefix}?`),
      changeOrigin: true,
      proxyTimeout: 10_000,
      on: {
        error(err, req, res) {
          logger.error({ requestId: req.id, target, err: err.message }, 'proxy error');
          if (!res.headersSent) res.writeHead(502, { 'content-type': 'application/json' });
          res.end(JSON.stringify({ error: 'Service unavailable' }));
        },
      },
    }));
  }

  app.use((req, res) => res.status(404).json({ error: 'Not found' }));
  app.use(errorHandler);
  return app;
}
