import { CRITERIA } from './criteria.js';
import { validationError } from './errors.js';

export const WRITABLE_FIELDS = Object.freeze({
  isDemo: 'is_demo', dataStatus: 'data_status', researchEligible: 'research_eligible', sourceOrder: 'source_order',
  brand: 'brand', model: 'model', sku: 'sku', price: 'price', priceSourceUrl: 'price_source_url', priceVerifiedAt: 'price_verified_at',
  processorName: 'processor_name', processorBenchmark: 'processor_benchmark', processorScore: 'processor_score', benchmarkSource: 'benchmark_source', benchmarkVerifiedAt: 'benchmark_verified_at',
  ram: 'ram_gb', ssd: 'ssd_gb', batteryMah: 'battery_mah', batteryVoltage: 'battery_voltage', batteryWh: 'battery_wh', weight: 'weight_kg',
  resolutionScore: 'resolution_score', panelScore: 'panel_score', brightnessScore: 'brightness_score', displayScore: 'display_score',
  screenResolution: 'screen_resolution', panelType: 'panel_type', screenBrightness: 'screen_brightness', colorCoverage: 'color_coverage',
  sourceUrl: 'source_url', description: 'description', ports: 'ports', screen: 'screen', verifiedAt: 'verified_at',
});

const OPTIONAL_STRING_LIMITS = Object.freeze({
  priceSourceUrl: 2048,
  benchmarkSource: 2048,
  sourceUrl: 2048,
  ports: 1000,
  screen: 255,
  screenResolution: 100,
  panelType: 150,
  colorCoverage: 100,
});

const DATE_FIELDS = ['priceVerifiedAt', 'benchmarkVerifiedAt', 'verifiedAt'];

function isValidIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function validateLaptop(input) {
  const details = [];
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw validationError([{ field: 'body', message: 'Body harus berupa object JSON.' }]);
  if (input.id !== undefined && input.id !== null) {
    if (typeof input.id !== 'string' || !/^[A-Za-z0-9_-]{1,32}$/.test(input.id)) details.push({ field: 'id', message: 'ID tidak valid (1-32 karakter alfanumerik, - atau _).' });
  }
  const requiredStrings = ['brand', 'model', 'sku', 'processorName', 'description'];
  for (const field of requiredStrings) if (typeof input[field] !== 'string' || !input[field].trim()) details.push({ field, message: 'Wajib berupa teks dan tidak boleh kosong.' });
  for (const [field, max] of Object.entries({ brand: 100, model: 255, sku: 100, processorName: 255, description: 10000 })) {
    if (typeof input[field] === 'string' && input[field].length > max) details.push({ field, message: `Maksimal ${max} karakter.` });
  }
  if (typeof input.isDemo !== 'boolean' || typeof input.researchEligible !== 'boolean') details.push({ field: 'isDemo/researchEligible', message: 'Harus berupa boolean.' });
  if (!Number.isInteger(input.sourceOrder) || input.sourceOrder < 0) details.push({ field: 'sourceOrder', message: 'Harus berupa bilangan bulat non-negatif.' });
  if (typeof input.dataStatus !== 'string' || !input.dataStatus.trim() || input.dataStatus.length > 32) details.push({ field: 'dataStatus', message: 'Status data tidak valid.' });
  for (const { key } of CRITERIA) {
    const value = input[key];
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) details.push({ field: key, message: 'Wajib berupa angka finite dan non-negatif.' });
    else if (input.researchEligible && value <= 0) details.push({ field: key, message: 'Alternatif layak penelitian memerlukan nilai positif.' });
  }
  for (const field of ['price', 'ram', 'ssd', 'batteryMah']) {
    if (!Number.isSafeInteger(input[field]) || input[field] < 1) details.push({ field, message: 'Wajib berupa bilangan bulat positif yang aman.' });
  }
  for (const field of ['resolutionScore', 'panelScore', 'brightnessScore']) {
    const value = input[field];
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 5) details.push({ field, message: 'Wajib berupa angka finite antara 0 dan 5.' });
  }
    for (const field of ['batteryVoltage', 'batteryWh']) {
      const value = input[field];
      if (value !== undefined && value !== null && (typeof value !== 'number' || !Number.isFinite(value) || value < 0)) details.push({ field, message: 'Harus berupa angka finite dan non-negatif.' });
    }
      for (const field of ['processorBenchmark', 'screenBrightness']) {
        const value = input[field];
        if (value !== undefined && value !== null && (!Number.isSafeInteger(value) || value < 0)) details.push({ field, message: 'Harus berupa bilangan bulat non-negatif.' });
      }
      for (const [field, max] of Object.entries(OPTIONAL_STRING_LIMITS)) {
        const value = input[field];
        if (value !== undefined && value !== null) {
          if (typeof value !== 'string') details.push({ field, message: 'Harus berupa teks atau null.' });
          else if (value.length > max) details.push({ field, message: `Maksimal ${max} karakter.` });
        }
      }
      for (const field of DATE_FIELDS) {
        const value = input[field];
        if (value !== undefined && value !== null && !isValidIsoDate(value)) details.push({ field, message: 'Format tanggal harus YYYY-MM-DD yang valid atau null.' });
      }
      if (typeof input.processorScore === 'number' && input.processorScore > 5) details.push({ field: 'processorScore', message: 'Skor rubrik maksimum adalah 5.' });
      if (typeof input.displayScore === 'number' && input.displayScore > 5) details.push({ field: 'displayScore', message: 'Skor rubrik maksimum adalah 5.' });
      if (details.length) throw validationError(details);
    }

    export function validateLaptopId(id) {
      if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{1,32}$/.test(id)) throw validationError([{ field: 'id', message: 'ID tidak valid.' }]);
    }
