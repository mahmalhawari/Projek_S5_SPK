/**
 * Klien REST API Terpusat — LaptopRank IUQI
 *
 * Menghubungkan frontend React + Vite ke backend terpisah di VITE_API_BASE_URL
 * (default: http://localhost:3000/api/v1).
 *
 * Kontrak pengembalian fungsi endpoint: `{ data, error }` (aman tanpa throw)
 * sehingga komponen dan blackbox test dapat menangani loading/error secara konsisten.
 */

const DEFAULT_API_BASE_URL = 'http://localhost:3000/api/v1';

export const BASE_URL = (
  import.meta.env?.VITE_API_BASE_URL || DEFAULT_API_BASE_URL
).replace(/\/+$/, '');

export const API_BASE_URL = BASE_URL;

export const AUTH_TOKEN_KEY = 'laptoprank_auth_token';
export const AUTH_USER_KEY = 'laptoprank_admin_user';

export class ApiError extends Error {
  constructor(message, { status = 0, code = 'UNKNOWN_ERROR', details = [] } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function getStorage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) return globalThis.localStorage;
  } catch (_) {
    /* ignore */
  }
  return null;
}

// ═════════════════════════════════════════════════════════════════════
// TOKEN HELPERS (localStorage)
// ═════════════════════════════════════════════════════════════════════

export function saveToken(token) {
  const storage = getStorage();
  if (!storage) return false;
  try {
    if (token) {
      storage.setItem(AUTH_TOKEN_KEY, String(token));
    } else {
      storage.removeItem(AUTH_TOKEN_KEY);
    }
    return true;
  } catch (_) {
    return false;
  }
}

export function loadToken() {
  const storage = getStorage();
  if (!storage) return null;
  try {
    return storage.getItem(AUTH_TOKEN_KEY) || null;
  } catch (_) {
    return null;
  }
}

export function clearToken() {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.removeItem(AUTH_TOKEN_KEY);
  } catch (_) {
    /* ignore */
  }
}

export const getAuthToken = loadToken;
export const setAuthToken = saveToken;

export function getStoredAdminUser() {
  const storage = getStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(AUTH_USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (_) {
    return null;
  }
}

export function setStoredAdminUser(user) {
  const storage = getStorage();
  if (!storage) return false;
  try {
    if (user) {
      storage.setItem(AUTH_USER_KEY, JSON.stringify(user));
    } else {
      storage.removeItem(AUTH_USER_KEY);
    }
    return true;
  } catch (_) {
    return false;
  }
}

export function clearAuthSession() {
  clearToken();
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.removeItem(AUTH_USER_KEY);
  } catch (_) {
    /* ignore */
  }
}

function buildQueryString(params = {}) {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '' && value !== 'all') {
      searchParams.set(key, String(value));
    }
  });
  const qs = searchParams.toString();
  return qs ? `?${qs}` : '';
}

function extractErrorMessage(payload, status) {
  const apiError = payload?.error;
  const details = Array.isArray(apiError?.details) ? apiError.details : [];
  const detailText = details
    .map(d => (typeof d === 'string' ? d : d?.message))
    .filter(Boolean)
    .join(' ');

  if (apiError?.message && detailText) {
    return `${apiError.message} (${detailText})`;
  }
  if (apiError?.message) return apiError.message;
  if (payload?.message) return payload.message;
  if (status === 401) return 'Sesi login tidak valid atau telah berakhir. Silakan masuk kembali.';
  if (status === 403) return 'Anda tidak memiliki hak akses admin untuk tindakan ini.';
  if (status === 404) return 'Data yang diminta tidak ditemukan di server.';
  if (status === 409) return 'Terjadi konflik data (misalnya SKU sudah terdaftar).';
  if (status === 422) return 'Data yang dikirim tidak lolos validasi server.';
  if (status === 429) return 'Terlalu banyak percobaan. Silakan tunggu sebentar lalu coba lagi.';
  if (status >= 500) return 'Terjadi kesalahan pada server backend. Periksa koneksi database MySQL.';
  return `Permintaan ke server gagal (HTTP ${status}).`;
}

/**
 * Wrapper fetch terpusat ke API backend. Melempar ApiError jika gagal.
 */
