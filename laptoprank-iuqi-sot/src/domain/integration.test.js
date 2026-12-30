/** Integration checks for the local illustrative data and shared SAW result. */
import { describe, it, expect } from 'vitest';
import { getAllLaptops } from '../data/mockData.js';
import { CRITERIA_DEFINITIONS, getDefaultWeights } from './criteria.js';
import { calculateSAW } from './scoring.js';
import { validateAlternatives } from './validation.js';

describe('Integrasi dataset dummy dan SAW', () => {
  const alternatives = getAllLaptops();

  it('memiliki alternatif dengan ID stabil dan unik', () => {
    const ids = alternatives.map(item => item.id);
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('semua alternatif memenuhi tujuh kriteria aktif', () => {
    expect(validateAlternatives(alternatives, CRITERIA_DEFINITIONS).isValid).toBe(true);
    expect(alternatives.every(item => item.isDemo)).toBe(true);
  });

  it('menghitung semua alternatif lokal dengan bobot default', () => {
    const result = calculateSAW(alternatives, getDefaultWeights(), CRITERIA_DEFINITIONS);
    expect(result.isValid).toBe(true);
    expect(result.rankings).toHaveLength(alternatives.length);
    expect(result.topRanked.id).toBe(result.rankings[0].id);
  });

  it('mengurutkan berdasarkan skor penuh dan menjaga jumlah kontribusi', () => {
    const result = calculateSAW(alternatives, getDefaultWeights(), CRITERIA_DEFINITIONS);
    for (let index = 0; index < result.rankings.length - 1; index += 1) {
      expect(result.rankings[index].unroundedScore)
        .toBeGreaterThanOrEqual(result.rankings[index + 1].unroundedScore);
    }
    result.rankings.forEach(item => {
      const contributionTotal = Object.values(item.contributions).reduce((sum, value) => sum + value, 0);
      expect(item.unroundedScore).toBeCloseTo(contributionTotal, 8);
    });
  });

  it('menolak kalkulasi jika total bobot bukan 100%', () => {
    const weights = { ...getDefaultWeights(), displayScore: 10 };
    const result = calculateSAW(alternatives, weights, CRITERIA_DEFINITIONS);
    expect(result.isValid).toBe(false);
    expect(result.errors.some(error => error.includes('100%'))).toBe(true);
  });
});
