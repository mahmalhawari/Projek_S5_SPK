import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import bcrypt from 'bcryptjs';

process.env.NODE_ENV = 'test';
process.env.DB_HOST = '127.0.0.1';
process.env.DB_NAME = 'laptrank_test';
process.env.DB_USER = 'laptrank_user';
process.env.DB_PASSWORD = 'super-secret-db-password-value';
process.env.JWT_SECRET = 'test-only-secret-that-is-long-enough-for-hs256';
process.env.CORS_ORIGINS = 'http://localhost:5173';

const [{ app }, { pool }] = await Promise.all([
  import('../src/app.js'),
  import('../src/config/database.js'),
]);

function makeLaptopRow(overrides = {}) {
  return {
    id: 'r-01',
    isDemo: 0,
    dataStatus: 'complete',
    researchEligible: 1,
    sourceOrder: 1,
    brand: 'Asus',
    model: 'VivoBook Go 14',
    sku: 'E1404FA-NK521WS',
    price: 5299000,
    priceSourceUrl: 'https://www.tokopedia.com',
    priceVerifiedAt: '2025-01-15',
    processorName: 'AMD Ryzen 5 7520U',
    processorBenchmark: 10226,
    processorScore: 4,
    benchmarkSource: 'https://www.cpubenchmark.net',
    benchmarkVerifiedAt: '2025-01-15',
    ram: 8,
    ssd: 512,
    batteryMah: 5000,
    batteryVoltage: 7.74,
    batteryWh: 39,
    weight: 1.38,
    resolutionScore: 3,
    panelScore: 3,
    brightnessScore: 2,
    displayScore: 2.67,
    screenResolution: '1920x1080',
    panelType: 'IPS',
    screenBrightness: 250,
    colorCoverage: '45% NTSC',
    sourceUrl: 'https://www.asus.com',
    description: 'Laptop untuk tugas kuliah harian.',
    ports: 'USB-A, USB-C, HDMI',
    screen: '14" FHD IPS',
    verifiedAt: '2025-01-15',
    ...overrides,
  };
}

function makeLaptopPayload(overrides = {}) {
  return {
    isDemo: false,
    dataStatus: 'complete',
    researchEligible: true,
    sourceOrder: 1,
    brand: 'Asus',
    model: 'VivoBook Go 14',
    sku: 'E1404FA-NK521WS',
    price: 5299000,
    priceSourceUrl: 'https://www.tokopedia.com',
    priceVerifiedAt: '2025-01-15',
    processorName: 'AMD Ryzen 5 7520U',
    processorBenchmark: 10226,
    processorScore: 4,
    benchmarkSource: 'https://www.cpubenchmark.net',
    benchmarkVerifiedAt: '2025-01-15',
    ram: 8,
    ssd: 512,
    batteryMah: 5000,
    batteryVoltage: 7.74,
    batteryWh: 39,
    weight: 1.38,
    resolutionScore: 3,
    panelScore: 3,
    brightnessScore: 2,
    displayScore: 2.67,
    screenResolution: '1920x1080',
    panelType: 'IPS',
    screenBrightness: 250,
    colorCoverage: '45% NTSC',
    sourceUrl: 'https://www.asus.com',
    description: 'Laptop untuk tugas kuliah harian.',
    ports: 'USB-A, USB-C, HDMI',
    screen: '14" FHD IPS',
    verifiedAt: '2025-01-15',
    ...overrides,
  };
}

const defaultWeightRows = [
  { id: 'price', weight: 25 },
  { id: 'processorScore', weight: 15 },
  { id: 'ram', weight: 15 },
  { id: 'ssd', weight: 10 },
  { id: 'batteryMah', weight: 15 },
  { id: 'weight', weight: 5 },
  { id: 'displayScore', weight: 15 },
];

async function withServer(t, fn) {
  const server = createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise((resolve, reject) => server.close((err) => (err ? reject(err) : resolve()))));
  const { port } = server.address();
  await fn(`http://127.0.0.1:${port}/api/v1`);
}

