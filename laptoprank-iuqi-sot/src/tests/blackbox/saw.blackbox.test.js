/**
 * Blackbox Test — Kalkulasi SAW LaptopRank IUQI
 *
 * Strategi: hanya menguji kontrak input→output yang terlihat dari luar.
 * Tidak ada asumsi tentang detail implementasi internal.
 *
 * Kelompok:
 *   1. Normalisasi SAW (benefit & cost)
 *   2. Nilai preferensi dan urutan ranking
 *   3. Konversi dan total bobot
 *   4. Tie-breaking (skor seri)
 *   5. Penolakan input tidak valid
 *   6. Rubrik calculateProcessorScore
 *   7. Rubrik calculateDisplayScore
 *   8. validateLaptopData
 *   9. 10 alternatif sekaligus
 */

import { describe, it, expect } from 'vitest';
import { calculateSAW } from '../../domain/scoring.js';
import {
  CRITERIA_DEFINITIONS,
  getDefaultWeights,
  calculateProcessorScore,
  calculateDisplayScore,
} from '../../domain/criteria.js';
import {
  validateAlternatives,
  validateWeights,
  validateLaptopData,
} from '../../domain/validation.js';

// ---------------------------------------------------------------------------
// Data bersama untuk Kelompok 1–3
// ---------------------------------------------------------------------------

/** Alternatif A — harga lebih murah, spesifikasi lebih rendah */
const ALT_A = {
  id: 'bb-a1',
  name: 'Laptop Blackbox A',
  brand: 'BrandX',
  price: 4000000,
  processorScore: 3,
  ram: 8,
  ssd: 256,
  batteryMah: 4000,
  weight: 1.5,
  displayScore: 2.67,
};

/** Alternatif B — harga lebih mahal, spesifikasi lebih tinggi */
const ALT_B = {
  id: 'bb-a2',
  name: 'Laptop Blackbox B',
  brand: 'BrandY',
  price: 6000000,
  processorScore: 5,
  ram: 16,
  ssd: 512,
  batteryMah: 6000,
  weight: 1.2,
  displayScore: 4.0,
};

const ALTS_AB = [ALT_A, ALT_B];

/** Bobot default: total tepat 100% */
const W = getDefaultWeights();
// Pastikan pemanggil mendapat { price:25, processorScore:15, ram:15, ssd:10, batteryMah:15, weight:5, displayScore:15 }

// ---------------------------------------------------------------------------
// Kelompok 1 — Normalisasi SAW
// ---------------------------------------------------------------------------

describe('Kelompok 1 — Normalisasi SAW', () => {
  it('Benefit (RAM): normA = 8/16 = 0.5', () => {
    const hasil = calculateSAW(ALTS_AB, W, CRITERIA_DEFINITIONS);
    const normA = hasil.normalizedMatrix.find(n => n.id === 'bb-a1');
    expect(normA.values.ram).toBeCloseTo(0.5, 5);
  });

  it('Benefit (processorScore): normB = 5/5 = 1.0', () => {
    const hasil = calculateSAW(ALTS_AB, W, CRITERIA_DEFINITIONS);
    const normB = hasil.normalizedMatrix.find(n => n.id === 'bb-a2');
    expect(normB.values.processorScore).toBeCloseTo(1.0, 5);
  });

  it('Cost (price): normA = min/minPrice = 4000000/4000000 = 1.0 (harga terkecil dapat nilai terbaik)', () => {
    const hasil = calculateSAW(ALTS_AB, W, CRITERIA_DEFINITIONS);
    const normA = hasil.normalizedMatrix.find(n => n.id === 'bb-a1');
    expect(normA.values.price).toBeCloseTo(1.0, 5);
  });

  it('Cost (price): normB = 4000000/6000000 ≈ 0.6667', () => {
    const hasil = calculateSAW(ALTS_AB, W, CRITERIA_DEFINITIONS);
    const normB = hasil.normalizedMatrix.find(n => n.id === 'bb-a2');
    expect(normB.values.price).toBeCloseTo(4000000 / 6000000, 5);
  });

  it('Cost (weight): normB = 1.2/1.2 = 1.0 (paling ringan mendapat nilai terbaik)', () => {
    const hasil = calculateSAW(ALTS_AB, W, CRITERIA_DEFINITIONS);
    const normB = hasil.normalizedMatrix.find(n => n.id === 'bb-a2');
    expect(normB.values.weight).toBeCloseTo(1.0, 5);
  });

  it('Cost (weight): normA = 1.2/1.5 = 0.8', () => {
    const hasil = calculateSAW(ALTS_AB, W, CRITERIA_DEFINITIONS);
    const normA = hasil.normalizedMatrix.find(n => n.id === 'bb-a1');
    expect(normA.values.weight).toBeCloseTo(1.2 / 1.5, 5);
  });
});

