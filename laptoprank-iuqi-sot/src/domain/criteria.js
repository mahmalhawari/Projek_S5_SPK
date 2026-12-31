/**
 * Definisi Kriteria SAW — LaptopRank IUQI
 * 
 * 7 Kriteria sesuai Master Prompt penelitian:
 * C1 Harga         Cost    25%
 * C2 Prosesor      Benefit 15%
 * C3 RAM           Benefit 15%
 * C4 SSD           Benefit 10%
 * C5 Baterai       Benefit 15%
 * C6 Berat         Cost     5%
 * C7 Kualitas Layar Benefit 15%
 *
 * ATURAN BOBOT:
 * - Total HARUS tepat 100%
 * - Jika total bukan 100%, kalkulasi SAW TIDAK boleh dijalankan
 * - TIDAK ada normalisasi bobot otomatis
 */

export const CRITERIA_DEFINITIONS = [
  {
    id: 'price',
    name: 'Harga Laptop',
    code: 'C1',
    type: 'cost',
    defaultWeight: 25,
    unit: 'IDR (Rupiah)',
    description:
      'Harga pembelian laptop baru dalam Rupiah. Semakin terjangkau, semakin tinggi nilai preferensinya. Rentang data evaluasi saat ini: Rp4.000.000–Rp8.000.000.',
    isRubric: false,
    isSubcriteriaComposite: false,
    validationRules: {
      min: 4000000,
      max: 8000000,
      note: 'Rentang data evaluasi saat ini: Rp4.000.000–Rp8.000.000.'
    }
  },
  {
    id: 'processorScore',
    name: 'Performa Prosesor',
    code: 'C2',
    type: 'benefit',
    defaultWeight: 15,
    unit: 'Skala 1–5 (berdasarkan PassMark CPU Mark)',
    description:
      'Skor performa CPU berdasarkan nilai benchmark PassMark CPU Mark. Skor ditentukan dari rubrik operasional penelitian, bukan nama pemasaran.',
    isRubric: true,
    isSubcriteriaComposite: false,
    rubricScale: [
      { score: 1, label: 'Sangat Rendah',  benchmarkRange: '< 5.000',            detail: 'Benchmark PassMark CPU Mark di bawah 5.000' },
      { score: 2, label: 'Rendah',          benchmarkRange: '5.000–6.999',         detail: 'Benchmark PassMark CPU Mark 5.000–6.999' },
      { score: 3, label: 'Menengah',        benchmarkRange: '7.000–9.999',         detail: 'Benchmark PassMark CPU Mark 7.000–9.999' },
      { score: 4, label: 'Tinggi',          benchmarkRange: '10.000–14.999',       detail: 'Benchmark PassMark CPU Mark 10.000–14.999' },
      { score: 5, label: 'Sangat Tinggi',   benchmarkRange: '≥ 15.000',            detail: 'Benchmark PassMark CPU Mark 15.000 atau lebih' }
    ],
    dataNote:
      'Simpan nama prosesor, nilai benchmark numerik, sumber (passmark.com), dan tanggal pengambilan data. Jangan menentukan skor hanya dari nama pemasaran.'
  },
  {
    id: 'ram',
    name: 'Kapasitas RAM',
    code: 'C3',
    type: 'benefit',
    defaultWeight: 15,
    unit: 'GB',
    description:
      'Kapasitas RAM bawaan pabrik dalam GB (Benefit). Gunakan kapasitas terpasang, bukan kapasitas maksimal upgrade.',
    isRubric: false,
    isSubcriteriaComposite: false
  },
  {
    id: 'ssd',
    name: 'Kapasitas SSD',
    code: 'C4',
    type: 'benefit',
    defaultWeight: 10,
    unit: 'GB',
    description:
      'Kapasitas SSD bawaan pabrik dalam GB (Benefit). Tidak menghitung HDD, eMMC, atau kapasitas upgrade yang belum terpasang.',
    isRubric: false,
    isSubcriteriaComposite: false
  },
  {
    id: 'batteryMah',
    name: 'Kapasitas Baterai',
    code: 'C5',
    type: 'benefit',
    defaultWeight: 15,
    unit: 'mAh',
    description:
      'Kapasitas baterai dalam mAh sesuai spesifikasi resmi produsen (Benefit). Jika spesifikasi mAh tidak tersedia dari produsen, alternatif ditandai data belum lengkap dan tidak ikut perhitungan.',
    isRubric: false,
    isSubcriteriaComposite: false,
    dataNote:
      'Simpan tegangan baterai (V) dan energi (Wh) sebagai metadata pendukung. mAh tidak sepenuhnya menggambarkan energi tanpa informasi tegangan — keterbatasan ini didokumentasikan dalam metodologi.'
  },
  {
    id: 'weight',
    name: 'Berat Laptop',
    code: 'C6',
    type: 'cost',
    defaultWeight: 5,
    unit: 'kg',
    description:
      'Berat unit laptop saja dalam kg (Cost). Tidak termasuk adaptor atau kemasan. Semakin ringan, semakin tinggi preferensinya.',
    isRubric: false,
    isSubcriteriaComposite: false
  },
  {
    id: 'displayScore',
    name: 'Kualitas Layar',
    code: 'C7',
    type: 'benefit',
    defaultWeight: 15,
    unit: 'Skala 1–5 (rata-rata 3 subkriteria)',
    description:
      'Nilai C7 = (Skor Resolusi + Skor Panel + Skor Kecerahan) / 3. Jika salah satu subkriteria belum tersedia, C7 dianggap belum lengkap.',
    isRubric: true,
    isSubcriteriaComposite: true,
    subcriteria: {
      resolution: {
        name: 'Resolusi Layar',
        rubric: [
          { score: 1, label: 'Di bawah 1280×720', detail: '< 1280×720' },
          { score: 2, label: '1280×720 – 1919×1079', detail: '1280×720 s.d. di bawah 1920×1080' },
          { score: 3, label: '1920×1080 – 2559×1439', detail: '1920×1080 s.d. di bawah 2560×1440' },
          { score: 4, label: '2560×1440 – 3839×2159', detail: '2560×1440 s.d. di bawah 3840×2160' },
          { score: 5, label: '3840×2160 atau lebih', detail: '3840×2160 (4K) atau lebih' }
        ]
      },
      panel: {
        name: 'Jenis Panel',
        rubric: [
          { score: 1, label: 'TN', detail: 'Twisted Nematic (sudut pandang sempit)' },
          { score: 2, label: 'VA', detail: 'Vertical Alignment' },
          { score: 3, label: 'IPS Standar', detail: 'IPS tanpa keterangan cakupan sRGB' },
          { score: 4, label: 'IPS ≥90% sRGB', detail: 'IPS dengan cakupan warna minimal 90% sRGB' },
          { score: 5, label: 'OLED', detail: 'OLED (kontras sempurna, warna akurat)' }
        ]
      },
      brightness: {
        name: 'Kecerahan Layar',
        rubric: [
          { score: 1, label: 'Di bawah 200 nit', detail: '< 200 nit' },
          { score: 2, label: '200–249 nit', detail: '200–249 nit' },
          { score: 3, label: '250–299 nit', detail: '250–299 nit' },
          { score: 4, label: '300–399 nit', detail: '300–399 nit' },
          { score: 5, label: '400 nit atau lebih', detail: '≥ 400 nit' }
        ]
      }
    },
    compositeFormula: 'C7 = (Skor Resolusi + Skor Panel + Skor Kecerahan) / 3'
  }
];

