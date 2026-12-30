import test from 'node:test';
import assert from 'node:assert/strict';

process.env.DB_HOST = '127.0.0.1';
process.env.DB_NAME = 'test';
process.env.DB_USER = 'test';
process.env.DB_PASSWORD = 'test';
process.env.JWT_SECRET = 'test-only-secret-that-is-long-enough-for-hs256';

const { AppError } = await import('../src/domain/errors.js');
const { updateWeightsAtomically } = await import('../src/services/ranking-service.js');
const weights = { price: 25, processorScore: 15, ram: 15, ssd: 10, batteryMah: 15, weight: 5, displayScore: 15 };
const current = { ...weights };

test('valid weights are read and written within one transaction', async () => {
  const events = [];
  const result = await updateWeightsAtomically(weights, {
    transaction: async (work) => { events.push('begin'); const value = await work({}); events.push('commit'); return value; },
    readActiveWeights: async () => { events.push('read'); return current; },
    persistWeights: async (next) => { events.push('write'); assert.deepEqual(next, weights); },
  });
  assert.deepEqual(events, ['begin', 'read', 'write', 'commit']);
  assert.equal(result.totalWeight, 100);
});

test('invalid weights never start a transaction', async () => {
  let started = false;
  await assert.rejects(() => updateWeightsAtomically({ ...weights, price: 24 }, {
    transaction: async () => { started = true; }, readActiveWeights: async () => current, persistWeights: async () => {},
  }), AppError);
  assert.equal(started, false);
});

test('a persistence failure escapes the transaction callback for rollback', async () => {
  let rolledBack = false;
  await assert.rejects(() => updateWeightsAtomically(weights, {
    transaction: async (work) => { try { await work({}); } catch (error) { rolledBack = true; throw error; } },
    readActiveWeights: async () => current,
    persistWeights: async () => { throw new Error('simulated write failure'); },
  }), /simulated write failure/);
  assert.equal(rolledBack, true);
});
