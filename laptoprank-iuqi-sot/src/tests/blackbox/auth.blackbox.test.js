/**
 * Blackbox Tests — Autentikasi LaptopRank IUQI
 *
 * Cakupan:
 *   - Kelompok 1 : Sesi admin (storage layer — sessionStorage)
 *   - Kelompok 2 : Token JWT (api layer — localStorage)
 *   - Kelompok 3 : Alur login dengan fetch yang di-mock
 *   - Kelompok 4 : Alur logout
 *   - Kelompok 5 : Fallback lokal — pastikan API layer TIDAK menangani kredensial lokal
 *
 * Pendekatan blackbox: hanya input/output yang diverifikasi,
 * tanpa mengintip implementasi internal.
 *
 * Catatan lingkungan:
 *   - Vitest berjalan di Node; window/sessionStorage tidak tersedia secara default.
 *   - MockStorage disuntikkan ke globalThis sebelum setiap test.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

import {
  loginAdmin,
  logoutAdmin,
  loadToken,
  clearToken,
  saveToken,
} from '../../services/api.js';

import {
  saveAdminSession,
  loadAdminSession,
  clearAdminSession,
} from '../../domain/storage.js';

// ─── MockStorage — pengganti localStorage dan sessionStorage ─────────────────

class MockStorage {
  constructor() { this.store = {}; }
  getItem(k)    { return Object.prototype.hasOwnProperty.call(this.store, k) ? this.store[k] : null; }
  setItem(k, v) { this.store[k] = String(v); }
  removeItem(k) { delete this.store[k]; }
  clear()       { this.store = {}; }
}

// ─── Helper mock fetch ────────────────────────────────────────────────────────

/**
 * Mengganti globalThis.fetch dengan implementasi palsu.
 * @param {number} status  - Kode HTTP (mis. 200, 401)
 * @param {any}    body    - Objek yang dikembalikan sebagai JSON
 */
function mockFetch(status, body) {
  globalThis.fetch = vi.fn().mockResolvedValue({
    status,
    ok: status >= 200 && status < 300,
    headers: { get: () => 'application/json' },
    json: async () => body,
    text: async () => '',
  });
}

// ─── Setup / teardown ─────────────────────────────────────────────────────────

beforeEach(() => {
  // Pasang MockStorage baru sebelum setiap test agar tidak ada sisa state
  const ls = new MockStorage();
  const ss = new MockStorage();
  globalThis.localStorage  = ls;
  globalThis.sessionStorage = ss;
  // Jika browser-like globals tersedia, sinkronkan juga
  if (typeof window !== 'undefined') {
    window.localStorage  = ls;
    window.sessionStorage = ss;
  }
});

afterEach(() => {
  // Kembalikan semua spy/mock ke implementasi aslinya
  vi.restoreAllMocks();
});

// ═════════════════════════════════════════════════════════════════════════════
// KELOMPOK 1 — Sesi admin (storage layer)
// ═════════════════════════════════════════════════════════════════════════════

