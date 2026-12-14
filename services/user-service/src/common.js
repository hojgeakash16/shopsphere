// Shared plumbing. Each service keeps its own copy so it can be built and deployed alone.
import crypto from 'node:crypto';
import express from 'express';
import pino from 'pino';
import * as client from '@prometheus-io/client';
import jwt from 'jsonwebtoken';

export function required(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

export const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  base: { service: process.env.SERVICE_NAME || 'service' },
});

// Creates an Express app with request IDs, logs, metrics, /health and /ready.
export function baseApp({ readiness = async () => {}, json = true } = {}) {
  const app = express();
  app.disable('x-powered-by');

  const registry = new client.Registry();
  registry.setDefaultLabels({ service: process.env.SERVICE_NAME || 'service' });
  client.collectDefaultMetrics({ register: registry });
  const duration = new client.Histogram({
    name: 'http_request_duration_seconds',
    help: 'HTTP request duration in seconds',
    labelNames: ['method', 'route', 'status'],
    buckets: [0.01, 0.05, 0.1, 0.3, 0.5, 1, 2, 5],
    registers: [registry],
  });

  app.use((req, res, next) => {
    req.id = req.headers['x-request-id'] || crypto.randomUUID();
    req.headers['x-request-id'] = req.id;
    res.setHeader('x-request-id', req.id);
    const end = duration.startTimer();
    res.on('finish', () => {
      // Use the route pattern, not the raw URL, to keep metric labels few.
      const route = req.route ? (req.baseUrl || '') + req.route.path : res.locals.route || 'unmatched';
      const seconds = end({ method: req.method, route, status: res.statusCode });
      if (!['/health', '/ready', '/metrics'].includes(req.path)) {
        logger.info({ requestId: req.id, method: req.method, url: req.originalUrl,
          status: res.statusCode, ms: Math.round(seconds * 1000) }, 'request');
      }
    });
    next();
  });

  if (json) app.use(express.json({ limit: '100kb' }));

  app.get('/health', (req, res) => res.json({ status: 'ok' }));
  app.get('/ready', async (req, res) => {
    try {
      await readiness();
      res.json({ status: 'ready' });
    } catch (err) {
      logger.warn({ err: err.message }, 'not ready');
      res.status(503).json({ status: 'not ready' });
    }
  });
  app.get('/metrics', async (req, res) => {
    res.type(registry.contentType).send(await registry.metrics());
  });
  return app;
}

export function errorHandler(err, req, res, next) {
  const status = err.status || 500;
  if (status >= 500) logger.error({ requestId: req.id, err: err.message }, 'request failed');
  if (res.headersSent) return next(err);
  res.status(status).json({ error: status >= 500 ? 'Internal server error' : err.message });
}

export function httpError(status, message) {
  return Object.assign(new Error(message), { status });
}

export function requireAuth(secret) {
  return (req, res, next) => {
    const token = (req.headers.authorization || '').replace(/^Bearer /, '');
    try {
      req.user = jwt.verify(token, secret, { algorithms: ['HS256'] });
      next();
    } catch {
      next(httpError(401, 'Please sign in'));
    }
  };
}

// Protects service-to-service endpoints. The gateway never routes /internal.
export function requireInternal(key) {
  return (req, res, next) =>
    req.headers['x-internal-key'] === key ? next() : next(httpError(403, 'Forbidden'));
}

export async function callService(url, { method = 'GET', body, key, requestId, timeoutMs = 3000 } = {}) {
  let response;
  try {
    response = await fetch(url, {
      method,
      headers: { 'content-type': 'application/json', 'x-internal-key': key, 'x-request-id': requestId || '' },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch {
    throw httpError(503, `Dependency unavailable: ${new URL(url).host}`);
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw httpError(response.status, data.error || 'Upstream error');
  return data;
}

// Starts the server and shuts down cleanly on SIGTERM (sent by Docker and Kubernetes).
export function serve(app, port, cleanup = async () => {}) {
  const server = app.listen(port, () => logger.info({ port }, 'listening'));
  let stopping = false;
  const stop = (signal) => {
    if (stopping) return;
    stopping = true;
    logger.info({ signal }, 'shutting down');
    setTimeout(() => process.exit(1), 10000).unref();
    server.close(async () => {
      await cleanup().catch((err) => logger.error({ err: err.message }, 'cleanup failed'));
      process.exit(0);
    });
    server.closeIdleConnections();
  };
  process.on('SIGTERM', stop);
  process.on('SIGINT', stop);
  return server;
}
