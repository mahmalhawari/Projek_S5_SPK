/**
 * Mesin Kalkulasi SAW — LaptopRank IUQI
 * 
 * Implementasi Simple Additive Weighting 7 Kriteria:
 *   Benefit: r_ij = x_ij / max(x_j)
 *   Cost:    r_ij = min(x_j) / x_ij
 *   Nilai preferensi: V_i = Σ(w_j × r_ij)
 * 
 * ATURAN KRITIS:
 * - Bobot w_j = persentase / 100 (dibagi 100, TIDAK dinormalisasi ulang)
 * - Total bobot HARUS tepat 100% — kalkulasi ditolak jika tidak
 * - Alternatif dengan data tidak lengkap tidak ikut perhitungan
 * - Pembulatan hanya untuk tampilan, TIDAK di setiap langkah
 */

import { validateAlternatives, validateWeights } from './validation.js';
import { CRITERIA_DEFINITIONS } from './criteria.js';

/**
 * Jalankan kalkulasi SAW
 * @param {Array}  alternatives  - Array laptop yang sudah lolos validasi data
 * @param {Object} userWeights   - Bobot dalam persen {price: 25, processorScore: 15, ...}
 * @param {Array}  criteriaDefs  - Definisi kriteria (default: CRITERIA_DEFINITIONS)
 * @returns {Object} Hasil kalkulasi lengkap
 */
