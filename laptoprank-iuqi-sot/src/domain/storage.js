/**
 * Modul Penyimpanan Lokal — LaptopRank IUQI
 *
 * Mengelola:
 * 1. Bobot resmi kriteria (localStorage)
 * 2. Sesi admin (sessionStorage)
 * 3. Riwayat bobot (localStorage)
 *
 * Saat Supabase terhubung, data akan disinkronkan ke cloud.
 * Saat offline/belum dikonfigurasi, localStorage menjadi fallback.
 */

import { CRITERIA_DEFINITIONS, getDefaultWeights, TOTAL_WEIGHT_TARGET } from './criteria.js';
import { validateAlternatives, validateWeights } from './validation.js';
import { getAllLaptops } from '../data/mockData.js';

// ─── Kunci penyimpanan ────────────────────────────────────────────
export const STORAGE_KEY_OFFICIAL_WEIGHTS = 'laptoprank_official_weights_v2';
export const STORAGE_KEY_WEIGHT_HISTORY = 'laptoprank_weight_history_v2';
export const STORAGE_KEY_ALTERNATIVES = 'laptoprank_alternatives_v1';
export const SESSION_KEY_ADMIN = 'laptoprank_admin_session';

// ─── Helper ──────────────────────────────────────────────────────
function getLocalStorage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) return globalThis.localStorage;
  } catch (_) { /* ignore */ }
  return null;
}

function getSessionStorage() {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) return window.sessionStorage;
  } catch (_) { /* ignore */ }
  return null;
}

/** Load local alternatives, falling back to the approved illustrative data. */
export function loadLaptopAlternatives() {
  const storage = getLocalStorage();
  if (!storage) return getAllLaptops();

  try {
    const raw = storage.getItem(STORAGE_KEY_ALTERNATIVES);
    if (!raw) return getAllLaptops();
    const parsed = JSON.parse(raw);
    // Array kosong artinya admin memang menghapus semua data — hormati itu.
    if (Array.isArray(parsed) && parsed.length === 0) return [];
    const validation = validateAlternatives(parsed, CRITERIA_DEFINITIONS);
    if (validation.isValid) return parsed;
    console.warn('Data laptop lokal tidak valid; memakai data ilustratif awal:', validation.errors);
  } catch (error) {
    console.warn('Data laptop lokal tidak dapat dibaca; memakai data ilustratif awal.', error);
  }
  return getAllLaptops();
}

/** Persist alternatives edited in the local admin workspace. */
export function saveLaptopAlternatives(alternatives) {
  const storage = getLocalStorage();
  if (!storage) return { success: false, error: 'Penyimpanan browser tidak tersedia.' };
  if (!Array.isArray(alternatives)) return { success: false, error: 'Data laptop harus berupa array.' };
  if (alternatives.length > 0) {
    const validation = validateAlternatives(alternatives, CRITERIA_DEFINITIONS);
    if (!validation.isValid) return { success: false, error: validation.errors.join(' ') };
  }
  try {
    storage.setItem(STORAGE_KEY_ALTERNATIVES, JSON.stringify(alternatives));
    return { success: true };
  } catch (error) {
    return { success: false, error: `Gagal menyimpan data di browser: ${error.message}` };
  }
}

// ═══════════════════════════════════════════════════════════════════
// BOBOT RESMI
// ═══════════════════════════════════════════════════════════════════

/**
 * Muat bobot resmi dari localStorage.
 * Fallback ke default jika tidak ada atau rusak.
 */
export function loadOfficialWeights() {
  const storage = getLocalStorage();
  if (!storage) {
    return {
      weights: getDefaultWeights(), source: 'default', isCustom: false,
      message: 'Penyimpanan lokal tidak tersedia, menggunakan bobot default.'
    };
  }

  try {
    const raw = storage.getItem(STORAGE_KEY_OFFICIAL_WEIGHTS);
    if (!raw) {
      return {
        weights: getDefaultWeights(), source: 'default', isCustom: false,
        message: 'Menggunakan bobot konfigurasi bawaan sistem.'
      };
    }

    const parsed = JSON.parse(raw);
    const validation = validateWeights(parsed, CRITERIA_DEFINITIONS, TOTAL_WEIGHT_TARGET);

    if (!validation.isValid) {
      console.warn('Bobot tersimpan tidak valid:', validation.errors);
      return {
        weights: getDefaultWeights(), source: 'fallback', isCustom: false,
        message: 'Data bobot tersimpan tidak valid. Sistem memulihkan bobot bawaan.'
      };
    }

    const safeWeights = {};
    CRITERIA_DEFINITIONS.forEach(c => { safeWeights[c.id] = Number(parsed[c.id]); });

    return {
      weights: safeWeights, source: 'localStorage', isCustom: true,
      warnings: validation.warnings ?? [],
      message: 'Bobot resmi dimuat dari konfigurasi tersimpan.'
    };

  } catch (err) {
    console.error('Gagal membaca bobot dari localStorage:', err);
    return {
      weights: getDefaultWeights(), source: 'fallback_error', isCustom: false,
      message: 'Gagal membaca penyimpanan lokal. Menggunakan bobot bawaan.'
    };
  }
}

