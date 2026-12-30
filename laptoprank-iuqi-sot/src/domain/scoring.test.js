/**
 * Unit Tests — Modul SAW 7 Kriteria
 * LaptopRank IUQI
 */
import { describe, it, expect } from 'vitest';
import { calculateSAW, formatCurrencyIDR, formatScore } from './scoring.js';
import { CRITERIA_DEFINITIONS, getDefaultWeights, calculateDisplayScore, calculateProcessorScore } from './criteria.js';
import { validateAlternatives, validateWeights } from './validation.js';

// Alternatif uji minimal dengan 7 kriteria
const ALT_A = { id: 'a1', name: 'Laptop A', brand: 'X', price: 4000000, processorScore: 3, ram: 8,  ssd: 256, batteryMah: 4000, weight: 1.5, displayScore: 2.67 };
const ALT_B = { id: 'a2', name: 'Laptop B', brand: 'Y', price: 6000000, processorScore: 5, ram: 16, ssd: 512, batteryMah: 6000, weight: 1.2, displayScore: 4.0  };
const ALTS  = [ALT_A, ALT_B];
const W     = { price: 25, processorScore: 15, ram: 15, ssd: 10, batteryMah: 15, weight: 5, displayScore: 15 };

describe('SAW Kalkulasi 7 Kriteria', () => {

  it('isValid=true dengan data dan bobot yang benar', () => {
    const r = calculateSAW(ALTS, W, CRITERIA_DEFINITIONS);
    expect(r.isValid).toBe(true);
    expect(r.errors.length).toBe(0);
    expect(r.rankings.length).toBe(2);
  });

  it('normalisasi Benefit: RAM A = 8/16 = 0.5', () => {
    const r = calculateSAW(ALTS, W, CRITERIA_DEFINITIONS);
    const normA = r.normalizedMatrix.find(n => n.id === 'a1');
    expect(normA.values.ram).toBeCloseTo(0.5, 5);
  });

  it('normalisasi Cost: harga A = min(4jt,6jt)/4jt = 1.0', () => {
    const r = calculateSAW(ALTS, W, CRITERIA_DEFINITIONS);
    const normA = r.normalizedMatrix.find(n => n.id === 'a1');
    expect(normA.values.price).toBeCloseTo(1.0, 5);
  });

  it('normalisasi Cost: harga B = 4jt/6jt ≈ 0.6667', () => {
    const r = calculateSAW(ALTS, W, CRITERIA_DEFINITIONS);
    const normB = r.normalizedMatrix.find(n => n.id === 'a2');
    expect(normB.values.price).toBeCloseTo(4000000 / 6000000, 5);
  });

  it('bobot dikonversi ke desimal: price 25% → w=0.25', () => {
    const r = calculateSAW(ALTS, W, CRITERIA_DEFINITIONS);
    expect(r.weightsDecimal.price).toBeCloseTo(0.25, 5);
  });

  it('total bobot tepat 100% — tidak ada normalisasi otomatis', () => {
    const r = calculateSAW(ALTS, W, CRITERIA_DEFINITIONS);
    expect(r.totalWeight).toBeCloseTo(100, 3);
    const sumDecimal = Object.values(r.weightsDecimal).reduce((a, b) => a + b, 0);
    expect(sumDecimal).toBeCloseTo(1.0, 5);
  });

  it('kontribusi tiap kriteria dijumlahkan = unroundedScore', () => {
    const r = calculateSAW(ALTS, W, CRITERIA_DEFINITIONS);
    r.rankings.forEach(item => {
      const sum = Object.values(item.contributions).reduce((a, b) => a + b, 0);
      expect(item.unroundedScore).toBeCloseTo(sum, 8);
    });
  });

  it('rankings diurutkan descending berdasarkan skor presisi penuh', () => {
    const r = calculateSAW(ALTS, W, CRITERIA_DEFINITIONS);
    for (let i = 0; i < r.rankings.length - 1; i++) {
      expect(r.rankings[i].unroundedScore).toBeGreaterThanOrEqual(r.rankings[i+1].unroundedScore);
    }
  });

  it('skor seri mendapat peringkat yang sama', () => {
    const tiedA = { ...ALT_A, id: 't1', name: 'Seri 1' };
    const tiedB = { ...ALT_A, id: 't2', name: 'Seri 2' };
    const worse = { id: 't3', name: 'Lebih Buruk', brand: 'Z', price: 9000000, processorScore: 1, ram: 4, ssd: 128, batteryMah: 2000, weight: 2.5, displayScore: 1.0 };
    const r = calculateSAW([tiedA, tiedB, worse], W, CRITERIA_DEFINITIONS);
    expect(r.rankings[0].rank).toBe(1);
    expect(r.rankings[1].rank).toBe(1);
    expect(r.rankings[2].rank).toBe(3);
    expect(r.rankings[0].id).toBe('t1'); // stable order
    expect(r.rankings[1].id).toBe('t2');
  });

  it('isValid=false jika total bobot bukan 100%', () => {
    const badWeights = { ...W, price: 10 }; // total = 85%
    const r = calculateSAW(ALTS, badWeights, CRITERIA_DEFINITIONS);
    expect(r.isValid).toBe(false);
    expect(r.errors.some(e => e.includes('100%'))).toBe(true);
  });

  it('isValid=false jika ada alternatif dengan harga ≤ 0', () => {
    const bad = { ...ALT_A, price: 0 };
    const r = calculateSAW([bad], W, CRITERIA_DEFINITIONS);
    expect(r.isValid).toBe(false);
  });

  it('isValid=false jika ada field kriteria yang kosong', () => {
    const bad = { id: 'x1', name: 'Bad', brand: 'Z', price: 5000000, processorScore: 3, ram: 8, ssd: 256 };
    // batteryMah, weight, displayScore tidak ada
    const r = calculateSAW([bad], W, CRITERIA_DEFINITIONS);
    expect(r.isValid).toBe(false);
  });

  it('menolak kapasitas RAM nol dan ID alternatif duplikat', () => {
    const zeroRam = { ...ALT_A, ram: 0 };
    expect(calculateSAW([zeroRam], W, CRITERIA_DEFINITIONS).isValid).toBe(false);
    const duplicate = { ...ALT_B, id: ALT_A.id };
    expect(calculateSAW([ALT_A, duplicate], W, CRITERIA_DEFINITIONS).isValid).toBe(false);
  });

  it('tidak menghasilkan NaN atau Infinity dalam seluruh hasil', () => {
    const r = calculateSAW(ALTS, W, CRITERIA_DEFINITIONS);
    expect(r.rankings.every(item => Number.isFinite(item.unroundedScore))).toBe(true);
    r.normalizedMatrix.forEach(row => {
      Object.values(row.values).forEach(v => expect(Number.isFinite(v)).toBe(true));
    });
  });
});

