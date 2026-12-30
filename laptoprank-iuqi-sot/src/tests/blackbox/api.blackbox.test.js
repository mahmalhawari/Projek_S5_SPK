/**
 * Blackbox Tests — Lapisan API (`src/services/api.js`)
 * LaptopRank IUQI
 *
 * Strategi:
 * - Semua pengujian dilakukan dari antarmuka publik (blackbox) —
 *   tidak ada akses ke implementasi internal.
 * - `fetch` global di-mock per kelompok; localStorage diganti MockStorage
 *   yang di-reset setiap `beforeEach`.
 * - `import.meta.env` tidak tersedia di Vitest/Node; BASE_URL akan memakai
 *   nilai fallback `'http://localhost:3000/api/v1'` yang didefinisikan di api.js.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  saveToken,
  loadToken,
  clearToken,
  loginAdmin,
  logoutAdmin,
  fetchLaptops,
  fetchWeights,
  fetchRanking,
  checkApiHealth,
  BASE_URL,
} from '../../services/api.js';

// ─── MockStorage ─────────────────────────────────────────────────────────────
// Menggantikan localStorage global agar test tidak bergantung pada DOM nyata.

class MockStorage {
  constructor() { this.store = {}; }
  getItem(k) {
    return Object.prototype.hasOwnProperty.call(this.store, k) ? this.store[k] : null;
  }
  setItem(k, v) { this.store[k] = String(v); }
  removeItem(k) { delete this.store[k]; }
  clear() { this.store = {}; }
}

// ─── Helper mock fetch ────────────────────────────────────────────────────────
// Membuat mock fetch yang mengembalikan respons JSON dengan status tertentu.

function mockFetch(status, body) {
  globalThis.fetch = vi.fn().mockResolvedValue({
    status,
    ok: status >= 200 && status < 300,
    headers: { get: () => 'application/json' },
    json: async () => body,
    text: async () => JSON.stringify(body),
  });
}

// ─── Reset state setiap test ──────────────────────────────────────────────────

beforeEach(() => {
  // Pasang MockStorage baru agar tidak ada state antar test
  globalThis.localStorage = new MockStorage();
  // Reset mock fetch agar tidak ada kebocoran antar kelompok
  globalThis.fetch = vi.fn();
});

// =============================================================================
// Kelompok 1 — Token helpers
// =============================================================================

describe('Token helpers (localStorage)', () => {
  it('saveToken menyimpan token ke localStorage', () => {
    saveToken('tok-abc');
    expect(globalThis.localStorage.getItem('laptoprank_auth_token')).toBe('tok-abc');
  });

  it('loadToken mengembalikan nilai yang tersimpan', () => {
    saveToken('tok-xyz');
    expect(loadToken()).toBe('tok-xyz');
  });

  it('clearToken menghapus token dari localStorage', () => {
    saveToken('tok-akan-dihapus');
    clearToken();
    expect(globalThis.localStorage.getItem('laptoprank_auth_token')).toBeNull();
  });

  it('loadToken mengembalikan null jika belum ada token', () => {
    // localStorage sudah bersih dari beforeEach
    expect(loadToken()).toBeNull();
  });
});

// =============================================================================
// Kelompok 2 — loginAdmin
// =============================================================================

describe('loginAdmin', () => {
  it('login berhasil: token tersimpan dan data user dikembalikan', async () => {
    // Backend membungkus payload dalam { data: { accessToken, admin } }
    mockFetch(200, {
      data: {
        accessToken: 'tok123',
        admin: { id: '1', email: 'a@b.com', name: 'Admin', role: 'admin' },
      },
    });

    const { data, error } = await loginAdmin('a@b.com', 'pass');

    // Tidak boleh ada error
    expect(error).toBeNull();
    // Token dikembalikan dalam data
    expect(data.token).toBe('tok123');
    // Data user lengkap
    expect(data.user.email).toBe('a@b.com');
    expect(data.user.name).toBe('Admin');
    expect(data.user.role).toBe('admin');
    // Token harus tersimpan di localStorage
    expect(loadToken()).toBe('tok123');
  });

  it('login HTTP 401: data null, error berisi string pesan', async () => {
    mockFetch(401, { error: { message: 'Invalid credentials' } });

    const { data, error } = await loginAdmin('a@b.com', 'salah');

    expect(data).toBeNull();
    expect(typeof error).toBe('string');
    expect(error.length).toBeGreaterThan(0);
  });

  it('login network error (TypeError): error menyebut backend', async () => {
    // Simulasi koneksi gagal
    globalThis.fetch = vi.fn().mockRejectedValue(
      new TypeError('Failed to fetch'),
    );

    const { data, error } = await loginAdmin('a@b.com', 'pass');

    expect(data).toBeNull();
    expect(typeof error).toBe('string');
    // Pesan harus menyebut 'backend' (sesuai implementasi api.js)
    expect(error.toLowerCase()).toContain('backend');
  });

  it('URL yang di-fetch mengandung path /auth/login', async () => {
    mockFetch(200, {
      data: {
        accessToken: 'tok-url-check',
        admin: { id: '2', email: 'x@y.com', name: 'X', role: 'admin' },
      },
    });

    await loginAdmin('x@y.com', 'pass');

    const calledUrl = globalThis.fetch.mock.calls[0][0];
    expect(calledUrl).toContain('/auth/login');
  });
});

// =============================================================================
// Kelompok 3 — logoutAdmin
// =============================================================================

describe('logoutAdmin', () => {
  it('token dihapus setelah logout, loadToken mengembalikan null', async () => {
    // Pastikan ada token sebelum logout
    saveToken('tok-sebelum-logout');
    expect(loadToken()).toBe('tok-sebelum-logout');

    const { data, error } = await logoutAdmin();

    // Token harus hilang
    expect(loadToken()).toBeNull();
    // Fungsi mengembalikan nilai bersih
    expect(data).toBeNull();
    expect(error).toBeNull();
  });

  it('logoutAdmin tidak error meski belum ada token', async () => {
    // localStorage sudah kosong dari beforeEach
    const { error } = await logoutAdmin();
    expect(error).toBeNull();
    expect(loadToken()).toBeNull();
  });
});

// =============================================================================
// Kelompok 4 — fetchLaptops
// =============================================================================

describe('fetchLaptops', () => {
  it('sukses: data adalah array berisi laptop, error null', async () => {
    mockFetch(200, {
      data: [{ id: 'r-01', name: 'X' }],
      meta: { page: 1, pageSize: 10, totalItems: 1, totalPages: 1 },
    });

    const { data, error } = await fetchLaptops();

    expect(error).toBeNull();
    expect(Array.isArray(data)).toBe(true);
    expect(data).toHaveLength(1);
    expect(data[0].id).toBe('r-01');
    expect(data[0].name).toBe('X');
  });

  it('error HTTP 500: data array kosong, error berisi string', async () => {
    mockFetch(500, { error: { message: 'Internal Server Error' } });

    const { data, error } = await fetchLaptops();

    expect(Array.isArray(data)).toBe(true);
    expect(data).toHaveLength(0);
    expect(typeof error).toBe('string');
    expect(error.length).toBeGreaterThan(0);
  });

  it('network error: data array kosong, error berisi string', async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new TypeError('Network down'));

    const { data, error } = await fetchLaptops();

    expect(Array.isArray(data)).toBe(true);
    expect(data).toHaveLength(0);
    expect(typeof error).toBe('string');
  });

  it('BASE_URL digunakan sebagai awalan URL fetch', async () => {
    mockFetch(200, { data: [] });

    await fetchLaptops();

    const calledUrl = globalThis.fetch.mock.calls[0][0];
    expect(calledUrl.startsWith(BASE_URL)).toBe(true);
  });
});

// =============================================================================
// Kelompok 5 — fetchWeights
// =============================================================================

describe('fetchWeights', () => {
  it('sukses: pembungkus berlapis dibuka, objek bobot dikembalikan', async () => {
    mockFetch(200, {
      data: {
        weights: {
          price: 25,
          processorScore: 15,
          ram: 15,
          ssd: 10,
          batteryMah: 15,
          weight: 5,
          displayScore: 15,
        },
        totalWeight: 100,
      },
    });

    const { data, error } = await fetchWeights();

    expect(error).toBeNull();
    // Pembungkus { data: { weights: {...} } } harus dibuka hingga objek bobot langsung
    expect(data.price).toBe(25);
    expect(data.processorScore).toBe(15);
    expect(data.ram).toBe(15);
    expect(data.ssd).toBe(10);
    expect(data.batteryMah).toBe(15);
    expect(data.weight).toBe(5);
    expect(data.displayScore).toBe(15);
  });

  it('error HTTP 404: data null, error berisi string', async () => {
    mockFetch(404, { error: { message: 'Not Found' } });

    const { data, error } = await fetchWeights();

    expect(data).toBeNull();
    expect(typeof error).toBe('string');
  });
});

// =============================================================================
// Kelompok 6 — fetchRanking
// =============================================================================

describe('fetchRanking', () => {
  it('sukses: pembungkus rankings dibuka, array dikembalikan', async () => {
    mockFetch(200, {
      data: {
        weightsUsed: { price: 25 },
        alternativeCount: 2,
        rankings: [
          { id: 'r-01', score: 0.9 },
          { id: 'r-02', score: 0.75 },
        ],
      },
    });

    const { data, error } = await fetchRanking();

    expect(error).toBeNull();
    expect(Array.isArray(data)).toBe(true);
    // Hanya array rankings yang dikembalikan, bukan seluruh objek wrapper
    expect(data).toHaveLength(2);
    expect(data[0].id).toBe('r-01');
    expect(data[0].score).toBe(0.9);
  });

  it('error HTTP 503: data null, error berisi string', async () => {
    mockFetch(503, { error: { message: 'Service Unavailable' } });

    const { data, error } = await fetchRanking();

    expect(data).toBeNull();
    expect(typeof error).toBe('string');
  });

  it('URL fetch mengandung /rankings', async () => {
    mockFetch(200, {
      data: { weightsUsed: {}, alternativeCount: 0, rankings: [] },
    });

    await fetchRanking();

    const calledUrl = globalThis.fetch.mock.calls[0][0];
    expect(calledUrl).toContain('/rankings');
  });
});

// =============================================================================
// Kelompok 7 — checkApiHealth
// =============================================================================

describe('checkApiHealth', () => {
  it('server merespons 200: mengembalikan true', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({ ok: true, status: 200 });

    const result = await checkApiHealth();

    expect(result).toBe(true);
  });

  it('server merespons 503: mengembalikan false', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({ ok: false, status: 503 });

    const result = await checkApiHealth();

    expect(result).toBe(false);
  });

  it('fetch throw (network/timeout): mengembalikan false tanpa melempar error', async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new Error('timeout'));

    const result = await checkApiHealth();

    expect(result).toBe(false);
  });

  it('URL yang di-fetch mengandung /health', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({ ok: true, status: 200 });

    await checkApiHealth();

    const calledUrl = globalThis.fetch.mock.calls[0][0];
    expect(calledUrl).toContain('/health');
  });
});