test('health endpoint reports ok and hides secrets on db failure', async (t) => {
  await withServer(t, async (baseUrl) => {
    const execMock = t.mock.method(pool, 'execute', async () => [[{ 1: 1 }]]);
    const okRes = await fetch(`${baseUrl}/health`);
    assert.equal(okRes.status, 200);
    assert.deepEqual(await okRes.json(), { data: { status: 'ok', database: 'ok' } });
    execMock.mock.restore();

    const failMock = t.mock.method(pool, 'execute', async () => {
      throw new Error(`connect failed for ${process.env.DB_PASSWORD}`);
    });
    const failRes = await fetch(`${baseUrl}/health`);
    assert.equal(failRes.status, 503);
    const bodyText = await failRes.text();
    assert.deepEqual(JSON.parse(bodyText), { data: { status: 'unavailable', database: 'unavailable' } });
    assert.doesNotMatch(bodyText, /super-secret-db-password-value/);
    failMock.mock.restore();
  });
});

test('public catalog, detail, criteria, weights, and rankings endpoints follow contract', async (t) => {
  await withServer(t, async (baseUrl) => {
    const r1 = makeLaptopRow({ id: 'r-01', price: 5000000, sourceOrder: 1 });
    const r2 = makeLaptopRow({ id: 'r-02', brand: 'Lenovo', model: 'IdeaPad', sku: 'SKU-2', price: 6000000, sourceOrder: 2 });

    const execMock = t.mock.method(pool, 'execute', async (sql, params) => {
      if (sql.startsWith('SELECT COUNT(*) AS total FROM laptops')) return [[{ total: 1 }]];
      if (sql.includes('FROM laptops WHERE') && sql.includes('LIMIT ? OFFSET ?')) {
        assert.equal(typeof params[params.length - 1], 'string');
        assert.equal(typeof params[params.length - 2], 'string');
        return [[r1]];
      }
      if (sql.includes('FROM laptops WHERE id = ?')) {
        return params[0] === 'r-01' ? [[r1]] : [[]];
      }
      if (sql.includes('FROM criteria ORDER BY source_order')) {
        return [[{ id: 'price', code: 'C1', name: 'Harga Laptop', direction: 'cost', unit: 'IDR', description: 'Harga', defaultWeight: 25, sourceOrder: 1 }]];
      }
      if (sql.includes('FROM criteria c JOIN criterion_weights')) {
        return [defaultWeightRows];
      }
      if (sql.includes('WHERE is_demo = FALSE AND research_eligible = TRUE')) {
        return [[
          { id: 'r-01', brand: 'Asus', model: 'VivoBook Go 14', isDemo: 0, researchEligible: 1, sourceOrder: 1, price: 5000000, processorScore: 4, ram: 8, ssd: 512, batteryMah: 5000, weight: 1.38, displayScore: 2.67 },
          { id: 'r-02', brand: 'Lenovo', model: 'IdeaPad', isDemo: 0, researchEligible: 1, sourceOrder: 2, price: 6000000, processorScore: 4, ram: 8, ssd: 512, batteryMah: 5000, weight: 1.5, displayScore: 2.67 },
        ]];
      }
      throw new Error(`Unexpected SQL: ${sql}`);
    });
    t.after(() => execMock.mock.restore());

    const listRes = await fetch(`${baseUrl}/laptops?q=Asus&minPrice=1000000&maxPrice=7000000&page=1&pageSize=10`, {
      headers: { Origin: 'http://localhost:5173' },
    });
    assert.equal(listRes.status, 200);
    assert.equal(listRes.headers.get('access-control-allow-origin'), 'http://localhost:5173');
    const listJson = await listRes.json();
    assert.equal(listJson.data.length, 1);
    assert.deepEqual(listJson.meta, { page: 1, pageSize: 10, totalItems: 1, totalPages: 1 });

    const badRangeRes = await fetch(`${baseUrl}/laptops?minPrice=8000000&maxPrice=5000000`);
    assert.equal(badRangeRes.status, 400);
    assert.equal((await badRangeRes.json()).error.code, 'BAD_REQUEST');

    const detailRes = await fetch(`${baseUrl}/laptops/r-01`);
    assert.equal(detailRes.status, 200);
    assert.equal((await detailRes.json()).data.id, 'r-01');

    const notFoundRes = await fetch(`${baseUrl}/laptops/missing-id`);
    assert.equal(notFoundRes.status, 404);
    assert.equal((await notFoundRes.json()).error.code, 'NOT_FOUND');

    const criteriaRes = await fetch(`${baseUrl}/criteria`);
    assert.equal(criteriaRes.status, 200);
    assert.equal((await criteriaRes.json()).data[0].code, 'C1');

    const weightsRes = await fetch(`${baseUrl}/weights`);
    assert.equal(weightsRes.status, 200);
    assert.equal((await weightsRes.json()).data.totalWeight, 100);

    const rankingsRes = await fetch(`${baseUrl}/rankings`);
    assert.equal(rankingsRes.status, 200);
    const rankingsJson = await rankingsRes.json();
    assert.equal(rankingsJson.data.alternativeCount, 2);
    assert.equal(rankingsJson.data.rankings[0].id, 'r-01');
    assert.equal(rankingsJson.data.rankings[0].rank, 1);
  });
});

