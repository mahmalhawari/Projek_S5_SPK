import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateRankings, validateWeights } from '../src/domain/criteria.js';
import { validateLaptop, validateLaptopId } from '../src/domain/laptop.js';
import { AppError } from '../src/domain/errors.js';

const weights = { price: 25, processorScore: 15, ram: 15, ssd: 10, batteryMah: 15, weight: 5, displayScore: 15 };
const candidate = (id, values = {}) => ({ id, brand: 'Test', model: id, sourceOrder: Number(id), isDemo: false, researchEligible: true,
  price: 100, processorScore: 4, ram: 8, ssd: 256, batteryMah: 4000, weight: 1.5, displayScore: 3, ...values });

const validLaptopPayload = (overrides = {}) => ({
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
});

test('weights require seven keys and an exact total of 100', () => {
  assert.equal(validateWeights(weights), true);
  assert.equal(validateWeights({ ...weights, price: 24.99 }), false);
  assert.equal(validateWeights({ ...weights, extra: 0 }), false);
});

test('cost and benefit normalize, equal scores share rank, stable order uses sourceOrder', () => {
  const rows = calculateRankings([candidate('2'), candidate('1')], weights);
  assert.deepEqual(rows.map((row) => row.id), ['1', '2']);
  assert.deepEqual(rows.map((row) => row.rank), [1, 1]);
  assert.equal(rows[0].normalizedValues.price, 1);
  assert.equal(rows[0].normalizedValues.processorScore, 1);
});

test('ranking excludes demo and research-ineligible laptops', () => {
  const rows = calculateRankings([candidate('1'), candidate('2', { isDemo: true }), candidate('3', { researchEligible: false })], weights);
  assert.deepEqual(rows.map((row) => row.id), ['1']);
});

test('invalid candidate data is excluded and no non-finite score is returned', () => {
  const rows = calculateRankings([candidate('1'), candidate('2', { price: 0 })], weights);
  assert.equal(rows.length, 1);
  assert.ok(Number.isFinite(rows[0].score));
});

test('empty eligible candidate set returns empty array', () => {
  assert.deepEqual(calculateRankings([candidate('1', { isDemo: true })], weights), []);
  assert.deepEqual(calculateRankings([], weights), []);
});

test('validateLaptop accepts valid payload and rejects invalid dates, bounds, and ids', () => {
  assert.doesNotThrow(() => validateLaptop(validLaptopPayload()));
  assert.throws(() => validateLaptop(validLaptopPayload({ priceVerifiedAt: '2025-02-30' })), AppError);
  assert.throws(() => validateLaptop(validLaptopPayload({ processorScore: 5.5 })), AppError);
  assert.throws(() => validateLaptop(validLaptopPayload({ resolutionScore: 6 })), AppError);
  assert.throws(() => validateLaptop(validLaptopPayload({ id: 'bad id!' })), AppError);
  assert.throws(() => validateLaptopId('../etc'), AppError);
});