/**
 * Simpan bobot resmi ke localStorage.
 * Hanya disimpan jika total tepat 100%.
 */
export function saveOfficialWeights(weights, changedBy = 'admin') {
  const storage = getLocalStorage();
  if (!storage) {
    return { success: false, error: 'localStorage tidak tersedia.' };
  }

  const validation = validateWeights(weights, CRITERIA_DEFINITIONS, TOTAL_WEIGHT_TARGET);
  if (!validation.isValid) {
    return { success: false, error: validation.errors.join(' | ') };
  }

  try {
    const cleanWeights = {};
    CRITERIA_DEFINITIONS.forEach(c => { cleanWeights[c.id] = Number(weights[c.id]); });

    storage.setItem(STORAGE_KEY_OFFICIAL_WEIGHTS, JSON.stringify(cleanWeights));

    // Simpan ke riwayat
    appendWeightHistory(cleanWeights, changedBy);

    return { success: true, weights: cleanWeights, warnings: validation.warnings ?? [] };
  } catch (err) {
    return { success: false, error: 'Gagal menulis ke localStorage: ' + err.message };
  }
}

/**
 * Reset bobot ke default dan hapus dari localStorage.
 */
export function resetOfficialWeights() {
  const storage = getLocalStorage();
  if (storage) {
    try { storage.removeItem(STORAGE_KEY_OFFICIAL_WEIGHTS); } catch (_) { /* ignore */ }
  }
  return getDefaultWeights();
}

// ═══════════════════════════════════════════════════════════════════
// RIWAYAT BOBOT
// ═══════════════════════════════════════════════════════════════════

function appendWeightHistory(weights, changedBy = 'admin') {
  const storage = getLocalStorage();
  if (!storage) return;

  try {
    const raw = storage.getItem(STORAGE_KEY_WEIGHT_HISTORY);
    const history = raw ? JSON.parse(raw) : [];

    history.unshift({
      weights: { ...weights },
      changedBy,
      changedAt: new Date().toISOString()
    });

    // Simpan maksimal 20 entri terakhir
    const trimmed = history.slice(0, 20);
    storage.setItem(STORAGE_KEY_WEIGHT_HISTORY, JSON.stringify(trimmed));
  } catch (_) { /* ignore */ }
}

export function loadWeightHistory() {
  const storage = getLocalStorage();
  if (!storage) return [];

  try {
    const raw = storage.getItem(STORAGE_KEY_WEIGHT_HISTORY);
    return raw ? JSON.parse(raw) : [];
  } catch (_) {
    return [];
  }
}

// ═══════════════════════════════════════════════════════════════════
// SESI ADMIN (sessionStorage — hapus saat tab/browser ditutup)
// ═══════════════════════════════════════════════════════════════════

/**
 * Simpan sesi admin ke sessionStorage.
 * Catatan: saat Supabase aktif, token JWT dikelola oleh supabase-js.
 * Fungsi ini digunakan sebagai fallback mode lokal (tanpa Supabase).
 */
export function saveAdminSession(adminData) {
  const ss = getSessionStorage();
  if (!ss) return false;
  try {
    ss.setItem(SESSION_KEY_ADMIN, JSON.stringify({
      ...adminData,
      loginAt: new Date().toISOString()
    }));
    return true;
  } catch (_) {
    return false;
  }
}

/**
 * Baca sesi admin dari sessionStorage.
 */
export function loadAdminSession() {
  const ss = getSessionStorage();
  if (!ss) return null;
  try {
    const raw = ss.getItem(SESSION_KEY_ADMIN);
    return raw ? JSON.parse(raw) : null;
  } catch (_) {
    return null;
  }
}

/**
 * Hapus sesi admin (logout).
 */
export function clearAdminSession() {
  const ss = getSessionStorage();
  if (ss) {
    try { ss.removeItem(SESSION_KEY_ADMIN); } catch (_) { /* ignore */ }
  }
}

/**
 * Cek apakah admin sedang login (local session mode).
 */
export function isAdminLoggedIn() {
  const session = loadAdminSession();
  return session !== null && !!session.loginAt;
}