export function calculateSAW(alternatives, userWeights, criteriaDefs = CRITERIA_DEFINITIONS) {
  // 1. Validasi alternatif
  const altValidation = validateAlternatives(alternatives, criteriaDefs);
  if (!altValidation.isValid) {
    return {
      isValid: false,
      errors: altValidation.errors,
      rankings: [],
      decisionMatrix: [],
      normalizedMatrix: [],
      weightedMatrix: [],
      extremes: {},
      weightsUsed: {}
    };
  }

  // 2. Validasi bobot — HARUS tepat 100%
  const weightValidation = validateWeights(userWeights, criteriaDefs, 100);
  if (!weightValidation.isValid) {
    return {
      isValid: false,
      errors: weightValidation.errors,
      warnings: weightValidation.warnings,
      rankings: [],
      decisionMatrix: [],
      normalizedMatrix: [],
      weightedMatrix: [],
      extremes: {},
      weightsUsed: {}
    };
  }

  // 3. Konversi bobot persen ke desimal (dibagi 100) — TIDAK dinormalisasi ulang
  const weightsDecimal = {};
  criteriaDefs.forEach(c => {
    weightsDecimal[c.id] = Number(userWeights[c.id]) / 100;
  });

  // 4. Cari nilai ekstrem per kriteria
  const extremes = {};
  criteriaDefs.forEach(c => {
    const values = alternatives.map(alt => Number(alt[c.id]));
    if (c.type === 'cost') {
      extremes[c.id] = { type: 'cost',    targetValue: Math.min(...values), label: 'Min' };
    } else {
      extremes[c.id] = { type: 'benefit', targetValue: Math.max(...values), label: 'Max' };
    }
  });

  // 5. Hitung matriks keputusan, normalisasi, dan terbobot
  const decisionMatrix = [];
  const normalizedMatrix = [];
  const weightedMatrix = [];

  alternatives.forEach(alt => {
    const rawRow    = { id: alt.id, name: alt.name, brand: alt.brand, values: {} };
    const normRow   = { id: alt.id, name: alt.name, brand: alt.brand, values: {} };
    const weightRow = { id: alt.id, name: alt.name, brand: alt.brand, values: {}, totalScore: 0 };

    let totalScore = 0;

    criteriaDefs.forEach(c => {
      const x = Number(alt[c.id]);
      rawRow.values[c.id] = x;

      let r = 0;
      if (c.type === 'cost') {
        const minVal = extremes[c.id].targetValue;
        // r_ij = min(x_j) / x_ij
        if (x > 0 && Number.isFinite(minVal) && minVal > 0) {
          r = minVal / x;
        }
      } else {
        const maxVal = extremes[c.id].targetValue;
        // r_ij = x_ij / max(x_j)
        if (maxVal > 0 && Number.isFinite(maxVal)) {
          r = x / maxVal;
        }
      }

      // Guard: pastikan hasil normalisasi selalu finit [0, 1]
      r = Number.isFinite(r) ? Math.min(Math.max(r, 0), 1) : 0;
      normRow.values[c.id] = r;

      // Kontribusi: w_j × r_ij
      const contribution = weightsDecimal[c.id] * r;
      weightRow.values[c.id] = contribution;
      totalScore += contribution;
    });

    weightRow.totalScore = totalScore;

    decisionMatrix.push(rawRow);
    normalizedMatrix.push(normRow);
    weightedMatrix.push(weightRow);
  });

  // 6. Sort descending berdasarkan skor presisi penuh (unrounded)
  const candidatesWithMeta = alternatives.map((alt, initialIndex) => {
    const weightRow = weightedMatrix.find(w => w.id === alt.id);
    const normRow   = normalizedMatrix.find(n => n.id === alt.id);
    const rawRow    = decisionMatrix.find(d => d.id === alt.id);
    return {
      alternative:      alt,
      initialIndex,
      score:            weightRow?.totalScore ?? 0,
      rawValues:        rawRow?.values ?? {},
      normalizedValues: normRow?.values ?? {},
      contributions:    weightRow?.values ?? {}
    };
  });

  candidatesWithMeta.sort((a, b) => {
    if (a.score !== b.score) return b.score - a.score;
    // Tie: pertahankan urutan sumber data asli (deterministik)
    return a.initialIndex - b.initialIndex;
  });

  // 7. Berikan peringkat (skor sama → peringkat sama)
  let currentRank = 1;
  const rankings = candidatesWithMeta.map((item, index) => {
    if (index > 0) {
      const prev = candidatesWithMeta[index - 1];
      if (prev.score !== item.score) {
        currentRank = index + 1;
      }
    }

    const alt = item.alternative;
    return {
      rank:             currentRank,
      id:               alt.id,
      name:             alt.name,
      imageUrl:         alt.imageUrl ?? null,
      brand:            alt.brand,
      price:            alt.price,
      processorScore:   alt.processorScore,
      processorName:    alt.processorName ?? '',
      processorBenchmark: alt.processorBenchmark ?? null,
      ram:              alt.ram,
      ssd:              alt.ssd,
      batteryMah:       alt.batteryMah,
      weight:           alt.weight,
      displayScore:     alt.displayScore,
      resolutionScore:  alt.resolutionScore ?? null,
      panelScore:       alt.panelScore ?? null,
      brightnessScore:  alt.brightnessScore ?? null,
      specs:            alt.specs ?? {},
      description:      alt.description ?? '',
      isDemo:           alt.isDemo ?? false,
      unroundedScore:   item.score,
      // Pembulatan HANYA untuk tampilan
      displayScoreFormatted: Number(item.score.toFixed(4)),
      scorePercentage:       Number((item.score * 100).toFixed(2)),
      rawValues:        item.rawValues,
      normalizedValues: item.normalizedValues,
      contributions:    item.contributions
    };
  });

  return {
    isValid: true,
    warnings:         weightValidation.warnings ?? [],
    errors:           [],
    rankings,
    topRanked:        rankings.length > 0 ? rankings[0] : null,
    decisionMatrix,
    normalizedMatrix,
    weightedMatrix,
    extremes,
    weightsUsed:      userWeights,
    weightsDecimal,
    totalWeight:      weightValidation.totalWeight,
    calculatedAt:     new Date().toISOString(),
    alternativeCount: alternatives.length
  };
}

/**
 * Format angka ke mata uang Rupiah
 */
export function formatCurrencyIDR(val) {
  if (typeof val !== 'number' || !Number.isFinite(val)) return '—';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency', currency: 'IDR', maximumFractionDigits: 0
  }).format(val);
}

/**
 * Format skor SAW untuk tampilan (4 desimal)
 */
export function formatScore(val) {
  if (typeof val !== 'number' || !Number.isFinite(val)) return '—';
  return val.toFixed(4);
}
