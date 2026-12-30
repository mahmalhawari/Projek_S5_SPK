/**
 * Blackbox Test — LaptopContext LaptopRank IUQI
 *
 * Strategi: test kontrak input→output dari fungsi-fungsi murni yang
 * merepresentasikan logika context, tanpa melibatkan React hooks atau
 * @testing-library (tidak tersedia di proyek ini — hanya vitest).
 *
 * Kelompok yang diuji:
 *   1. normalizeFromApi — simulasi fungsi normalisasi field backend
 *   2. Fallback data lokal — loadLaptopAlternatives saat localStorage kosong
 *   3. Bobot dari API ke SAW — alur apiWeights → calculateSAW
 *   4. Logika addLaptop — validateAlternatives sebelum penambahan data
 */

import { describe, it, expect, beforeEach } from 'vitest';

import {
  calculateProcessorScore,
  calculateDisplayScore,
  isEligibleForResearch,
  CRITERIA_DEFINITIONS,
} from '../../domain/criteria.js';
import { validateLaptopData, validateAlternatives } from '../../domain/validation.js';
import {
  loadLaptopAlternatives,
  STORAGE_KEY_ALTERNATIVES,
} from '../../domain/storage.js';
import { getAllLaptops } from '../../data/mockData.js';
import { calculateSAW } from '../../domain/scoring.js';

// ─────────────────────────────────────────────────────────────────────────────
// Simulasi normalizeFromApi
//
// Fungsi ini mencerminkan kontrak yang diimplementasikan di dalam
// LaptopProvider (laptopContext.jsx). Karena modul tersebut adalah
// komponen React dan tidak bisa di-import langsung di vitest tanpa
// @testing-library, kita duplikasikan logikanya di sini menggunakan
// import dari domain/criteria.js dan domain/validation.js.
//
// Test tetap bersifat blackbox: kita hanya memverifikasi kontrak
// input (objek mentah dari API) → output (laptop yang sudah dinormalisasi).
// ─────────────────────────────────────────────────────────────────────────────

function normalizeFromApi(raw) {
  // Hitung processorScore dari benchmark jika field skor belum ada
  const processorScore =
    raw.processorScore ??
    raw.processor_score ??
    ((raw.processorBenchmark ?? raw.processor_benchmark)
      ? calculateProcessorScore(raw.processorBenchmark ?? raw.processor_benchmark)
      : null);

  // Ambil sub-skor layar — bisa camelCase atau snake_case
  const resolutionScore = raw.resolutionScore ?? raw.resolution_score ?? null;
  const panelScore      = raw.panelScore      ?? raw.panel_score      ?? null;
  const brightnessScore = raw.brightnessScore ?? raw.brightness_score ?? null;

  // Hitung displayScore dari sub-skor jika field composite belum ada
  const displayScore =
    raw.displayScore ?? raw.display_score ??
    calculateDisplayScore(resolutionScore, panelScore, brightnessScore);

  // is_demo dari MariaDB datang sebagai 0/1 (number), bukan boolean
  const rawIsDemo = raw.isDemo ?? raw.is_demo;
  const isDemo = rawIsDemo === true || rawIsDemo === 1 || rawIsDemo === '1';

  const laptop = {
    // ── Identitas ──────────────────────────────────────────────
    id:               String(raw.id ?? `api-${Date.now()}`),
    name:             raw.name  ?? raw.model ?? 'Laptop Tidak Dikenal',
    model:            raw.model ?? raw.name  ?? '',
    brand:            raw.brand ?? '',
    sku:              raw.sku   ?? '',
    description:      raw.description ?? '',
    sourceUrl:        raw.sourceUrl ?? raw.source_url ?? '',
    isDemo,

    // ── C1 Harga ───────────────────────────────────────────────
    price: Number(raw.price ?? 0),

    // ── C2 Prosesor ────────────────────────────────────────────
    processorScore,
    processorName:      raw.processorName      ?? raw.processor_name      ?? '',
    processorBenchmark: raw.processorBenchmark ?? raw.processor_benchmark ?? null,

    // ── C3 RAM ─────────────────────────────────────────────────
    ram: Number(raw.ram ?? raw.ram_gb ?? 0),

    // ── C4 SSD ─────────────────────────────────────────────────
    ssd: Number(raw.ssd ?? raw.ssd_gb ?? 0),

    // ── C5 Baterai ─────────────────────────────────────────────
    batteryMah:     Number(raw.batteryMah     ?? raw.battery_mah     ?? 0),
    batteryVoltage: raw.batteryVoltage ?? raw.battery_voltage ?? null,
    batteryWh:      raw.batteryWh      ?? raw.battery_wh      ?? null,

    // ── C6 Berat ───────────────────────────────────────────────
    weight: Number(raw.weight ?? raw.weight_kg ?? raw.berat ?? 0),

    // ── C7 Kualitas Layar ──────────────────────────────────────
    resolutionScore,
    panelScore,
    brightnessScore,
    displayScore,
    screenResolution: raw.screenResolution ?? raw.screen_resolution ?? '',
    panelType:        raw.panelType        ?? raw.panel_type        ?? '',
    screenBrightness: raw.screenBrightness ?? raw.screen_brightness ?? null,
    colorCoverage:    raw.colorCoverage    ?? raw.color_coverage    ?? '',
  };

  // Hitung status kelayakan dan kelengkapan data
  laptop.researchEligible = isEligibleForResearch(laptop);
  laptop.dataStatus = validateLaptopData(laptop).isComplete ? 'complete' : 'incomplete';

  return laptop;
}

