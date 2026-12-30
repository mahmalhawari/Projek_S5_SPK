/**
 * Pemetaan & normalisasi payload JSON backend <-> state UI LaptopRank IUQI.
 * Menjaga agar komponen tidak error saat field backend memakai camelCase/snake_case,
 * bernilai null/kosong, atau memiliki nama properti yang berbeda (mis. displayScore).
 */

import {
  CRITERIA_DEFINITIONS,
  getDefaultWeights,
  isEligibleForResearch,
  calculateDisplayScore,
  calculateProcessorScore
} from '../domain/criteria.js';
import { validateLaptopData, validateWeights } from '../domain/validation.js';

function toNumberOrNull(val) {
  if (val === undefined || val === null || val === '') return null;
  const num = Number(val);
  return Number.isFinite(num) ? num : null;
}

function toBoolean(val, fallback = false) {
  if (val === undefined || val === null) return fallback;
  if (typeof val === 'boolean') return val;
  if (typeof val === 'number') return val !== 0;
  if (typeof val === 'string') {
    const normalized = val.trim().toLowerCase();
    if (normalized === 'true' || normalized === '1') return true;
    if (normalized === 'false' || normalized === '0' || normalized === '') return false;
  }
  return Boolean(val);
}

function toDateInputValue(val) {
  if (!val) return '';
  const str = String(val).trim();
  const match = str.match(/^(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : str;
}

/**
 * Normalisasi satu objek laptop dari respons API backend.
 */
export function normalizeLaptop(raw) {
  if (!raw || typeof raw !== 'object') return null;

  const brand = String(raw.brand ?? '').trim();
  const model = String(raw.model ?? raw.name ?? '').trim();
  const name = String(raw.name ?? raw.model ?? ([brand, model].filter(Boolean).join(' ') || 'Alternatif Laptop')).trim();

  const processorBenchmark = toNumberOrNull(raw.processorBenchmark ?? raw.processor_benchmark);
  const rawProcessorScore = toNumberOrNull(raw.processorScore ?? raw.processor_score);
  const processorScore =
    rawProcessorScore ?? (processorBenchmark ? calculateProcessorScore(processorBenchmark) : null);

  const screenResolution = raw.screenResolution ?? raw.screen_resolution ?? '';
  const panelType = raw.panelType ?? raw.panel_type ?? '';
  const screenBrightness = toNumberOrNull(raw.screenBrightness ?? raw.screen_brightness);
  const colorCoverage = raw.colorCoverage ?? raw.color_coverage ?? '';
  const resolutionScore = toNumberOrNull(raw.resolutionScore ?? raw.resolution_score);
  const panelScore = toNumberOrNull(raw.panelScore ?? raw.panel_score);
  const brightnessScore = toNumberOrNull(raw.brightnessScore ?? raw.brightness_score);
  const displayScore = calculateDisplayScore(resolutionScore, panelScore, brightnessScore)
    ?? toNumberOrNull(raw.displayScore ?? raw.display_score);
  const processorName = raw.processorName ?? raw.processor_name ?? '';
  const screenText =
    raw.screen ??
    raw.specs?.screen ??
    ([screenResolution, panelType, screenBrightness ? `${screenBrightness} nit` : '']
      .filter(Boolean)
      .join(' · ') || '');

  const normalized = {
    id: String(raw.id ?? ''),
    brand,
    model: model || name,
    name,
    sku: raw.sku ?? '',
    isDemo: toBoolean(raw.isDemo ?? raw.is_demo, false),
    sourceOrder: toNumberOrNull(raw.sourceOrder ?? raw.source_order),

    price: toNumberOrNull(raw.price),
    priceSourceUrl: raw.priceSourceUrl ?? raw.price_source_url ?? '',
    priceVerifiedAt: toDateInputValue(raw.priceVerifiedAt ?? raw.price_verified_at),

    processorName,
    processorBenchmark,
    processorScore,
    benchmarkSource: raw.benchmarkSource ?? raw.benchmark_source ?? '',
    benchmarkVerifiedAt: toDateInputValue(raw.benchmarkVerifiedAt ?? raw.benchmark_verified_at),

    ram: toNumberOrNull(raw.ram ?? raw.ramGb ?? raw.ram_gb),
    ssd: toNumberOrNull(raw.ssd ?? raw.ssdGb ?? raw.ssd_gb),

    batteryMah: toNumberOrNull(raw.batteryMah ?? raw.battery_mah),
    batteryVoltage: toNumberOrNull(raw.batteryVoltage ?? raw.battery_voltage),
    batteryWh: toNumberOrNull(raw.batteryWh ?? raw.battery_wh),

    weight: toNumberOrNull(raw.weight ?? raw.weightKg ?? raw.weight_kg),

    resolutionScore,
    panelScore,
    brightnessScore,
    displayScore,

    screenResolution,
    panelType,
    screenBrightness,
    colorCoverage,

    sourceUrl: raw.sourceUrl ?? raw.source_url ?? '',
    description: raw.description ?? '',
    imageUrl: raw.imageUrl ?? raw.image_url ?? null,
    ports: raw.ports ?? raw.specs?.ports ?? '',
    screen: screenText,
    verifiedAt: toDateInputValue(raw.verifiedAt ?? raw.verified_at),
    createdAt: raw.createdAt ?? raw.created_at ?? null,
    updatedAt: raw.updatedAt ?? raw.updated_at ?? null,

    specs: {
      cpuDetail: raw.specs?.cpuDetail ?? processorName,
      screen: screenText,
      ports: raw.ports ?? raw.specs?.ports ?? '',
      weight: raw.specs?.weight ?? (raw.weight != null ? `${raw.weight} kg` : '')
    }
  };

  const dataValidation = validateLaptopData(normalized);
  const explicitEligible = raw.researchEligible ?? raw.research_eligible;
  normalized.researchEligible =
    explicitEligible !== undefined
      ? toBoolean(explicitEligible, false)
      : isEligibleForResearch(normalized);
  normalized.dataStatus =
    raw.dataStatus ?? raw.data_status ?? (dataValidation.isComplete ? 'complete' : 'incomplete');

  return normalized;
}

/**
 * Normalisasi daftar laptop dari backend.
 */
export function normalizeLaptopList(items) {
  if (!Array.isArray(items)) return [];
  return items.map(normalizeLaptop).filter(Boolean);
}

/**
 * Gabungkan definisi kriteria dari GET /criteria dengan metadata rubrik lokal.
 */
export function mergeCriteriaWithDefinitions(apiCriteria, fallbackDefinitions = CRITERIA_DEFINITIONS) {
  if (!Array.isArray(apiCriteria) || apiCriteria.length === 0) {
    return fallbackDefinitions;
  }

  const byId = new Map();
  apiCriteria.forEach(item => {
    if (item && (item.id || item.code)) {
      byId.set(item.id, item);
    }
  });

  const merged = fallbackDefinitions.map(def => {
    const remote = byId.get(def.id);
    if (!remote) return def;

    const remoteType = remote.type ?? remote.direction;
    const remoteDefaultWeight = toNumberOrNull(remote.defaultWeight ?? remote.default_weight);

    return {
      ...def,
      code: remote.code ?? def.code,
      name: remote.name ?? def.name,
      type: remoteType === 'cost' || remoteType === 'benefit' ? remoteType : def.type,
      unit: remote.unit ?? def.unit,
      defaultWeight: remoteDefaultWeight ?? def.defaultWeight,
      description: remote.description ?? def.description
    };
  });

  return merged;
}

/**
 * Ekstrak bobot aktif { price, processorScore, ... } dari respons GET /weights atau PUT /admin/weights.
 */
export function normalizeWeightsPayload(rawPayload, criteriaDefs = CRITERIA_DEFINITIONS) {
  const defaults = getDefaultWeights();
  const sourceObj =
    rawPayload?.weights && typeof rawPayload.weights === 'object'
      ? rawPayload.weights
      : rawPayload && typeof rawPayload === 'object'
        ? rawPayload
        : {};

  const weights = {};
  criteriaDefs.forEach(c => {
    const val = toNumberOrNull(sourceObj[c.id]);
    weights[c.id] = val !== null ? val : defaults[c.id];
  });

  const validation = validateWeights(weights, criteriaDefs, 100);
  return {
    weights,
    totalWeight: toNumberOrNull(rawPayload?.totalWeight ?? rawPayload?.total_weight) ?? validation.totalWeight,
    isValid: validation.isValid
  };
}

/**
 * Bangun struktur sawResult yang seragam untuk Dashboard, MatrixView, Ranking, Detail, dan Report.
 * Menghindari bentrok nama field `displayScore` (di /laptops artinya skor layar C7,
 * sedangkan di /rankings menurut API_SPECH.md artinya skor akhir SAW terformat).
 */
export function normalizeSawResult({
  rankingData = null,
  calcData = null,
  laptops = [],
  weights = getDefaultWeights(),
  criteriaDefs = CRITERIA_DEFINITIONS
}) {
  const laptopMap = new Map((laptops || []).map(l => [String(l.id), l]));
  const rawRankings = calcData?.rankings ?? rankingData?.rankings ?? [];
  const rawWeightsUsed =
    calcData?.weightsUsed ?? rankingData?.weightsUsed ?? weights ?? getDefaultWeights();

  const weightsValidation = validateWeights(rawWeightsUsed, criteriaDefs, 100);
  const weightsDecimal = {};
  criteriaDefs.forEach(c => {
    const decFromApi = toNumberOrNull(calcData?.weightsDecimal?.[c.id]);
    weightsDecimal[c.id] = decFromApi !== null ? decFromApi : (Number(rawWeightsUsed[c.id] ?? 0) / 100);
  });

  if (!Array.isArray(rawRankings) || rawRankings.length === 0) {
    return {
      isValid: false,
      errors: weightsValidation.isValid
        ? ['Belum ada alternatif laptop yang memenuhi syarat untuk perhitungan SAW dari backend.']
        : weightsValidation.errors,
      warnings: [],
      rankings: [],
      topRanked: null,
      decisionMatrix: [],
      normalizedMatrix: [],
      weightedMatrix: [],
      extremes: {},
      weightsUsed: rawWeightsUsed,
      weightsDecimal,
      totalWeight: weightsValidation.totalWeight,
      calculatedAt: calcData?.calculatedAt ?? rankingData?.calculatedAt ?? new Date().toISOString(),
      alternativeCount: 0,
      source: 'backend'
    };
  }

  const rankings = rawRankings.map((item, idx) => {
    const id = String(item.id ?? '');
    const laptop = laptopMap.get(id) ?? null;

    const rawValues = {};
    const normalizedValues = {};
    const contributions = {};

    criteriaDefs.forEach(c => {
      const rawVal =
        toNumberOrNull(item.rawValues?.[c.id]) ??
        (laptop ? toNumberOrNull(laptop[c.id]) : null) ??
        0;
      const normVal = toNumberOrNull(item.normalizedValues?.[c.id]) ?? 0;
      const contribVal = toNumberOrNull(item.contributions?.[c.id]) ?? (weightsDecimal[c.id] * normVal);

      rawValues[c.id] = rawVal;
      normalizedValues[c.id] = normVal;
      contributions[c.id] = contribVal;
    });

    const contribSum = Object.values(contributions).reduce((acc, v) => acc + v, 0);
    const unroundedScore =
      toNumberOrNull(item.unroundedScore ?? item.score) ??
      (Number.isFinite(contribSum) ? contribSum : 0);

    const displayScoreFormatted = Number(
      (toNumberOrNull(item.displayScoreFormatted) ?? unroundedScore).toFixed(4)
    );
    const scorePercentage =
      toNumberOrNull(item.scorePercentage) ?? Number((unroundedScore * 100).toFixed(2));

    const laptopDisplayScore =
      (laptop ? toNumberOrNull(laptop.displayScore) : null) ??
      toNumberOrNull(item.rawValues?.displayScore) ??
      0;

    return {
      rank: toNumberOrNull(item.rank) ?? idx + 1,
      id,
      name: item.name ?? laptop?.name ?? laptop?.model ?? `Alternatif ${idx + 1}`,
      model: laptop?.model ?? item.model ?? item.name ?? '',
      imageUrl: laptop?.imageUrl ?? item.imageUrl ?? item.image_url ?? null,
      brand: laptop?.brand ?? item.brand ?? '',
      price: laptop?.price ?? rawValues.price ?? 0,
      processorScore: laptop?.processorScore ?? rawValues.processorScore ?? 0,
      processorName: laptop?.processorName ?? item.processorName ?? '',
      processorBenchmark: laptop?.processorBenchmark ?? item.processorBenchmark ?? null,
      ram: laptop?.ram ?? rawValues.ram ?? 0,
      ssd: laptop?.ssd ?? rawValues.ssd ?? 0,
      batteryMah: laptop?.batteryMah ?? rawValues.batteryMah ?? 0,
      weight: laptop?.weight ?? rawValues.weight ?? 0,
      // Kriteria C7 (1-5), jangan tertukar dengan displayScore SAW dari /rankings
      displayScore: laptopDisplayScore,
      resolutionScore: laptop?.resolutionScore ?? item.resolutionScore ?? null,
      panelScore: laptop?.panelScore ?? item.panelScore ?? null,
      brightnessScore: laptop?.brightnessScore ?? item.brightnessScore ?? null,
      specs: laptop?.specs ?? item.specs ?? {},
      description: laptop?.description ?? item.description ?? '',
      isDemo: laptop?.isDemo ?? toBoolean(item.isDemo, false),
      unroundedScore,
      displayScoreFormatted,
      sawDisplayScore: toNumberOrNull(item.displayScore) ?? displayScoreFormatted,
      scorePercentage,
      rawValues,
      normalizedValues,
      contributions
    };
  });

  // Matriks keputusan, normalisasi, dan terbobot dari /admin/calculations/current atau diturunkan dari rankings
  const decisionMatrix = Array.isArray(calcData?.decisionMatrix) && calcData.decisionMatrix.length > 0
    ? calcData.decisionMatrix
    : rankings.map(r => ({ id: r.id, name: r.name, brand: r.brand, values: r.rawValues }));

  const normalizedMatrix = Array.isArray(calcData?.normalizedMatrix) && calcData.normalizedMatrix.length > 0
    ? calcData.normalizedMatrix
    : rankings.map(r => ({ id: r.id, name: r.name, brand: r.brand, values: r.normalizedValues }));

  const weightedMatrix = Array.isArray(calcData?.weightedMatrix) && calcData.weightedMatrix.length > 0
    ? calcData.weightedMatrix
    : rankings.map(r => ({
        id: r.id,
        name: r.name,
        brand: r.brand,
        values: r.contributions,
        totalScore: r.unroundedScore
      }));

  const extremes = {};
  if (calcData?.extremes && typeof calcData.extremes === 'object') {
    Object.assign(extremes, calcData.extremes);
  } else {
    criteriaDefs.forEach(c => {
      const vals = decisionMatrix
        .map(row => toNumberOrNull(row.values?.[c.id]))
        .filter(v => v !== null);
      if (vals.length === 0) return;
      if (c.type === 'cost') {
        extremes[c.id] = { type: 'cost', targetValue: Math.min(...vals), label: 'Min' };
      } else {
        extremes[c.id] = { type: 'benefit', targetValue: Math.max(...vals), label: 'Max' };
      }
    });
  }

  return {
    isValid: true,
    warnings: [],
    errors: [],
    rankings,
    topRanked: rankings[0] ?? null,
    decisionMatrix,
    normalizedMatrix,
    weightedMatrix,
    extremes,
    weightsUsed: rawWeightsUsed,
    weightsDecimal,
    totalWeight: toNumberOrNull(calcData?.totalWeight ?? rankingData?.totalWeight) ?? weightsValidation.totalWeight,
    calculatedAt: calcData?.calculatedAt ?? rankingData?.calculatedAt ?? new Date().toISOString(),
    alternativeCount: toNumberOrNull(calcData?.alternativeCount ?? rankingData?.alternativeCount) ?? rankings.length,
    source: 'backend'
  };
}