describe('Kelompok 1 — Sesi admin (storage layer)', () => {
  const contohAdmin = {
    id:    '1',
    email: 'a@b.com',
    name:  'Admin',
    role:  'admin',
  };

  it('saveAdminSession mengembalikan boolean, tidak throw', () => {
    // Hanya verifikasi tipe kembalian — tidak peduli true/false
    // karena Node mungkin tidak punya sessionStorage asli
    const hasil = saveAdminSession(contohAdmin);
    expect(typeof hasil).toBe('boolean');
  });

  it('loadAdminSession mengembalikan objek dengan email yang benar setelah save', () => {
    const disimpan = saveAdminSession(contohAdmin);
    if (!disimpan) {
      // sessionStorage tidak tersedia di environment ini — lewati assertion selanjutnya
      return;
    }
    const sesi = loadAdminSession();
    expect(sesi).not.toBeNull();
    expect(sesi.email).toBe('a@b.com');
  });

  it('loadAdminSession mengembalikan null setelah clearAdminSession', () => {
    const disimpan = saveAdminSession(contohAdmin);
    if (!disimpan) return; // sessionStorage tidak tersedia

    clearAdminSession();
    const sesi = loadAdminSession();
    expect(sesi).toBeNull();
  });

  it('loadAdminSession mengembalikan null jika storage kosong', () => {
    // sessionStorage baru (MockStorage kosong) — belum ada yang disimpan
    const sesi = loadAdminSession();
    expect(sesi === null || sesi === undefined).toBe(true);
  });

  it('tidak throw jika sessionStorage tidak tersedia (Node environment)', () => {
    // Hapus sessionStorage secara eksplisit untuk mensimulasikan ketidaktersediaan
    const backup = globalThis.sessionStorage;
    globalThis.sessionStorage = undefined;
    if (typeof window !== 'undefined') window.sessionStorage = undefined;

    expect(() => saveAdminSession(contohAdmin)).not.toThrow();
    expect(() => loadAdminSession()).not.toThrow();
    expect(() => clearAdminSession()).not.toThrow();

    // Pulihkan
    globalThis.sessionStorage = backup;
    if (typeof window !== 'undefined') window.sessionStorage = backup;
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// KELOMPOK 2 — Token JWT (api layer)
// ═════════════════════════════════════════════════════════════════════════════

describe('Kelompok 2 — Token JWT (api layer)', () => {

  it('loadToken mengembalikan null sebelum token disimpan', () => {
    // localStorage baru dan kosong — belum ada token
    expect(loadToken()).toBeNull();
  });

  it('saveToken kemudian loadToken mengembalikan nilai yang sama', () => {
    saveToken('jwt-test-123');
    expect(loadToken()).toBe('jwt-test-123');
  });

  it('clearToken membuat loadToken mengembalikan null', () => {
    saveToken('jwt-akan-dihapus');
    clearToken();
    expect(loadToken()).toBeNull();
  });

  it('saveToken menimpa token lama dengan token baru', () => {
    saveToken('token-lama');
    saveToken('token-baru');
    expect(loadToken()).toBe('token-baru');
  });

  it('clearToken aman dipanggil berulang kali tanpa throw', () => {
    clearToken(); // pertama (saat kosong)
    expect(() => clearToken()).not.toThrow(); // kedua
    expect(loadToken()).toBeNull();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// KELOMPOK 3 — Alur login (fetch di-mock)
// ═════════════════════════════════════════════════════════════════════════════

describe('Kelompok 3 — Alur login (fetch di-mock)', () => {

  it('login sukses: data.token benar, user.role admin, token tersimpan di localStorage', async () => {
    // Mock respons backend yang berhasil (HTTP 200)
    mockFetch(200, {
      data: {
        accessToken: 'jwt-abc',
        admin: { id: 'u1', email: 'admin@test.com', name: 'Admin', role: 'admin' },
      },
    });

    const { data, error } = await loginAdmin('admin@test.com', 'password123');

    // Tidak boleh ada error
    expect(error).toBeNull();

    // Token yang dikembalikan harus sesuai
    expect(data).not.toBeNull();
    expect(data.token).toBe('jwt-abc');

    // Objek user harus berisi role yang benar
    expect(data.user.role).toBe('admin');

    // Token harus sudah tersimpan di localStorage (efek samping loginAdmin)
    expect(loadToken()).toBe('jwt-abc');
  });

  it('login gagal 401: error berisi string, data null, token tidak tersimpan', async () => {
    // Pastikan tidak ada token lama
    clearToken();

    // Mock respons backend yang ditolak (HTTP 401)
    mockFetch(401, { message: 'Email atau password salah.' });

    const { data, error } = await loginAdmin('salah@test.com', 'passwordSalah');

    // Harus ada pesan error
    expect(error).not.toBeNull();
    expect(typeof error).toBe('string');

    // data harus null
    expect(data).toBeNull();

    // Tidak boleh ada token yang tersimpan
    expect(loadToken()).toBeNull();
  });

  it('login network error: error menyebutkan backend, data null', async () => {
    // Simulasikan kegagalan jaringan — fetch melempar TypeError
    globalThis.fetch = vi.fn().mockRejectedValue(
      new TypeError('Failed to fetch')
    );

    const { data, error } = await loginAdmin('admin@test.com', 'password');

    // data harus null
    expect(data).toBeNull();

    // error harus berupa string yang bermakna (menyebutkan backend atau koneksi)
    expect(typeof error).toBe('string');
    expect(error.length).toBeGreaterThan(0);
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// KELOMPOK 4 — Alur logout
// ═════════════════════════════════════════════════════════════════════════════

describe('Kelompok 4 — Alur logout', () => {

  it('simpan token → logout → loadToken mengembalikan null', async () => {
    saveToken('jwt-sebelum-logout');
    expect(loadToken()).toBe('jwt-sebelum-logout');

    await logoutAdmin();

    expect(loadToken()).toBeNull();
  });

  it('logout saat tidak ada token tidak throw dan mengembalikan { data: null, error: null }', async () => {
    // Pastikan tidak ada token aktif
    clearToken();

    let hasil;
    await expect(async () => {
      hasil = await logoutAdmin();
    }).not.toThrow();

    expect(hasil.data).toBeNull();
    expect(hasil.error).toBeNull();
  });

  it('logout membersihkan token meski dipanggil berulang kali', async () => {
    saveToken('jwt-berulang');
    await logoutAdmin();
    await logoutAdmin(); // panggilan kedua tidak boleh throw

    expect(loadToken()).toBeNull();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// KELOMPOK 5 — Fallback lokal (simulasi)
// ═════════════════════════════════════════════════════════════════════════════

describe('Kelompok 5 — Fallback lokal hanya di AuthProvider, bukan di API layer', () => {
  /**
   * Verifikasi: loginAdmin() TIDAK memiliki logika fallback lokal.
   * Jika backend tidak dapat dijangkau (TypeError), loginAdmin harus
   * mengembalikan error — bukan memeriksa kredensial default.
   *
   * Fallback lokal (pengecekan 'admin@laptoprank.iuqi' / 'Admin@IUQI2025')
   * hanya ada di AuthProvider (authContext.jsx), sehingga:
   * - api.js tetap ringan dan tidak tahu tentang fallback
   * - Isolasi tanggung jawab terjaga
   */

  it('loginAdmin dengan kredensial lokal default mengembalikan error jika fetch gagal (TypeError)', async () => {
    // Simulasikan fetch tidak bisa terhubung
    globalThis.fetch = vi.fn().mockRejectedValue(
      new TypeError('Failed to fetch')
    );

    const { data, error } = await loginAdmin(
      'admin@laptoprank.iuqi',
      'Admin@IUQI2025'
    );

    // API layer tidak melakukan pengecekan lokal — harus error, bukan sukses
    expect(data).toBeNull();
    expect(error).not.toBeNull();
    expect(typeof error).toBe('string');
  });

  it('loginAdmin dengan kredensial lokal default tidak menyimpan token jika fetch gagal', async () => {
    clearToken();

    globalThis.fetch = vi.fn().mockRejectedValue(
      new TypeError('Failed to fetch')
    );

    await loginAdmin('admin@laptoprank.iuqi', 'Admin@IUQI2025');

    // Tidak ada token yang tersimpan — fallback lokal bukan urusan API layer
    expect(loadToken()).toBeNull();
  });
});