test('admin login, laptop CRUD, weights update, calculations, and CORS preflight work end-to-end', async (t) => {
  const passwordHash = await bcrypt.hash('CorrectAdminPass123!', 4);

  await withServer(t, async (baseUrl) => {
    let currentWeights = Object.fromEntries(defaultWeightRows.map((row) => [row.id, row.weight]));
    let storedLaptop = makeLaptopRow({ id: 'custom-01' });

    const handleSql = async (sql, params) => {
      if (sql.includes('FROM admin_users WHERE email = ?')) {
        if (params[0] === 'admin@iuqi.ac.id') {
          return [[{ id: 'admin-1', email: 'admin@iuqi.ac.id', name: 'Admin IUQI', passwordHash, role: 'admin', isActive: 1 }]];
        }
        return [[]];
      }
      if (sql.startsWith('INSERT INTO laptops')) {
        if (params[0] === 'dup-id') {
          const err = new Error('Duplicate entry');
          err.code = 'ER_DUP_ENTRY';
          throw err;
        }
        storedLaptop = makeLaptopRow({ id: params[0] });
        return [{ affectedRows: 1 }];
      }
      if (sql.startsWith('SELECT ') && sql.includes('FROM laptops WHERE id = ?')) {
        return params[0] === storedLaptop.id ? [[storedLaptop]] : [[]];
      }
      if (sql.startsWith('UPDATE laptops SET')) {
        storedLaptop = { ...storedLaptop, model: 'Updated Model' };
        return [{ affectedRows: 1 }];
      }
      if (sql.startsWith('DELETE FROM laptops WHERE id = ?')) {
        return [{ affectedRows: params[0] === storedLaptop.id ? 1 : 0 }];
      }
      if (sql.includes('FROM criteria c JOIN criterion_weights')) {
        return [Object.entries(currentWeights).map(([id, weight]) => ({ id, weight }))];
      }
      if (sql.startsWith('UPDATE criterion_weights SET weight_percent = ?')) {
        currentWeights = { ...currentWeights, [params[1]]: params[0] };
        return [{ affectedRows: 1 }];
      }
      if (sql.includes('WHERE is_demo = FALSE AND research_eligible = TRUE')) {
        return [[
          { id: 'r-01', brand: 'Asus', model: 'VivoBook Go 14', isDemo: 0, researchEligible: 1, sourceOrder: 1, price: 5000000, processorScore: 4, ram: 8, ssd: 512, batteryMah: 5000, weight: 1.38, displayScore: 2.67 },
        ]];
      }
      throw new Error(`Unexpected SQL: ${sql}`);
    };

    const execMock = t.mock.method(pool, 'execute', handleSql);
    const connMock = t.mock.method(pool, 'getConnection', async () => ({
      beginTransaction: async () => {},
      commit: async () => {},
      rollback: async () => {},
      release: () => {},
      execute: handleSql,
    }));
    t.after(() => {
      execMock.mock.restore();
      connMock.mock.restore();
    });

    const deniedCors = await fetch(`${baseUrl}/laptops`, { method: 'OPTIONS', headers: { Origin: 'https://evil.example' } });
    assert.equal(deniedCors.status, 403);

    const badLogin = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@iuqi.ac.id', password: 'wrong-password' }),
    });
    assert.equal(badLogin.status, 401);
    assert.equal((await badLogin.json()).error.code, 'INVALID_CREDENTIALS');

    const okLogin = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@iuqi.ac.id', password: 'CorrectAdminPass123!' }),
    });
    assert.equal(okLogin.status, 200);
    const loginJson = await okLogin.json();
    assert.equal(loginJson.data.tokenType, 'Bearer');
    assert.equal(loginJson.data.admin.email, 'admin@iuqi.ac.id');
    const authHeader = { Authorization: `Bearer ${loginJson.data.accessToken}`, 'Content-Type': 'application/json' };

    const createRes = await fetch(`${baseUrl}/admin/laptops`, {
      method: 'POST',
      headers: authHeader,
      body: JSON.stringify(makeLaptopPayload({ id: 'custom-01' })),
    });
    assert.equal(createRes.status, 201);
    assert.equal((await createRes.json()).data.id, 'custom-01');

    const dupRes = await fetch(`${baseUrl}/admin/laptops`, {
      method: 'POST',
      headers: authHeader,
      body: JSON.stringify(makeLaptopPayload({ id: 'dup-id' })),
    });
    assert.equal(dupRes.status, 409);
    assert.equal((await dupRes.json()).error.code, 'CONFLICT');

    const invalidCreate = await fetch(`${baseUrl}/admin/laptops`, {
      method: 'POST',
      headers: authHeader,
      body: JSON.stringify(makeLaptopPayload({ processorScore: 9 })),
    });
    assert.equal(invalidCreate.status, 422);
    assert.equal((await invalidCreate.json()).error.code, 'VALIDATION_ERROR');

    const updateRes = await fetch(`${baseUrl}/admin/laptops/custom-01`, {
      method: 'PUT',
      headers: authHeader,
      body: JSON.stringify(makeLaptopPayload({ model: 'Updated Model' })),
    });
    assert.equal(updateRes.status, 200);
    assert.equal((await updateRes.json()).data.model, 'Updated Model');

    const invalidWeights = await fetch(`${baseUrl}/admin/weights`, {
      method: 'PUT',
      headers: authHeader,
      body: JSON.stringify({ weights: { ...currentWeights, price: 99 } }),
    });
    assert.equal(invalidWeights.status, 422);

    const nextWeights = { price: 30, processorScore: 15, ram: 15, ssd: 10, batteryMah: 10, weight: 5, displayScore: 15 };
    const okWeights = await fetch(`${baseUrl}/admin/weights`, {
      method: 'PUT',
      headers: authHeader,
      body: JSON.stringify({ weights: nextWeights }),
    });
    assert.equal(okWeights.status, 200);
    assert.deepEqual((await okWeights.json()).data, { weights: nextWeights, totalWeight: 100 });

    const calcRes = await fetch(`${baseUrl}/admin/calculations/current`, { headers: authHeader });
    assert.equal(calcRes.status, 200);
    assert.deepEqual((await calcRes.json()).data.weightsUsed, nextWeights);

    const delRes = await fetch(`${baseUrl}/admin/laptops/custom-01`, { method: 'DELETE', headers: authHeader });
    assert.equal(delRes.status, 204);

    const delMissing = await fetch(`${baseUrl}/admin/laptops/non-existent`, { method: 'DELETE', headers: authHeader });
    assert.equal(delMissing.status, 404);
  });
});
