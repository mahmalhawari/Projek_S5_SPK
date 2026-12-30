import 'dotenv/config';

const required = ['DB_HOST', 'DB_NAME', 'DB_USER', 'DB_PASSWORD', 'JWT_SECRET'];
for (const key of required) {
if (process.env[key] === undefined) throw new Error(`Missing required environment variable: ${key}`);
}
if (process.env.JWT_SECRET.length < 32) throw new Error('JWT_SECRET must contain at least 32 characters');

const positiveInt = (value, fallback) => {
  const parsed = Number(value ?? fallback);
  if (!Number.isInteger(parsed) || parsed <= 0) throw new Error('Invalid positive integer configuration');
  return parsed;
};

export const config = Object.freeze({
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: positiveInt(process.env.PORT, 3000),
  db: {
    host: process.env.DB_HOST, port: positiveInt(process.env.DB_PORT, 3306),
    database: process.env.DB_NAME, user: process.env.DB_USER, password: process.env.DB_PASSWORD,
    connectionLimit: positiveInt(process.env.DB_CONNECTION_LIMIT, 10),
  },
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '1h',
  corsOrigins: (process.env.CORS_ORIGINS ?? '').split(',').map((item) => item.trim()).filter(Boolean),
  bodyLimit: process.env.BODY_LIMIT ?? '32kb',
  trustProxy: process.env.TRUST_PROXY === 'true' || process.env.TRUST_PROXY === '1',
  imageStorageDir: process.env.IMAGE_STORAGE_DIR ?? './data/laptop-images',
  imagePublicBaseUrl: process.env.IMAGE_PUBLIC_BASE_URL ?? `http://localhost:${positiveInt(process.env.PORT, 3000)}`,
});

if (config.nodeEnv === 'production' && (!process.env.IMAGE_STORAGE_DIR || !process.env.IMAGE_PUBLIC_BASE_URL)) {
  throw new Error('IMAGE_STORAGE_DIR and IMAGE_PUBLIC_BASE_URL are required in production');
}
