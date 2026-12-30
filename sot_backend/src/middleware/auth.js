import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { AppError } from '../domain/errors.js';

export function requireAdmin(req, _res, next) {
  const header = req.get('authorization');
  if (!header?.startsWith('Bearer ')) return next(new AppError(401, 'UNAUTHENTICATED', 'Autentikasi diperlukan.'));
  try {
    const claims = jwt.verify(header.slice(7), config.jwtSecret, { algorithms: ['HS256'] });
    if (claims.role !== 'admin' || !claims.sub) throw new Error('invalid claims');
    req.admin = { id: claims.sub, email: claims.email, name: claims.name, role: claims.role };
    return next();
  } catch {
    return next(new AppError(401, 'UNAUTHENTICATED', 'Token tidak valid atau kedaluwarsa.'));
  }
}