export async function apiRequest(path, options = {}) {
  const {
    method = 'GET',
    body,
    headers = {},
    query,
    includeAuth = true,
    signal
  } = options;

  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${BASE_URL}${cleanPath}${buildQueryString(query)}`;

  const requestHeaders = {
    Accept: 'application/json',
    ...headers
  };

  if (body !== undefined && !(body instanceof FormData)) {
    requestHeaders['Content-Type'] = 'application/json';
  }

  if (includeAuth) {
    const token = loadToken();
    if (token) {
      requestHeaders.Authorization = `Bearer ${token}`;
    }
  }

  let response;
  try {
    response = await fetch(url, {
      method,
      headers: requestHeaders,
      body: body === undefined ? undefined : (body instanceof FormData ? body : JSON.stringify(body)),
      signal
    });
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    throw new ApiError(
      `Tidak dapat terhubung ke server backend (${BASE_URL}). Pastikan backend aktif dan CORS mengizinkan origin frontend.`,
      { status: 0, code: 'NETWORK_ERROR' }
    );
  }

  if (response.status === 204) {
    return { data: null, meta: null };
  }

  const contentType = response.headers?.get?.('content-type') || '';
  let payload = null;
  if (contentType.includes('application/json') || typeof response.json === 'function') {
    try {
      payload = await response.json();
    } catch (_) {
      payload = null;
    }
  }
  if (payload === null && typeof response.text === 'function') {
    const text = await response.text().catch(() => '');
    if (text) {
      try {
        payload = JSON.parse(text);
      } catch (_) {
        payload = { message: text };
      }
    }
  }

  if (!response.ok) {
    const message = extractErrorMessage(payload, response.status);
    const code = payload?.error?.code || (response.status === 401 ? 'UNAUTHENTICATED' : 'HTTP_ERROR');
    const details = Array.isArray(payload?.error?.details) ? payload.error.details : [];

    if (response.status === 401 && cleanPath !== '/auth/login' && typeof window !== 'undefined') {
      clearAuthSession();
      window.dispatchEvent(new CustomEvent('laptoprank:unauthorized'));
    }

    throw new ApiError(message, { status: response.status, code, details });
  }

  if (payload && typeof payload === 'object' && 'data' in payload) {
    return { data: payload.data, meta: payload.meta ?? null };
  }
  return { data: payload, meta: null };
}

// ═════════════════════════════════════════════════════════════════════
// ENDPOINT PUBLIK (mengembalikan { data, error })
// ═════════════════════════════════════════════════════════════════════

export async function checkApiHealth() {
  try {
    const response = await fetch(`${BASE_URL}/health`, {
      method: 'GET',
      headers: { Accept: 'application/json' }
    });
    return Boolean(response?.ok);
  } catch (_) {
    return false;
  }
}

export const checkHealth = checkApiHealth;

export async function fetchLaptops(params = {}) {
  try {
    const query = Object.keys(params).length > 0 ? { pageSize: 100, ...params } : undefined;
    const res = await apiRequest('/laptops', { query });
    const items = Array.isArray(res.data) ? res.data : (res.data?.items ?? []);
    return { data: items, meta: res.meta ?? null, error: null };
  } catch (err) {
    return { data: [], meta: null, error: err?.message || 'Gagal memuat daftar laptop dari backend.' };
  }
}

export async function fetchLaptopById(id) {
  try {
    const res = await apiRequest(`/laptops/${encodeURIComponent(id)}`);
    return { data: res.data ?? null, error: null };
  } catch (err) {
    return { data: null, error: err?.message || 'Gagal memuat detail laptop dari backend.' };
  }
}

export async function fetchCriteria() {
  try {
    const res = await apiRequest('/criteria');
    const items = Array.isArray(res.data) ? res.data : (res.data?.criteria ?? []);
    return { data: items, error: null };
  } catch (err) {
    return { data: null, error: err?.message || 'Gagal memuat kriteria dari backend.' };
  }
}

export async function fetchWeights() {
  try {
    const res = await apiRequest('/weights');
    const payload = res.data;
    const weightsObj =
      payload && typeof payload === 'object' && payload.weights && typeof payload.weights === 'object'
        ? payload.weights
        : payload;
    return {
      data: weightsObj ?? null,
      totalWeight: payload?.totalWeight ?? null,
      error: null
    };
  } catch (err) {
    return { data: null, totalWeight: null, error: err?.message || 'Gagal memuat bobot dari backend.' };
  }
}

export async function fetchRanking() {
  try {
    const res = await apiRequest('/rankings');
    const payload = res.data;
    const rankingsArray = Array.isArray(payload)
      ? payload
      : Array.isArray(payload?.rankings)
        ? payload.rankings
        : [];
    return {
      data: rankingsArray,
      raw: payload && !Array.isArray(payload) ? payload : { rankings: rankingsArray },
      error: null
    };
  } catch (err) {
    return { data: null, raw: null, error: err?.message || 'Gagal memuat pemeringkatan dari backend.' };
  }
}

export const fetchRankings = fetchRanking;

// ═════════════════════════════════════════════════════════════════════
// AUTENTIKASI & ENDPOINT ADMIN (mengembalikan { data, error })
// ═════════════════════════════════════════════════════════════════════

export async function loginAdmin(emailOrCredentials, maybePassword) {
  const credentials =
    typeof emailOrCredentials === 'object' && emailOrCredentials !== null
      ? emailOrCredentials
      : { email: emailOrCredentials, password: maybePassword };

  try {
    const res = await apiRequest('/auth/login', {
      method: 'POST',
      body: credentials,
      includeAuth: false
    });

    const payload = res.data || {};
    const token = payload.accessToken || payload.token || payload.access_token;
    const user =
      payload.admin ||
      payload.user ||
      (payload.email
        ? { id: payload.id, email: payload.email, name: payload.name || 'Administrator', role: payload.role || 'admin' }
        : null);

    if (!token) {
      return {
        data: null,
        error: 'Respons login dari server backend tidak menyertakan access token.'
      };
    }

    saveToken(token);
    if (user) {
      setStoredAdminUser(user);
    }

    return { data: { token, user, raw: payload }, error: null };
  } catch (err) {
    return {
      data: null,
      error: err?.message || 'Login ke backend gagal.'
    };
  }
}

export async function logoutAdmin() {
  clearAuthSession();
  return { data: null, error: null };
}

export async function createLaptop(payload) {
  try {
    const res = await apiRequest('/admin/laptops', {
      method: 'POST',
      body: payload
    });
    return { data: res.data ?? null, error: null };
  } catch (err) {
    return { data: null, error: err?.message || 'Gagal menambahkan laptop ke backend.' };
  }
}

export async function updateLaptop(id, payload) {
  try {
    const res = await apiRequest(`/admin/laptops/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: payload
    });
    return { data: res.data ?? null, error: null };
  } catch (err) {
    return { data: null, error: err?.message || 'Gagal memperbarui laptop di backend.' };
  }
}

