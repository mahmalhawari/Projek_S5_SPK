/**
 * usage.js — Keterangan kecocokan penggunaan laptop
 * LaptopRank IUQI
 *
 * Fungsi ini menghasilkan label kegunaan berdasarkan spesifikasi
 * yang sudah ada pada setiap alternatif. Tidak mengubah nilai atau
 * skor kriteria SAW — hanya untuk tampilan informatif.
 *
 * Aturan bersifat ilustratif dan berlabel sebagai estimasi.
 */

/**
 * Kembalikan array tag kegunaan berdasarkan spesifikasi laptop.
 * Semua field bersifat opsional — jika kosong, tag tidak ditampilkan.
 *
 * @param {object} laptop  - Objek laptop dari context
 * @returns {Array<{label: string, icon: string, color: string}>}
 */
export function getUsageTags(laptop) {
  if (!laptop) return [];

  const tags = [];
  const ram          = Number(laptop.ram)          || 0;
  const ssd          = Number(laptop.ssd)          || 0;
  const weight       = Number(laptop.weight)       || 0;
  const batteryMah   = Number(laptop.batteryMah)   || 0;
  const cpuScore     = Number(laptop.processorScore) || 0;
  const displayScore = Number(laptop.displayScore)  || 0;

  // ── Tugas Kuliah (syarat minimum ringan) ─────────────────────
  // RAM ≥ 4 GB dan SSD ≥ 128 GB sudah cukup untuk dokumen/presentasi
  if (ram >= 4 && ssd >= 128) {
    tags.push({ label: 'Tugas Kuliah', icon: 'book', color: 'var(--color-blue-400)' });
  }

  // ── Meeting / Daring ──────────────────────────────────────────
  // Baterai ≥ 4000 mAh dan berat ≤ 2 kg → nyaman untuk kelas online
  if (batteryMah >= 4000 && weight <= 2.0) {
    tags.push({ label: 'Meeting Daring', icon: 'info', color: 'var(--color-cyan-400)' });
  }

  // ── Produktivitas / Office ────────────────────────────────────
  // RAM ≥ 8 GB dan CPU skor ≥ 2 → multitasking ringan
  if (ram >= 8 && cpuScore >= 2) {
    tags.push({ label: 'Produktivitas', icon: 'check', color: 'var(--color-emerald-400)' });
  }

  // ── Editing Ringan (foto/video pendek) ───────────────────────
  // RAM ≥ 16 GB, CPU skor ≥ 4, SSD ≥ 512 GB
  if (ram >= 16 && cpuScore >= 4 && ssd >= 512) {
    tags.push({ label: 'Editing Ringan', icon: 'sparkles', color: 'var(--color-gold)' });
  }

  // ── Portabilitas ──────────────────────────────────────────────
  // Berat ≤ 1.5 kg dan baterai ≥ 5000 mAh
  if (weight <= 1.5 && batteryMah >= 5000) {
    tags.push({ label: 'Portabel', icon: 'laptop', color: 'var(--color-slate-300)' });
  }

  // ── Kualitas Layar Baik ───────────────────────────────────────
  // Skor layar ≥ 3.5 (dari skala 1–5)
  if (displayScore >= 3.5) {
    tags.push({ label: 'Layar Nyaman', icon: 'award', color: 'var(--color-blue-400)' });
  }

  return tags;
}

/**
 * Kembalikan label tipe panel yang lebih deskriptif dari nilai panelScore.
 * Opsional — mengembalikan string kosong jika nilai tidak valid.
 */
export function getPanelLabel(panelScore) {
  const score = Number(panelScore);
  if (!score) return '';
  if (score >= 5) return 'OLED';
  if (score >= 4) return 'IPS ≥90% sRGB';
  if (score >= 3) return 'IPS Standar';
  if (score >= 2) return 'VA';
  return 'TN';
}

/**
 * Kembalikan label resolusi yang lebih deskriptif dari nilai resolutionScore.
 */
export function getResolutionLabel(resolutionScore) {
  const score = Number(resolutionScore);
  if (!score) return '';
  if (score >= 5) return '4K (3840×2160)';
  if (score >= 4) return 'QHD (2560×1440)';
  if (score >= 3) return 'FHD (1920×1080)';
  if (score >= 2) return 'HD (1280×720)';
  return 'Di bawah HD';
}