// ---------------------------------------------------------------------------
// Kelompok 2 — Nilai preferensi dan urutan ranking
// ---------------------------------------------------------------------------

describe('Kelompok 2 — Nilai preferensi dan urutan ranking', () => {
  it('isValid === true dengan data dan bobot yang benar', () => {
    const hasil = calculateSAW(ALTS_AB, W, CRITERIA_DEFINITIONS);
    expect(hasil.isValid).toBe(true);
  });

  it('rankings.length === 2', () => {
    const hasil = calculateSAW(ALTS_AB, W, CRITERIA_DEFINITIONS);
    expect(hasil.rankings.length).toBe(2);
  });

  it('Rankings diurutkan descending (rankings[0].unroundedScore >= rankings[1].unroundedScore)', () => {
    const hasil = calculateSAW(ALTS_AB, W, CRITERIA_DEFINITIONS);
    expect(hasil.rankings[0].unroundedScore).toBeGreaterThanOrEqual(
      hasil.rankings[1].unroundedScore
    );
  });

  it('topRanked.id === rankings[0].id', () => {
    const hasil = calculateSAW(ALTS_AB, W, CRITERIA_DEFINITIONS);
    expect(hasil.topRanked.id).toBe(hasil.rankings[0].id);
  });

  it('Tidak ada NaN atau Infinity di seluruh unroundedScore', () => {
    const hasil = calculateSAW(ALTS_AB, W, CRITERIA_DEFINITIONS);
    hasil.rankings.forEach(item => {
      expect(Number.isFinite(item.unroundedScore)).toBe(true);
    });
  });

  it('Tidak ada NaN atau Infinity di normalizedMatrix values', () => {
    const hasil = calculateSAW(ALTS_AB, W, CRITERIA_DEFINITIONS);
    hasil.normalizedMatrix.forEach(baris => {
      Object.values(baris.values).forEach(v => {
        expect(Number.isFinite(v)).toBe(true);
      });
    });
  });

  it('Sum kontribusi tiap alternatif === unroundedScore (toBeCloseTo 8 desimal)', () => {
    const hasil = calculateSAW(ALTS_AB, W, CRITERIA_DEFINITIONS);
    hasil.rankings.forEach(item => {
      const jumlahKontribusi = Object.values(item.contributions).reduce(
        (akum, v) => akum + v,
        0
      );
      expect(item.unroundedScore).toBeCloseTo(jumlahKontribusi, 8);
    });
  });
});

// ---------------------------------------------------------------------------
// Kelompok 3 — Bobot
// ---------------------------------------------------------------------------

describe('Kelompok 3 — Bobot', () => {
  it('weightsDecimal.price === 0.25 (25/100)', () => {
    const hasil = calculateSAW(ALTS_AB, W, CRITERIA_DEFINITIONS);
    expect(hasil.weightsDecimal.price).toBeCloseTo(0.25, 5);
  });

  it('weightsDecimal.ram === 0.15 (15/100)', () => {
    const hasil = calculateSAW(ALTS_AB, W, CRITERIA_DEFINITIONS);
    expect(hasil.weightsDecimal.ram).toBeCloseTo(0.15, 5);
  });

  it('Jumlah semua weightsDecimal ≈ 1.0', () => {
    const hasil = calculateSAW(ALTS_AB, W, CRITERIA_DEFINITIONS);
    const total = Object.values(hasil.weightsDecimal).reduce((a, b) => a + b, 0);
    expect(total).toBeCloseTo(1.0, 5);
  });
});

// ---------------------------------------------------------------------------
// Kelompok 4 — Tie-breaking (skor seri)
// ---------------------------------------------------------------------------

