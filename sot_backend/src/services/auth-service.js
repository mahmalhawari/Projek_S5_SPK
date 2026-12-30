import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { AppError } from '../domain/errors.js';
import { findAdminByEmail } from '../repositories/admin-repository.js';

const INVALID = () => new AppError(401, 'INVALID_CREDENTIALS', 'Email atau password tidak valid.');
const dummyHash = '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';

export async function login(email, password) {
  if (typeof email !== 'string' || email.length > 254 || typeof password !== 'string' || password.length < 1 || password.length > 128) throw INVALID();
  const admin = await findAdminByEmail(email.trim().toLowerCase());
  const matches = await bcrypt.compare(password, admin?.passwordHash ?? dummyHash);
  if (!admin || !admin.isActive || !matches || admin.role !== 'admin') throw INVALID();
  const accessToken = jwt.sign({ email: admin.email, name: admin.name, role: admin.role }, config.jwtSecret, {
    subject: admin.id, expiresIn: config.jwtExpiresIn, algorithm: 'HS256',
  });
  const decoded = jwt.decode(accessToken);
  return { accessToken, tokenType: 'Bearer', expiresIn: decoded.exp - decoded.iat, admin: { id: admin.id, email: admin.email, name: admin.name, role: admin.role } };
}