describe('Rubrik Kriteria', () => {
  it('calculateProcessorScore: benchmark < 5000 → skor 1', () => {
    expect(calculateProcessorScore(4999)).toBe(1);
  });
  it('calculateProcessorScore: 5000–6999 → skor 2', () => {
    expect(calculateProcessorScore(6000)).toBe(2);
  });
  it('calculateProcessorScore: 7000–9999 → skor 3', () => {
    expect(calculateProcessorScore(8000)).toBe(3);
  });
  it('calculateProcessorScore: 10000–14999 → skor 4', () => {
    expect(calculateProcessorScore(13185)).toBe(4);
  });
  it('calculateProcessorScore: ≥ 15000 → skor 5', () => {
    expect(calculateProcessorScore(16000)).toBe(5);
  });
  it('calculateProcessorScore: null/invalid → null', () => {
    expect(calculateProcessorScore(null)).toBeNull();
    expect(calculateProcessorScore(-1)).toBeNull();
  });

  it('calculateDisplayScore: rata-rata 3 subkriteria', () => {
    expect(calculateDisplayScore(3, 3, 2)).toBeCloseTo((3+3+2)/3, 5);
    expect(calculateDisplayScore(5, 4, 3)).toBeCloseTo((5+4+3)/3, 5);
  });
  it('calculateDisplayScore: null jika ada subkriteria kosong', () => {
    expect(calculateDisplayScore(3, null, 2)).toBeNull();
    expect(calculateDisplayScore(null, null, null)).toBeNull();
  });
});

describe('Validasi Bobot', () => {
  it('error jika bobot negatif', () => {
    const v = validateWeights({ ...W, price: -5 }, CRITERIA_DEFINITIONS);
    expect(v.isValid).toBe(false);
  });
  it('error jika total bukan 100%', () => {
    const v = validateWeights({ ...W, price: 10 }, CRITERIA_DEFINITIONS); // total 85
    expect(v.isValid).toBe(false);
    expect(v.errors.some(e => e.includes('100%'))).toBe(true);
  });
  it('valid jika total tepat 100%', () => {
    const v = validateWeights(W, CRITERIA_DEFINITIONS);
    expect(v.isValid).toBe(true);
    expect(v.isPerfect).toBe(true);
  });
});

describe('Format Utilitas', () => {
  it('formatCurrencyIDR memformat tanpa desimal', () => {
    expect(formatCurrencyIDR(5500000)).toContain('5.500.000');
  });
  it('formatCurrencyIDR tidak menampilkan hasil non-finite sebagai angka', () => {
    expect(formatCurrencyIDR(NaN)).toBe('—');
    expect(formatCurrencyIDR(Infinity)).toBe('—');
    expect(formatScore(Infinity)).toBe('—');
  });
});
