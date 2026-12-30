import { config } from '../config/env.js';
import { AppError } from '../domain/errors.js';

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1']);

export function requireHttpsOutsideLocalhost(req, _res, next) {
  if (config.nodeEnv !== 'production') return next();
  const host = (req.hostname ?? '').toLowerCase();
  if (LOCAL_HOSTS.has(host) || req.secure) return next();
  return next(new AppError(403, 'FORBIDDEN', 'Akses autentikasi dan admin wajib menggunakan HTTPS.'));
}