export async function deleteLaptop(id) {
  try {
    await apiRequest(`/admin/laptops/${encodeURIComponent(id)}`, {
      method: 'DELETE'
    });
    return { data: true, error: null };
  } catch (err) {
    return { data: null, error: err?.message || 'Gagal menghapus laptop dari backend.' };
  }
}

export async function uploadLaptopImage(id, file) {
  try {
    const body = new FormData();
    body.append('image', file);
    const res = await apiRequest(`/admin/laptops/${encodeURIComponent(id)}/image`, {
      method: 'POST',
      body
    });
    return { data: res.data ?? null, error: null };
  } catch (err) {
    return { data: null, error: err?.message || 'Gagal mengunggah gambar laptop.' };
  }
}

export async function deleteLaptopImage(id) {
  try {
    await apiRequest(`/admin/laptops/${encodeURIComponent(id)}/image`, { method: 'DELETE' });
    return { data: true, error: null };
  } catch (err) {
    return { data: null, error: err?.message || 'Gagal menghapus gambar laptop.' };
  }
}

export function resolveApiAssetUrl(value) {
  if (!value) return '';
  try {
    return new URL(String(value), `${BASE_URL}/`).toString();
  } catch {
    return String(value);
  }
}

export async function updateAdminWeights(weights) {
  try {
    const res = await apiRequest('/admin/weights', {
      method: 'PUT',
      body: { weights }
    });
    const payload = res.data;
    const weightsObj =
      payload && typeof payload === 'object' && payload.weights && typeof payload.weights === 'object'
        ? payload.weights
        : payload;
    return { data: weightsObj ?? null, raw: payload, error: null };
  } catch (err) {
    return { data: null, raw: null, error: err?.message || 'Gagal menyimpan bobot ke backend.' };
  }
}

export async function fetchAdminCalculationCurrent() {
  try {
    const res = await apiRequest('/admin/calculations/current');
    return { data: res.data ?? null, error: null };
  } catch (err) {
    return { data: null, error: err?.message || 'Gagal memuat matriks perhitungan admin.' };
  }
}

export const api = {
  BASE_URL,
  API_BASE_URL,
  saveToken,
  loadToken,
  clearToken,
  getAuthToken,
  setAuthToken,
  getStoredAdminUser,
  setStoredAdminUser,
  clearAuthSession,
  checkApiHealth,
  checkHealth,
  fetchLaptops,
  fetchLaptopById,
  fetchCriteria,
  fetchWeights,
  fetchRanking,
  fetchRankings,
  loginAdmin,
  logoutAdmin,
  createLaptop,
  updateLaptop,
  deleteLaptop,
  uploadLaptopImage,
  deleteLaptopImage,
  resolveApiAssetUrl,
  updateAdminWeights,
  fetchAdminCalculationCurrent
};

export default api;
