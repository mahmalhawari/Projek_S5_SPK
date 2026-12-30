import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCatalogWhere } from '../src/repositories/catalog-query.js';

test('catalog filters are conjunctive and all user values are bound', () => {
  const { clause, values } = buildCatalogWhere({
    q: "A%' OR 1=1 --", brand: 'Asus', minPrice: 100, maxPrice: 200, ram: 8, ssd: 512,
  });
  assert.equal((clause.match(/ AND /g) ?? []).length, 5);
  assert.match(clause, /brand LIKE \?/);
  assert.doesNotMatch(clause, /A%' OR 1=1/);
  assert.deepEqual(values, ["%A%' OR 1=1 --%", "%A%' OR 1=1 --%", "%A%' OR 1=1 --%", 'Asus', 100, 200, 8, 512]);
});

test('empty catalog filters produce no where clause', () => {
  assert.deepEqual(buildCatalogWhere({}), { clause: '', values: [] });
});
