import express from 'express';
import helmet from 'helmet';
import { config } from './config/env.js';
import { requestContext } from './middleware/request-context.js';
import { errorHandler, notFoundHandler } from './middleware/error-handler.js';
import { mkdir } from 'node:fs/promises';
import publicRoutes from './routes/public-routes.js';
import adminRoutes from './routes/admin-routes.js';

export const app = express();
app.disable('x-powered-by');
if (config.trustProxy) app.set('trust proxy', 1);
app.use(helmet());
app.use(requestContext);
app.use((req, res, next) => {
  const origin = req.get('origin');
  if (origin && config.corsOrigins.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  }
  if (req.method === 'OPTIONS') return res.status(origin && config.corsOrigins.includes(origin) ? 204 : 403).end();
  return next();
});
app.use(express.json({ limit: config.bodyLimit, strict: true }));
await mkdir(config.imageStorageDir, { recursive: true });
app.use('/api/v1/media/laptops', express.static(config.imageStorageDir, { fallthrough: true, immutable: true, maxAge: '1y' }));
app.use('/api/v1', publicRoutes, adminRoutes);
app.use(notFoundHandler);
app.use(errorHandler);
export default app;
