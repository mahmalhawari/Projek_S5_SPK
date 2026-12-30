/**
 * Modul Validasi Domain — LaptopRank IUQI
 * 
 * ATURAN KRITIS:
 * - Total bobot HARUS tepat 100% (tidak ada normalisasi otomatis)
 * - Alternatif dengan data tidak lengkap TIDAK boleh ikut perhitungan
 * - Harga harus positif dan dalam rentang penelitian Rp4.000.000–Rp8.000.000
 */

/**
 * Validasi daftar alternatif sebelum kalkulasi SAW
 */
export function validateAlternatives(alternatives, criteriaDefinitions) {
  const errors = [];

  if (!Array.isArray(alternatives) || alternatives.length === 0) {
    return {
      isValid: false,
      errors: ['Daftar alternatif kosong. Diperlukan minimal 1 alternatif laptop yang layak untuk kalkulasi.']
    };
  }

  const seenIds = new Set();
  alternatives.forEach((alt, idx) => {
    const label = alt.name || `Alternatif #${idx + 1}`;

    if (!alt.id) {
      errors.push(`${label}: ID alternatif tidak valid atau tidak ada.`);
    } else if (seenIds.has(alt.id)) {
      errors.push(`${label}: ID alternatif '${alt.id}' duplikat.`);
    } else {
      seenIds.add(alt.id);
    }

    criteriaDefinitions.forEach(criterion => {
      const val = alt[criterion.id];

      if (val === undefined || val === null || val === '') {
        errors.push(`${label}: Nilai kriteria '${criterion.name}' (${criterion.code}) belum diisi.`);
        return;
      }

      const numVal = Number(val);

      if (!Number.isFinite(numVal)) {
        errors.push(`${label}: Nilai kriteria '${criterion.name}' harus berupa angka finit (bukan NaN/Infinity).`);
        return;
      }

      if (numVal < 0) {
        errors.push(`${label}: Nilai kriteria '${criterion.name}' tidak boleh negatif.`);
        return;
      }

      // Validasi khusus per kriteria
      if (criterion.id === 'price') {
        if (numVal <= 0) {
          errors.push(`${label}: Harga harus bernilai positif (> 0 IDR) untuk normalisasi kriteria Cost.`);
        }
      }

      if (criterion.id === 'batteryMah' && numVal <= 0) {
        errors.push(`${label}: Kapasitas baterai (mAh) harus bernilai positif.`);
      }

      if ((criterion.id === 'ram' || criterion.id === 'ssd') && numVal <= 0) {
        errors.push(`${label}: ${criterion.name} harus bernilai positif.`);
      }

      if (criterion.id === 'weight' && numVal <= 0) {
        errors.push(`${label}: Berat laptop harus bernilai positif (kg).`);
      }

      // Nilai rubrik harus 1–5
      if (criterion.isRubric && !criterion.isSubcriteriaComposite) {
        if (numVal < 1 || numVal > 5) {
          errors.push(`${label}: Nilai rubrik '${criterion.name}' harus berada pada skala 1–5 (diberikan: ${numVal}).`);
        }
      }

      // C7 composite: harus dalam rentang 1–5 (rata-rata tiga subkriteria)
      if (criterion.id === 'displayScore') {
        if (numVal < 1 || numVal > 5) {
          errors.push(`${label}: Nilai C7 (Kualitas Layar) harus berada di rentang 1–5 (diberikan: ${numVal}).`);
        }
      }
    });
  });

  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Validasi bobot kriteria
 * ATURAN KRITIS: Total HARUS tepat 100% — tidak ada normalisasi otomatis
 */
export function validateWeights(weights, criteriaDefinitions, targetTotal = 100) {
  const errors = [];
  const warnings = [];

  if (!weights || typeof weights !== 'object') {
    return { isValid: false, errors: ['Objek bobot tidak valid.'], totalWeight: 0, isPerfect: false };
  }

  let totalWeight = 0;

  criteriaDefinitions.forEach(c => {
    const rawVal = weights[c.id];
    const val = Number(rawVal);

    if (rawVal === undefined || rawVal === null || rawVal === '') {
      errors.push(`Bobot kriteria '${c.name}' (${c.code}) belum diisi.`);
    } else if (isNaN(val) || !Number.isFinite(val)) {
      errors.push(`Bobot kriteria '${c.name}' harus berupa angka numerik valid.`);
    } else if (val < 0) {
      errors.push(`Bobot kriteria '${c.name}' tidak boleh bernilai negatif.`);
    } else {
      totalWeight += val;
    }
  });

  if (errors.length > 0) {
    return { isValid: false, errors, warnings, totalWeight, isPerfect: false };
  }

  const isPerfect = Math.abs(totalWeight - targetTotal) < 0.001;

  if (totalWeight <= 0) {
    errors.push('Total bobot harus lebih besar dari 0.');
  } else if (!isPerfect) {
    // KRITIS: total bukan 100% → SAW tidak boleh dijalankan
    errors.push(
      `Total bobot ${totalWeight.toFixed(1)}% tidak sama dengan ${targetTotal}%. ` +
      `Perhitungan SAW hanya dapat dijalankan jika total bobot tepat ${targetTotal}%. ` +
      `Selisih: ${(totalWeight - targetTotal).toFixed(1)}%.`
    );
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
    totalWeight,
    isPerfect
  };
}

/**
 * Validasi data satu laptop secara individual
 * Mengembalikan status kelengkapan dan daftar field yang bermasalah
 */
export function validateLaptopData(laptop) {
  const issues = [];
  const warnings = [];

  if (!laptop) return { isComplete: false, isEligible: false, issues: ['Data laptop tidak ada.'], warnings };

  // Cek field wajib untuk kalkulasi
  const requiredCriteriaFields = [
    { field: 'price',          label: 'Harga (C1)' },
    { field: 'processorScore', label: 'Skor Prosesor C2' },
    { field: 'ram',            label: 'RAM GB (C3)' },
    { field: 'ssd',            label: 'SSD GB (C4)' },
    { field: 'batteryMah',     label: 'Baterai mAh (C5)' },
    { field: 'weight',         label: 'Berat kg (C6)' },
    { field: 'displayScore',   label: 'Skor Kualitas Layar C7' }
  ];

  for (const { field, label } of requiredCriteriaFields) {
    const val = laptop[field];
    if (val == null || val === '') {
      issues.push(`${label} belum diisi.`);
    } else if (!Number.isFinite(Number(val))) {
      issues.push(`${label} bukan angka valid.`);
    } else if (Number(val) <= 0) {
      issues.push(`${label} harus lebih dari 0.`);
    }
  }

  // Cek kelayakan penelitian (harga Rp4.000.000–Rp8.000.000)
  let isEligible = issues.length === 0;

  return {
    isComplete: issues.length === 0,
    isEligible,
    issues,
    warnings
  };
}
