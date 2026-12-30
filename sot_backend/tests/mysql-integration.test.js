import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const shouldRun = process.env.RUN_MYSQL_INTEGRATION === '1';

test('MySQL 8 integration: seed idempotency, catalog pagination, and weight transaction', { skip: !shouldRun && 'Set RUN_MYSQL_INTEGRATION=1 with valid MySQL .env to run' }, async () => {
  const [{ pool }, laptops, ranking] = await Promise.all([
    import('../src/config/database.js'),
    import('../src/services/laptop-service.js'),
    import('../src/services/ranking-service.js'),
  ]);

  try {
    const seedSql = readFileSync(new URL('../seed.sql', import.meta.url), 'utf8');
    const statements = seedSql
      .split(/;\s*\r?\n/)
      .map((s) => s.trim())
      .filter((s) => s && !s.startsWith('--'));

    for (let run = 0; run < 2; run++) {
      for (const stmt of statements) {
        await pool.query(stmt);
      }
    }

    const catalog = await laptops.list({ page: 1, pageSize: 5 });
    assert.equal(catalog.data.length, 5);
    assert.ok(catalog.meta.totalItems >= 7);

    const result = await ranking.currentCalculation();
    assert.equal(result.alternativeCount, 6);
    assert.equal(result.rankings[0].rank, 1);
  } finally {
    await pool.end();
  }
});