// ─────────────────────────────────────────────────────────────────────────────
// Kelompok 1 — normalizeFromApi
// ─────────────────────────────────────────────────────────────────────────────

describe('Kelompok 1 — normalizeFromApi', () => {
  // ── 1.1 Field camelCase (format frontend / Supabase) ────────────────────

  it('1.1 field camelCase: id, brand, price, ram, isDemo dipetakan dengan benar', () => {
    const raw = {
      id: 'r-01',
      name: 'ThinkPad',
      brand: 'Lenovo',
      price: 5500000,
      processorScore: 3,
      ram: 8,
      ssd: 512,
      batteryMah: 4800,
      weight: 1.4,
      displayScore: 3.0,
      isDemo: 0,
    };

    const hasil = normalizeFromApi(raw);

    expect(hasil.id).toBe('r-01');
    expect(hasil.brand).toBe('Lenovo');
    expect(hasil.price).toBe(5500000);
    expect(hasil.ram).toBe(8);
    // is_demo = 0 → isDemo harus false (bukan truthy number)
    expect(hasil.isDemo).toBe(false);
  });

  // ── 1.2 Field snake_case (format MariaDB / REST API lama) ───────────────

  it('1.2 field snake_case: ram_gb, ssd_gb, battery_mah, weight_kg, processor_score dipetakan', () => {
    const raw = {
      id: 'r-02',
      model: 'IdeaPad',
      brand: 'Lenovo',
      price: 4800000,
      processor_score: 2,
      ram_gb: 8,
      ssd_gb: 256,
      battery_mah: 4000,
      weight_kg: 1.6,
      display_score: 2.33,
      is_demo: 0,
    };

    const hasil = normalizeFromApi(raw);

    expect(hasil.ram).toBe(8);
    expect(hasil.ssd).toBe(256);
    expect(hasil.batteryMah).toBe(4000);
    expect(hasil.weight).toBeCloseTo(1.6, 5);
    expect(hasil.processorScore).toBe(2);
    expect(hasil.isDemo).toBe(false);
  });

  // ── 1.3 Hitung processorScore dari processorBenchmark ───────────────────

  it('1.3 processorBenchmark=10500 → processorScore=4; displayScore dihitung dari sub-skor', () => {
    // 10500 masuk rubrik 10.000–14.999 → skor 4
    const raw = {
      id: 'r-03',
      model: 'X',
      brand: 'Y',
      price: 5000000,
      processorBenchmark: 10500,
      ram: 8,
      ssd: 512,
      batteryMah: 4500,
      weight: 1.5,
      resolutionScore: 3,
      panelScore: 3,
      brightnessScore: 3,
    };

    const hasil = normalizeFromApi(raw);

    expect(hasil.processorScore).toBe(4);
    // (3+3+3)/3 = 3.0
    expect(hasil.displayScore).toBeCloseTo(3.0, 5);
  });

  it('1.3 processorBenchmark snake_case (processor_benchmark) juga dikenali', () => {
    const raw = {
      id: 'r-03b',
      model: 'Y',
      brand: 'Z',
      price: 5000000,
      processor_benchmark: 10500,
      ram: 8,
      ssd: 512,
      batteryMah: 4500,
      weight: 1.5,
      displayScore: 3.0,
    };

    const hasil = normalizeFromApi(raw);
    expect(hasil.processorScore).toBe(4);
  });

  // ── 1.4 Konversi is_demo dari integer MySQL ──────────────────────────────

  it('1.4a is_demo=1 (MySQL number) → isDemo===true', () => {
    const hasil = normalizeFromApi({
      id: 'x1', name: 'A', brand: 'B', price: 5000000,
      processorScore: 3, ram: 8, ssd: 512, batteryMah: 4000, weight: 1.5, displayScore: 3,
      is_demo: 1,
    });
    expect(hasil.isDemo).toBe(true);
  });

  it('1.4b is_demo=0 (MySQL number) → isDemo===false', () => {
    const hasil = normalizeFromApi({
      id: 'x2', name: 'B', brand: 'C', price: 5000000,
      processorScore: 3, ram: 8, ssd: 512, batteryMah: 4000, weight: 1.5, displayScore: 3,
      is_demo: 0,
    });
    expect(hasil.isDemo).toBe(false);
  });

  it('1.4c isDemo=true (boolean) → isDemo===true', () => {
    const hasil = normalizeFromApi({
      id: 'x3', name: 'C', brand: 'D', price: 5000000,
      processorScore: 3, ram: 8, ssd: 512, batteryMah: 4000, weight: 1.5, displayScore: 3,
      isDemo: true,
    });
    expect(hasil.isDemo).toBe(true);
  });

  it('1.4d isDemo="1" (string) → isDemo===true', () => {
    const hasil = normalizeFromApi({
      id: 'x4', name: 'D', brand: 'E', price: 5000000,
      processorScore: 3, ram: 8, ssd: 512, batteryMah: 4000, weight: 1.5, displayScore: 3,
      isDemo: '1',
    });
    expect(hasil.isDemo).toBe(true);
  });

  // ── 1.5 Data lengkap → researchEligible true, dataStatus complete ────────

  it('1.5 data lengkap (7 kriteria valid) → researchEligible===true, dataStatus==="complete"', () => {
    const raw = {
      id: 'r-05',
      name: 'Laptop Lengkap',
      brand: 'BrandOK',
      price: 5000000,
      processorScore: 3,
      ram: 8,
      ssd: 512,
      batteryMah: 4800,
      weight: 1.5,
      displayScore: 3.0,
    };

    const hasil = normalizeFromApi(raw);

    expect(hasil.researchEligible).toBe(true);
    expect(hasil.dataStatus).toBe('complete');
  });

  // ── 1.6 Data tidak lengkap → researchEligible false ─────────────────────

  it('1.6 displayScore=null tanpa sub-skor → researchEligible===false', () => {
    // displayScore tidak dikirim, sub-skor juga tidak ada
    // → calculateDisplayScore(null, null, null) = null → displayScore = null
    const raw = {
      id: 'r-06',
      name: 'Laptop Tidak Lengkap',
      brand: 'BrandX',
      price: 5000000,
      processorScore: 3,
      ram: 8,
      ssd: 512,
      batteryMah: 4800,
      weight: 1.5,
      // displayScore sengaja tidak ada
    };

    const hasil = normalizeFromApi(raw);

    // displayScore harus null karena tidak ada field manapun yang mengisinya
    expect(hasil.displayScore).toBeNull();
    expect(hasil.researchEligible).toBe(false);
  });

  it('1.6b batteryMah=0 → researchEligible===false', () => {
    const raw = {
      id: 'r-06b',
      name: 'Laptop BatNol',
      brand: 'BrandX',
      price: 5000000,
      processorScore: 3,
      ram: 8,
      ssd: 512,
      batteryMah: 0,
      weight: 1.5,
      displayScore: 3.0,
    };

    const hasil = normalizeFromApi(raw);
    expect(hasil.researchEligible).toBe(false);
  });

  // ── 1.7 Fallback nama ke field model ─────────────────────────────────────

  it('1.7 tidak ada field "name" → name diisi dari "model"', () => {
    // Objek hanya memiliki "model", bukan "name"
    const raw = {
      id: 'x-nav',
      model: 'Pavilion',
      brand: 'HP',
      price: 1,
      ram: 1,
      ssd: 1,
      batteryMah: 1,
      weight: 1,
      displayScore: 1,
      processorScore: 1,
    };

    const hasil = normalizeFromApi(raw);
    expect(hasil.name).toBe('Pavilion');
  });

  it('1.7b tidak ada "name" maupun "model" → name === "Laptop Tidak Dikenal"', () => {
    const raw = {
      id: 'x-unknown',
      brand: 'HP',
      price: 5000000,
      processorScore: 3,
      ram: 8,
      ssd: 512,
      batteryMah: 4000,
      weight: 1.5,
      displayScore: 3,
    };

    const hasil = normalizeFromApi(raw);
    expect(hasil.name).toBe('Laptop Tidak Dikenal');
  });

  // ── 1.8 id selalu berupa string ──────────────────────────────────────────

  it('1.8 id berupa number dari DB → dikonversi ke string', () => {
    const raw = {
      id: 42,
      name: 'Laptop Angka',
      brand: 'BrandNum',
      price: 5000000,
      processorScore: 3,
      ram: 8,
      ssd: 512,
      batteryMah: 4000,
      weight: 1.5,
      displayScore: 3,
    };

    const hasil = normalizeFromApi(raw);
    expect(typeof hasil.id).toBe('string');
    expect(hasil.id).toBe('42');
  });

  // ── 1.9 Field opsional diberikan nilai default kosong ────────────────────

  it('1.9 field opsional tidak dikirim → bernilai default (string kosong, null, dsb)', () => {
    const raw = {
      id: 'r-09',
      name: 'Laptop Minimal',
      brand: 'BrandMin',
      price: 5000000,
      processorScore: 3,
      ram: 8,
      ssd: 512,
      batteryMah: 4000,
      weight: 1.5,
      displayScore: 3,
      // sku, description, sourceUrl, processorName, screenResolution, dsb. tidak dikirim
    };

    const hasil = normalizeFromApi(raw);

    expect(hasil.sku).toBe('');
    expect(hasil.description).toBe('');
    expect(hasil.sourceUrl).toBe('');
    expect(hasil.processorName).toBe('');
    expect(hasil.screenResolution).toBe('');
    expect(hasil.panelType).toBe('');
    expect(hasil.batteryVoltage).toBeNull();
    expect(hasil.batteryWh).toBeNull();
    expect(hasil.screenBrightness).toBeNull();
    expect(hasil.colorCoverage).toBe('');
  });

  // ── 1.10 displayScore dihitung dari sub-skor snake_case ──────────────────

  it('1.10 sub-skor snake_case (resolution_score, panel_score, brightness_score) dihitung ke displayScore', () => {
    const raw = {
      id: 'r-10',
      name: 'Laptop SubSkor',
      brand: 'BrandSS',
      price: 5000000,
      processorScore: 3,
      ram: 8,
      ssd: 512,
      batteryMah: 4000,
      weight: 1.5,
      resolution_score: 4,
      panel_score: 3,
      brightness_score: 4,
    };

    const hasil = normalizeFromApi(raw);
    // (4 + 3 + 4) / 3 = 11/3 ≈ 3.6667
    expect(hasil.displayScore).toBeCloseTo(11 / 3, 5);
    expect(hasil.resolutionScore).toBe(4);
    expect(hasil.panelScore).toBe(3);
    expect(hasil.brightnessScore).toBe(4);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Kelompok 2 — Fallback data lokal
//
// Verifikasi bahwa loadLaptopAlternatives() mengembalikan data dari getAllLaptops()
// ketika localStorage kosong (tidak ada key STORAGE_KEY_ALTERNATIVES).
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Mock localStorage minimal untuk keperluan test.
 * Dibuat bersih pada setiap test agar tidak ada efek samping antar-kasus.
 */
class MockStorage {
  constructor() { this._store = {}; }
  getItem(key)         { return Object.prototype.hasOwnProperty.call(this._store, key) ? this._store[key] : null; }
  setItem(key, value)  { this._store[key] = String(value); }
  removeItem(key)      { delete this._store[key]; }
  clear()              { this._store = {}; }
}

describe('Kelompok 2 — Fallback data lokal', () => {
  let mockStorage;

  beforeEach(() => {
    // Pasang mock storage bersih sebelum setiap test
    mockStorage = new MockStorage();
    globalThis.localStorage = mockStorage;
  });

  it('2.1 localStorage kosong → loadLaptopAlternatives() mengembalikan getAllLaptops()', () => {
    // Tidak ada key yang diset — simulasi localStorage fresh
    const hasil = loadLaptopAlternatives();
    expect(hasil).toEqual(getAllLaptops());
  });

  it('2.2 localStorage kosong → data yang dikembalikan tidak kosong (length > 0)', () => {
    const hasil = loadLaptopAlternatives();
    expect(hasil.length).toBeGreaterThan(0);
  });

  it('2.3 localStorage berisi JSON valid → loadLaptopAlternatives() mengembalikan data tersebut', () => {
    // Data yang lolos validateAlternatives — semua 7 field kriteria valid
    const alternatifValid = [
      {
        id: 'stored-01',
        name: 'Laptop Tersimpan',
        brand: 'BrandS',
        price: 5000000,
        processorScore: 3,
        ram: 8,
        ssd: 512,
        batteryMah: 4800,
        weight: 1.5,
        displayScore: 3.0,
      },
    ];

    mockStorage.setItem(STORAGE_KEY_ALTERNATIVES, JSON.stringify(alternatifValid));

    const hasil = loadLaptopAlternatives();
    // Data dari localStorage digunakan — bukan fallback ke mockData
    expect(hasil[0].id).toBe('stored-01');
    expect(hasil[0].name).toBe('Laptop Tersimpan');
  });

  it('2.4 localStorage berisi JSON rusak (tidak parseable) → fallback ke getAllLaptops()', () => {
    mockStorage.setItem(STORAGE_KEY_ALTERNATIVES, 'bukan-json-{{{');

    const hasil = loadLaptopAlternatives();
    // JSON.parse gagal → harus fallback ke mockData
    expect(hasil).toEqual(getAllLaptops());
  });

  it('2.5 localStorage berisi array kosong [] → loadLaptopAlternatives() mengembalikan []', () => {
    // Array kosong adalah kondisi valid yang sengaja disimpan (admin menghapus semua)
    mockStorage.setItem(STORAGE_KEY_ALTERNATIVES, '[]');

    const hasil = loadLaptopAlternatives();
    expect(Array.isArray(hasil)).toBe(true);
    expect(hasil.length).toBe(0);
  });

  it('2.6 localStorage berisi data tidak valid → fallback ke getAllLaptops()', () => {
    // Data dengan price = -1 akan ditolak validateAlternatives → jatuh ke fallback
    const dataRusak = [
      {
        id: 'bad-01',
        name: 'Laptop Rusak',
        brand: 'BrandBad',
        price: -1,          // tidak valid
        processorScore: 3,
        ram: 8,
        ssd: 512,
        batteryMah: 4000,
        weight: 1.5,
        displayScore: 3.0,
      },
    ];

    mockStorage.setItem(STORAGE_KEY_ALTERNATIVES, JSON.stringify(dataRusak));

    const hasil = loadLaptopAlternatives();
    expect(hasil).toEqual(getAllLaptops());
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Kelompok 3 — Bobot dari API ke SAW
//
// Simulasikan alur: bobot yang diterima dari backend → calculateSAW.
// Verifikasi bahwa bobot tidak dimodifikasi (tidak ada normalisasi ulang)
// dan kalkulasi menghasilkan output valid.
// ─────────────────────────────────────────────────────────────────────────────

describe('Kelompok 3 — Bobot dari API ke SAW', () => {
  // Bobot sesuai default penelitian, dikirim seolah-olah dari backend
  const apiWeights = {
    price:          25,
    processorScore: 15,
    ram:            15,
    ssd:            10,
    batteryMah:     15,
    weight:         5,
    displayScore:   15,
  };

  // Dua alternatif valid sebagai input kalkulasi
  const alternatif = [
    {
      id: 'api-alt-01',
      name: 'Laptop API A',
      brand: 'BrandAPI',
      price: 4500000,
      processorScore: 3,
      ram: 8,
      ssd: 256,
      batteryMah: 4500,
      weight: 1.6,
      displayScore: 3.0,
    },
    {
      id: 'api-alt-02',
      name: 'Laptop API B',
      brand: 'BrandAPI',
      price: 5500000,
      processorScore: 4,
      ram: 16,
      ssd: 512,
      batteryMah: 5500,
      weight: 1.3,
      displayScore: 4.0,
    },
  ];

  it('3.1 apiWeights valid (total 100%) → calculateSAW mengembalikan isValid===true', () => {
    const hasil = calculateSAW(alternatif, apiWeights, CRITERIA_DEFINITIONS);
    expect(hasil.isValid).toBe(true);
  });

  it('3.2 weightsUsed.price tetap 25 — tidak ada normalisasi ulang oleh calculateSAW', () => {
    const hasil = calculateSAW(alternatif, apiWeights, CRITERIA_DEFINITIONS);
    expect(hasil.weightsUsed.price).toBe(25);
  });

  it('3.3 weightsUsed.processorScore tetap 15', () => {
    const hasil = calculateSAW(alternatif, apiWeights, CRITERIA_DEFINITIONS);
    expect(hasil.weightsUsed.processorScore).toBe(15);
  });

  it('3.4 totalWeight ≈ 100 (dari objek bobot yang dikembalikan)', () => {
    const hasil = calculateSAW(alternatif, apiWeights, CRITERIA_DEFINITIONS);
    expect(hasil.totalWeight).toBeCloseTo(100, 3);
  });

  it('3.5 weightsDecimal.price === 0.25 (konversi persen → desimal dilakukan oleh SAW)', () => {
    const hasil = calculateSAW(alternatif, apiWeights, CRITERIA_DEFINITIONS);
    expect(hasil.weightsDecimal.price).toBeCloseTo(0.25, 5);
  });

  it('3.6 jumlah semua weightsDecimal ≈ 1.0', () => {
    const hasil = calculateSAW(alternatif, apiWeights, CRITERIA_DEFINITIONS);
    const totalDesimal = Object.values(hasil.weightsDecimal).reduce((a, b) => a + b, 0);
    expect(totalDesimal).toBeCloseTo(1.0, 5);
  });

  it('3.7 bobot tidak 100% dari backend → calculateSAW mengembalikan isValid===false', () => {
    // Simulasi backend mengirim bobot yang salah (total 90%)
    const bobotSalah = { ...apiWeights, price: 15 }; // 15+15+15+10+15+5+15 = 90
    const hasil = calculateSAW(alternatif, bobotSalah, CRITERIA_DEFINITIONS);
    expect(hasil.isValid).toBe(false);
    expect(hasil.errors.length).toBeGreaterThan(0);
  });

  it('3.8 rankings mengandung alternativeCount yang sesuai', () => {
    const hasil = calculateSAW(alternatif, apiWeights, CRITERIA_DEFINITIONS);
    expect(hasil.alternativeCount).toBe(2);
    expect(hasil.rankings.length).toBe(2);
  });

  it('3.9 tidak ada NaN atau Infinity di seluruh unroundedScore', () => {
    const hasil = calculateSAW(alternatif, apiWeights, CRITERIA_DEFINITIONS);
    hasil.rankings.forEach(item => {
      expect(Number.isFinite(item.unroundedScore)).toBe(true);
    });
  });

  it('3.10 topRanked ada dan id-nya sama dengan rankings[0].id', () => {
    const hasil = calculateSAW(alternatif, apiWeights, CRITERIA_DEFINITIONS);
    expect(hasil.topRanked).not.toBeNull();
    expect(hasil.topRanked.id).toBe(hasil.rankings[0].id);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Kelompok 4 — Logika addLaptop (simulasi tanpa React)
//
// Context memanggil validateAlternatives([...existing, newLaptop], CRITERIA_DEFINITIONS)
// sebelum menyimpan. Kita test logika ini secara langsung.
// ─────────────────────────────────────────────────────────────────────────────

describe('Kelompok 4 — Logika addLaptop (simulasi validasi sebelum penyimpanan)', () => {
  // Laptop yang sudah ada dalam array
  const laptopBestehend = {
    id: 'ctx-existing-01',
    name: 'Laptop Lama',
    brand: 'BrandLama',
    price: 5000000,
    processorScore: 3,
    ram: 8,
    ssd: 512,
    batteryMah: 4800,
    weight: 1.5,
    displayScore: 3.0,
  };

  it('4.1 laptop baru valid + array yang ada → validateAlternatives isValid===true', () => {
    const laptopBaru = {
      id: 'ctx-new-01',
      name: 'Laptop Baru',
      brand: 'BrandBaru',
      price: 4800000,
      processorScore: 4,
      ram: 16,
      ssd: 512,
      batteryMah: 5000,
      weight: 1.4,
      displayScore: 3.67,
    };

    // Simulasi apa yang dilakukan context: gabungkan dan validasi
    const gabungan = [laptopBestehend, laptopBaru];
    const hasil = validateAlternatives(gabungan, CRITERIA_DEFINITIONS);

    expect(hasil.isValid).toBe(true);
    expect(gabungan.length).toBe(2); // array bertambah 1
  });

  it('4.2 laptop baru valid → panjang array bertambah 1', () => {
    const laptopsBefore = [laptopBestehend];
    const laptopBaru = {
      id: 'ctx-new-02',
      name: 'Laptop Tambahan',
      brand: 'BrandB',
      price: 4800000,
      processorScore: 4,
      ram: 16,
      ssd: 512,
      batteryMah: 5000,
      weight: 1.4,
      displayScore: 3.67,
    };

    const before = laptopsBefore.length;
    const gabungan = [...laptopsBefore, laptopBaru];
    const hasil = validateAlternatives(gabungan, CRITERIA_DEFINITIONS);

    if (hasil.isValid) {
      expect(gabungan.length).toBe(before + 1);
    }

    expect(hasil.isValid).toBe(true);
  });

  it('4.3 laptop baru dengan field kosong (price undefined) → isValid===false', () => {
    const laptopTanpaHarga = {
      id: 'ctx-invalid-01',
      name: 'Laptop Tanpa Harga',
      brand: 'BrandX',
      // price sengaja tidak ada
      processorScore: 3,
      ram: 8,
      ssd: 512,
      batteryMah: 4000,
      weight: 1.5,
      displayScore: 3.0,
    };

    const gabungan = [laptopBestehend, laptopTanpaHarga];
    const hasil = validateAlternatives(gabungan, CRITERIA_DEFINITIONS);

    expect(hasil.isValid).toBe(false);
    expect(hasil.errors.length).toBeGreaterThan(0);
    // Pesan error harus berupa string bermakna
    expect(typeof hasil.errors[0]).toBe('string');
  });

  it('4.4 laptop baru dengan price=0 → isValid===false, error berisi string', () => {
    const laptopHargaNol = {
      id: 'ctx-invalid-02',
      name: 'Laptop Harga Nol',
      brand: 'BrandX',
      price: 0,             // cost criterion tidak boleh nol
      processorScore: 3,
      ram: 8,
      ssd: 512,
      batteryMah: 4000,
      weight: 1.5,
      displayScore: 3.0,
    };

    const gabungan = [laptopBestehend, laptopHargaNol];
    const hasil = validateAlternatives(gabungan, CRITERIA_DEFINITIONS);

    expect(hasil.isValid).toBe(false);
    expect(hasil.errors.some(e => typeof e === 'string' && e.length > 0)).toBe(true);
  });

  it('4.5 laptop baru dengan ID duplikat → isValid===false', () => {
    const laptopDuplikatId = {
      ...laptopBestehend,                // ID sama dengan laptopBestehend
      name: 'Laptop Duplikat',
    };

    const gabungan = [laptopBestehend, laptopDuplikatId];
    const hasil = validateAlternatives(gabungan, CRITERIA_DEFINITIONS);

    expect(hasil.isValid).toBe(false);
    expect(hasil.errors.length).toBeGreaterThan(0);
  });

  it('4.6 laptop baru dengan displayScore=null → isValid===false', () => {
    const laptopTanpaDisplay = {
      id: 'ctx-invalid-03',
      name: 'Laptop Tanpa Display',
      brand: 'BrandX',
      price: 5000000,
      processorScore: 3,
      ram: 8,
      ssd: 512,
      batteryMah: 4000,
      weight: 1.5,
      displayScore: null,   // belum diisi
    };

    const gabungan = [laptopBestehend, laptopTanpaDisplay];
    const hasil = validateAlternatives(gabungan, CRITERIA_DEFINITIONS);

    expect(hasil.isValid).toBe(false);
  });

  it('4.7 array kosong → isValid===false (diperlukan minimal 1 alternatif)', () => {
    const hasil = validateAlternatives([], CRITERIA_DEFINITIONS);
    expect(hasil.isValid).toBe(false);
    expect(hasil.errors.length).toBeGreaterThan(0);
  });

  it('4.8 satu laptop valid tanpa laptop lain → isValid===true (alternatif pertama)', () => {
    const hasil = validateAlternatives([laptopBestehend], CRITERIA_DEFINITIONS);
    expect(hasil.isValid).toBe(true);
  });

  it('4.9 laptop baru dengan ram=0 → isValid===false', () => {
    const laptopRamNol = {
      id: 'ctx-invalid-04',
      name: 'Laptop RAM Nol',
      brand: 'BrandX',
      price: 5000000,
      processorScore: 3,
      ram: 0,              // tidak boleh nol
      ssd: 512,
      batteryMah: 4000,
      weight: 1.5,
      displayScore: 3.0,
    };

    const gabungan = [laptopBestehend, laptopRamNol];
    const hasil = validateAlternatives(gabungan, CRITERIA_DEFINITIONS);

    expect(hasil.isValid).toBe(false);
  });

  it('4.10 laptop baru dengan processorScore di luar rubrik (nilai 6) → isValid===false', () => {
    const laptopSkorLebih = {
      id: 'ctx-invalid-05',
      name: 'Laptop Skor Lebih',
      brand: 'BrandX',
      price: 5000000,
      processorScore: 6,   // rubrik hanya 1–5
      ram: 8,
      ssd: 512,
      batteryMah: 4000,
      weight: 1.5,
      displayScore: 3.0,
    };

    const gabungan = [laptopBestehend, laptopSkorLebih];
    const hasil = validateAlternatives(gabungan, CRITERIA_DEFINITIONS);

    expect(hasil.isValid).toBe(false);
  });
});