describe('Kelompok 4 — Tie-breaking', () => {
  /**
   * tiedA dan tiedB adalah salinan identik dari ALT_A (hanya ID berbeda).
   * Keduanya harus mendapat rank 1.
   * Alternatif lebih buruk (harga tinggi, spek rendah) mendapat rank 3.
   * Urutan display tiedA sebelum tiedB karena urutan input.
   */
  const tiedA = { ...ALT_A, id: 'tie-01', name: 'Seri A' };
  const tiedB = { ...ALT_A, id: 'tie-02', name: 'Seri B' };
  const lebihBuruk = {
    id: 'tie-03',
    name: 'Lebih Buruk',
    brand: 'BrandZ',
    price: 6000000,
    processorScore: 1,
    ram: 4,
    ssd: 128,
    batteryMah: 2000,
    weight: 2.5,
    displayScore: 1.0,
  };

  it('tiedA dan tiedB mendapat rank === 1', () => {
    const hasil = calculateSAW([tiedA, tiedB, lebihBuruk], W, CRITERIA_DEFINITIONS);
    const rankTiedA = hasil.rankings.find(r => r.id === 'tie-01');
    const rankTiedB = hasil.rankings.find(r => r.id === 'tie-02');
    expect(rankTiedA.rank).toBe(1);
    expect(rankTiedB.rank).toBe(1);
  });

  it('Alternatif lebih buruk mendapat rank === 3', () => {
    const hasil = calculateSAW([tiedA, tiedB, lebihBuruk], W, CRITERIA_DEFINITIONS);
    const rankBuruk = hasil.rankings.find(r => r.id === 'tie-03');
    expect(rankBuruk.rank).toBe(3);
  });

  it('Urutan display: tiedA (index 0) muncul sebelum tiedB (index 1) — stable sort', () => {
    const hasil = calculateSAW([tiedA, tiedB, lebihBuruk], W, CRITERIA_DEFINITIONS);
    // rankings[0] dan rankings[1] adalah seri; pastikan tiedA tampil lebih dulu
    const indexTiedA = hasil.rankings.findIndex(r => r.id === 'tie-01');
    const indexTiedB = hasil.rankings.findIndex(r => r.id === 'tie-02');
    expect(indexTiedA).toBeLessThan(indexTiedB);
  });
});

// ---------------------------------------------------------------------------
// Kelompok 5 — Penolakan input tidak valid
// ---------------------------------------------------------------------------

describe('Kelompok 5 — Penolakan input tidak valid', () => {
  it('isValid === false jika total bobot ≠ 100% (price=10 → total 85%)', () => {
    const bobotSalah = { ...W, price: 10 }; // 85% total
    const hasil = calculateSAW(ALTS_AB, bobotSalah, CRITERIA_DEFINITIONS);
    expect(hasil.isValid).toBe(false);
    expect(Array.isArray(hasil.errors)).toBe(true);
    expect(hasil.errors.length).toBeGreaterThan(0);
  });

  it('errors berisi pesan bermakna saat bobot tidak 100%', () => {
    const bobotSalah = { ...W, price: 10 };
    const hasil = calculateSAW(ALTS_AB, bobotSalah, CRITERIA_DEFINITIONS);
    // Minimal satu pesan error berupa string non-kosong
    expect(hasil.errors.some(e => typeof e === 'string' && e.length > 0)).toBe(true);
  });

  it('isValid === false jika price === 0', () => {
    const altHargaNol = { ...ALT_A, price: 0 };
    const hasil = calculateSAW([altHargaNol], W, CRITERIA_DEFINITIONS);
    expect(hasil.isValid).toBe(false);
    expect(hasil.errors.length).toBeGreaterThan(0);
  });

  it('isValid === false jika price < 0', () => {
    const altHargaNegatif = { ...ALT_A, price: -1000000 };
    const hasil = calculateSAW([altHargaNegatif], W, CRITERIA_DEFINITIONS);
    expect(hasil.isValid).toBe(false);
  });

  it('isValid === false jika ram === 0', () => {
    const altRamNol = { ...ALT_A, ram: 0 };
    const hasil = calculateSAW([altRamNol], W, CRITERIA_DEFINITIONS);
    expect(hasil.isValid).toBe(false);
  });

  it('isValid === false jika field kriteria ada yang null', () => {
    const altFieldNull = { ...ALT_A, batteryMah: null };
    const hasil = calculateSAW([altFieldNull], W, CRITERIA_DEFINITIONS);
    expect(hasil.isValid).toBe(false);
  });

  it('isValid === false jika field kriteria ada yang undefined', () => {
    // Hapus displayScore dari objek — menjadi undefined
    const { displayScore: _dibuang, ...altTanpaDisplay } = ALT_A;
    const hasil = calculateSAW([altTanpaDisplay], W, CRITERIA_DEFINITIONS);
    expect(hasil.isValid).toBe(false);
  });

  it('isValid === false jika ada ID alternatif duplikat', () => {
    const duplikat = { ...ALT_B, id: ALT_A.id }; // ID sama dengan ALT_A
    const hasil = calculateSAW([ALT_A, duplikat], W, CRITERIA_DEFINITIONS);
    expect(hasil.isValid).toBe(false);
  });

  it('isValid === false jika alternatif kosong []', () => {
    const hasil = calculateSAW([], W, CRITERIA_DEFINITIONS);
    expect(hasil.isValid).toBe(false);
    expect(hasil.errors.length).toBeGreaterThan(0);
  });
});

