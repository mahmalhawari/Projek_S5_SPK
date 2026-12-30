import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';

process.env.JWT_SECRET = 'test-only-secret-that-is-long-enough-for-hs256';
process.env.DB_HOST = '127.0.0.1';
process.env.DB_NAME = 'test';
process.env.DB_USER = 'test';
process.env.DB_PASSWORD = 'test';

const [{ default: express }, { default: jwt }, { requireAdmin }, { requestContext }, { errorHandler }] = await Promise.all([
  import('express'), import('jsonwebtoken'), import('../src/middleware/auth.js'),
  import('../src/middleware/request-context.js'), import('../src/middleware/error-handler.js'),
]);

test('admin route denies missing and non-admin tokens and accepts a valid admin token', async (t) => {
  const app = express();
  app.use(requestContext);
  app.get('/admin/write', requireAdmin, (req, res) => res.json({ admin: req.admin.role }));
  app.use(errorHandler);
  const server = createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())));
  const address = server.address();
  const endpoint = `http://127.0.0.1:${address.port}/admin/write`;

  const missing = await fetch(endpoint);
  assert.equal(missing.status, 401);
  assert.equal((await missing.json()).error.code, 'UNAUTHENTICATED');

  const wrongRole = jwt.sign({ role: 'user' }, process.env.JWT_SECRET, { subject: 'u-1', algorithm: 'HS256' });
  const denied = await fetch(endpoint, { headers: { Authorization: `Bearer ${wrongRole}` } });
  assert.equal(denied.status, 401);

  const adminToken = jwt.sign({ role: 'admin', email: 'operator@example.test' }, process.env.JWT_SECRET, { subject: 'a-1', algorithm: 'HS256' });
  const accepted = await fetch(endpoint, { headers: { Authorization: `Bearer ${adminToken}` } });
  assert.equal(accepted.status, 200);
  assert.deepEqual(await accepted.json(), { admin: 'admin' });
});