/**
 * Total bobot target — HARUS tepat 100
 * Tidak ada normalisasi otomatis
 */
export const TOTAL_WEIGHT_TARGET = 100;

/**
 * Ambil bobot default dari definisi kriteria
 */
export function getDefaultWeights() {
  const weights = {};
  CRITERIA_DEFINITIONS.forEach(c => {
    weights[c.id] = c.defaultWeight;
  });
  return weights;
}
/**
 * Konversi otomatis teks resolusi layar (misal "1920x1080" atau "1920×1080") ke skor 1–5
 */
export function calculateResolutionScore(resolutionText) {
  if (!resolutionText) return null;
  const match = String(resolutionText).match(/(\d{3,4})\s*[x×*]\s*(\d{3,4})/i);
  if (!match) return null;
  const width = Number(match[1]);
  const height = Number(match[2]);
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return null;
  if (width >= 3840 && height >= 2160) return 5;
  if (width >= 2560 && height >= 1440) return 4;
  if (width >= 1920 && height >= 1080) return 3;
  if (width >= 1280 && height >= 720) return 2;
  return 1;
}

/**
 * Konversi otomatis jenis panel & cakupan warna ke skor 1–5
 */
export function calculatePanelScore(panelText, colorCoverageText = '') {
  if (!panelText) return null;
  const panel = String(panelText).trim().toUpperCase();
  const color = String(colorCoverageText || '').trim().toUpperCase();
  if (!panel) return null;
  if (panel.includes('OLED') || panel.includes('AMOLED')) return 5;
  if (panel.includes('IPS')) {
    const srgbMatch = color.match(/(\d+(?:\.\d+)?)\s*%?\s*SRGB/i);
    if (srgbMatch && Number(srgbMatch[1]) >= 90) return 4;
    return 3;
  }
  if (panel.includes('VA')) return 2;
  if (panel.includes('TN')) return 1;
  return null;
}