// ---------------------------------------------------------------------------
// Kelompok 6 — Rubrik calculateProcessorScore
// ---------------------------------------------------------------------------

describe('Kelompok 6 — Rubrik calculateProcessorScore', () => {
  it('benchmark < 5000 → skor 1', () => {
    expect(calculateProcessorScore(4999)).toBe(1);
    expect(calculateProcessorScore(1)).toBe(1);
  });

  it('benchmark tepat 5000 → skor 2', () => {
    expect(calculateProcessorScore(5000)).toBe(2);
  });

  it('benchmark 6999 → skor 2', () => {
    expect(calculateProcessorScore(6999)).toBe(2);
  });

  it('benchmark tepat 7000 → skor 3', () => {
    expect(calculateProcessorScore(7000)).toBe(3);
  });

  it('benchmark tepat 10000 → skor 4', () => {
    expect(calculateProcessorScore(10000)).toBe(4);
  });

  it('benchmark tepat 15000 → skor 5', () => {
    expect(calculateProcessorScore(15000)).toBe(5);
  });

  it('benchmark 100000 → skor 5 (di atas batas atas, tetap maksimum)', () => {
    expect(calculateProcessorScore(100000)).toBe(5);
  });

  it('null → null', () => {
    expect(calculateProcessorScore(null)).toBeNull();
  });

  it('undefined → null', () => {
    expect(calculateProcessorScore(undefined)).toBeNull();
  });

  it('nilai negatif (-1) → null', () => {
    expect(calculateProcessorScore(-1)).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// Kelompok 7 — Rubrik calculateDisplayScore
// ---------------------------------------------------------------------------

describe('Kelompok 7 — Rubrik calculateDisplayScore', () => {
  it('(3, 4, 2) → (3+4+2)/3 = 3.0', () => {
    expect(calculateDisplayScore(3, 4, 2)).toBeCloseTo((3 + 4 + 2) / 3, 5);
  });

  it('(5, 5, 5) → 5.0', () => {
    expect(calculateDisplayScore(5, 5, 5)).toBeCloseTo(5.0, 5);
  });

  it('(1, 1, 1) → 1.0', () => {
    expect(calculateDisplayScore(1, 1, 1)).toBeCloseTo(1.0, 5);
  });

  it('(null, 3, 2) → null (subkriteria pertama kosong)', () => {
    expect(calculateDisplayScore(null, 3, 2)).toBeNull();
  });

  it('(3, undefined, 2) → null (subkriteria kedua kosong)', () => {
    expect(calculateDisplayScore(3, undefined, 2)).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// Kelompok 8 — validateLaptopData
// ---------------------------------------------------------------------------

describe('Kelompok 8 — validateLaptopData', () => {
  /** Laptop lengkap dengan semua 7 field valid */
  const laptopLengkap = {
    id: 'vld-01',
    name: 'Laptop Valid',
    brand: 'BrandV',
    price: 5000000,
    processorScore: 3,
    ram: 8,
    ssd: 512,
    batteryMah: 5000,
    weight: 1.8,
    displayScore: 3.0,
  };

  it('Semua 7 field valid → isComplete === true, issues.length === 0', () => {
    const hasil = validateLaptopData(laptopLengkap);
    expect(hasil.isComplete).toBe(true);
    expect(hasil.issues.length).toBe(0);
  });

  it('price === 0 → isComplete === false, issues berisi string', () => {
    const laptopHargaNol = { ...laptopLengkap, price: 0 };
    const hasil = validateLaptopData(laptopHargaNol);
    expect(hasil.isComplete).toBe(false);
    expect(hasil.issues.length).toBeGreaterThan(0);
    expect(typeof hasil.issues[0]).toBe('string');
  });

  it('displayScore === null → isComplete === false', () => {
    const laptopTanpaDisplay = { ...laptopLengkap, displayScore: null };
    const hasil = validateLaptopData(laptopTanpaDisplay);
    expect(hasil.isComplete).toBe(false);
  });

  it('input null → isComplete === false', () => {
    const hasil = validateLaptopData(null);
    expect(hasil.isComplete).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Kelompok 9 — 10 alternatif sekaligus
// ---------------------------------------------------------------------------

describe('Kelompok 9 — 10 alternatif sekaligus', () => {
  /**
   * 10 alternatif dengan ID unik r-01..r-10 dan variasi nilai yang berbeda.
   * Nilai dipilih agar tidak ada dua alternatif identik sehingga ranking
   * yang dihasilkan bersifat deterministik dan dapat diverifikasi.
   */
  const sepuluhAlternatif = [
    { id: 'r-01', name: 'Laptop 01', brand: 'B1', price: 3200000, processorScore: 4, ram: 16, ssd: 512, batteryMah: 6000, weight: 1.3, displayScore: 4.0  },
    { id: 'r-02', name: 'Laptop 02', brand: 'B2', price: 3500000, processorScore: 3, ram: 8,  ssd: 256, batteryMah: 4500, weight: 1.5, displayScore: 3.0  },
    { id: 'r-03', name: 'Laptop 03', brand: 'B3', price: 4000000, processorScore: 5, ram: 16, ssd: 512, batteryMah: 7000, weight: 1.2, displayScore: 4.33 },
    { id: 'r-04', name: 'Laptop 04', brand: 'B4', price: 4200000, processorScore: 2, ram: 8,  ssd: 256, batteryMah: 3500, weight: 1.8, displayScore: 2.0  },
    { id: 'r-05', name: 'Laptop 05', brand: 'B5', price: 4500000, processorScore: 4, ram: 12, ssd: 512, batteryMah: 5500, weight: 1.6, displayScore: 3.67 },
    { id: 'r-06', name: 'Laptop 06', brand: 'B6', price: 4800000, processorScore: 3, ram: 8,  ssd: 512, batteryMah: 5000, weight: 1.4, displayScore: 3.0  },
    { id: 'r-07', name: 'Laptop 07', brand: 'B7', price: 5000000, processorScore: 5, ram: 16, ssd: 1024,batteryMah: 8000, weight: 1.1, displayScore: 5.0  },
    { id: 'r-08', name: 'Laptop 08', brand: 'B8', price: 5200000, processorScore: 2, ram: 4,  ssd: 128, batteryMah: 3000, weight: 2.2, displayScore: 1.67 },
    { id: 'r-09', name: 'Laptop 09', brand: 'B9', price: 5600000, processorScore: 4, ram: 12, ssd: 256, batteryMah: 4000, weight: 1.7, displayScore: 2.33 },
    { id: 'r-10', name: 'Laptop 10', brand: 'B0', price: 6000000, processorScore: 1, ram: 4,  ssd: 128, batteryMah: 2500, weight: 2.5, displayScore: 1.0  },
  ];

  it('calculateSAW mengembalikan isValid === true', () => {
    const hasil = calculateSAW(sepuluhAlternatif, W, CRITERIA_DEFINITIONS);
    expect(hasil.isValid).toBe(true);
  });

  it('rankings.length === 10', () => {
    const hasil = calculateSAW(sepuluhAlternatif, W, CRITERIA_DEFINITIONS);
    expect(hasil.rankings.length).toBe(10);
  });

  it('Semua ranking memiliki rank antara 1 dan 10 (inklusif)', () => {
    const hasil = calculateSAW(sepuluhAlternatif, W, CRITERIA_DEFINITIONS);
    hasil.rankings.forEach(item => {
      expect(item.rank).toBeGreaterThanOrEqual(1);
      expect(item.rank).toBeLessThanOrEqual(10);
    });
  });

  it('Tidak ada skor NaN atau Infinity', () => {
    const hasil = calculateSAW(sepuluhAlternatif, W, CRITERIA_DEFINITIONS);
    hasil.rankings.forEach(item => {
      expect(Number.isFinite(item.unroundedScore)).toBe(true);
    });
  });

  it('Rank 1 memiliki skor tertinggi di antara semua alternatif', () => {
    const hasil = calculateSAW(sepuluhAlternatif, W, CRITERIA_DEFINITIONS);
    const skorTertinggi = Math.max(...hasil.rankings.map(r => r.unroundedScore));
    const rank1 = hasil.rankings.find(r => r.rank === 1);
    expect(rank1.unroundedScore).toBeCloseTo(skorTertinggi, 8);
  });
});