/**
 * Konversi otomatis kecerahan layar (nit) ke skor 1–5
 */
export function calculateBrightnessScore(brightnessValue) {
  if (brightnessValue === '' || brightnessValue == null) return null;
  const nit = Number(brightnessValue);
  if (!Number.isFinite(nit) || nit <= 0) return null;
  if (nit >= 400) return 5;
  if (nit >= 300) return 4;
  if (nit >= 250) return 3;
  if (nit >= 200) return 2;
  return 1;
}

/**
 * Hitung skor C7 dari tiga subkriteria
 * Mengembalikan null jika ada subkriteria yang belum diisi
 */
export function calculateDisplayScore(resolutionScore, panelScore, brightnessScore) {
  if (
    resolutionScore == null || panelScore == null || brightnessScore == null ||
    !Number.isFinite(resolutionScore) || !Number.isFinite(panelScore) || !Number.isFinite(brightnessScore)
  ) {
    return null; // Data belum lengkap
  }
  return (resolutionScore + panelScore + brightnessScore) / 3;
}

/**
 * Hitung skor C2 prosesor berdasarkan nilai benchmark PassMark
 * Mengembalikan null jika benchmark tidak valid
 */
export function calculateProcessorScore(benchmarkValue) {
  const v = Number(benchmarkValue);
  if (!Number.isFinite(v) || v <= 0) return null;
  if (v < 5000)  return 1;
  if (v < 7000)  return 2;
  if (v < 10000) return 3;
  if (v < 15000) return 4;
  return 5;
}

/**
 * Periksa apakah alternatif memiliki nilai valid untuk seluruh kriteria SAW:
 * - Semua 7 nilai kriteria lengkap dan valid
 */
export function isEligibleForResearch(laptop) {
  if (!laptop) return false;
  const criteriaFields = ['price', 'processorScore', 'ram', 'ssd', 'batteryMah', 'weight', 'displayScore'];
  for (const field of criteriaFields) {
    const val = laptop[field];
    if (val == null || !Number.isFinite(Number(val)) || Number(val) <= 0) return false;
  }
  if (Number(laptop.processorScore) > 5 || Number(laptop.displayScore) > 5) return false;
  return true;
}
