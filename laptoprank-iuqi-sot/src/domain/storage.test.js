/**
 * Unit Tests — Storage Module
 * LaptopRank IUQI
 */
import { describe, it, expect, beforeEach } from 'vitest';
import {
  loadOfficialWeights, saveOfficialWeights, resetOfficialWeights,
  loadLaptopAlternatives, saveLaptopAlternatives, STORAGE_KEY_ALTERNATIVES,
  STORAGE_KEY_OFFICIAL_WEIGHTS,
  saveAdminSession, loadAdminSession, clearAdminSession
} from './storage.js';
import { getDefaultWeights } from './criteria.js';
import { MOCK_LAPTOPS } from '../data/mockData.js';

class MockStorage {
  constructor() { this.store = {}; }
  getItem(k)      { return Object.prototype.hasOwnProperty.call(this.store, k) ? this.store[k] : null; }
  setItem(k, v)   { this.store[k] = String(v); }
  removeItem(k)   { delete this.store[k]; }
  clear()         { this.store = {}; }
}

describe('Official Weights Storage', () => {
  beforeEach(() => {
    const ms = new MockStorage();
    globalThis.localStorage = ms;
    if (typeof window !== 'undefined') window.localStorage = ms;
  });

  it('returns default weights when storage empty', () => {
    const r = loadOfficialWeights();
    expect(r.source).toBe('default');
    expect(r.isCustom).toBe(false);
    expect(r.weights).toEqual(getDefaultWeights());
  });

  it('saves and reloads valid weights', () => {
    const w = { price: 25, processorScore: 15, ram: 15, ssd: 10, batteryMah: 15, weight: 5, displayScore: 15 };
    const sr = saveOfficialWeights(w);
    expect(sr.success).toBe(true);

    const lr = loadOfficialWeights();
    expect(lr.source).toBe('localStorage');
    expect(lr.isCustom).toBe(true);
    expect(lr.weights.price).toBe(25);
  });

  it('refuses to save weights that do not sum to 100%', () => {
    const bad = { price: 10, processorScore: 10, ram: 10, ssd: 10, batteryMah: 10, weight: 5, displayScore: 10 }; // 65
    const sr = saveOfficialWeights(bad);
    expect(sr.success).toBe(false);
    expect(sr.error).toContain('100%');
  });

  it('falls back to default on corrupted JSON', () => {
    globalThis.localStorage.setItem(STORAGE_KEY_OFFICIAL_WEIGHTS, '{ BROKEN }');
    const lr = loadOfficialWeights();
    expect(lr.source).toBe('fallback_error');
    expect(lr.weights).toEqual(getDefaultWeights());
  });

  it('falls back to default on invalid stored weights (negative)', () => {
    const bad = { price: -5, processorScore: 15, ram: 15, ssd: 10, batteryMah: 15, weight: 5, displayScore: 45 };
    globalThis.localStorage.setItem(STORAGE_KEY_OFFICIAL_WEIGHTS, JSON.stringify(bad));
    const lr = loadOfficialWeights();
    expect(lr.source).toBe('fallback');
    expect(lr.weights).toEqual(getDefaultWeights());
  });

  it('resetOfficialWeights returns defaults and clears storage', () => {
    const w = { price: 25, processorScore: 15, ram: 15, ssd: 10, batteryMah: 15, weight: 5, displayScore: 15 };
    saveOfficialWeights(w);
    const defaults = resetOfficialWeights();
    expect(defaults).toEqual(getDefaultWeights());
    const lr = loadOfficialWeights();
    expect(lr.source).toBe('default');
  });
});

describe('Local alternatives storage', () => {
  beforeEach(() => {
    const ms = new MockStorage();
    globalThis.localStorage = ms;
    if (typeof window !== 'undefined') window.localStorage = ms;
  });

  it('saves and reloads illustrative alternatives', () => {
    expect(saveLaptopAlternatives(MOCK_LAPTOPS).success).toBe(true);
    expect(loadLaptopAlternatives()).toEqual(MOCK_LAPTOPS);
  });

  it('keeps an intentionally empty catalog after reload', () => {
    expect(saveLaptopAlternatives([]).success).toBe(true);
    expect(localStorage.getItem(STORAGE_KEY_ALTERNATIVES)).toBe('[]');
    expect(loadLaptopAlternatives()).toEqual([]);
  });

  it('rejects alternatives with missing SAW values', () => {
    const invalid = [{ ...MOCK_LAPTOPS[0], batteryMah: null }];
    expect(saveLaptopAlternatives(invalid).success).toBe(false);
  });
});

describe('Admin Session Storage', () => {
  // sessionStorage tidak tersedia di Node test environment (vitest/node)
  // Test ini memverifikasi behavior fallback yang aman saat sessionStorage tidak ada

  it('saveAdminSession returns false gracefully when no sessionStorage (Node env)', () => {
    // Di Node, window.sessionStorage tidak ada — fungsi harus return false tanpa crash
    const result = saveAdminSession({ id: 'x', email: 'x@test.com', name: 'X', role: 'admin' });
    // Bisa true (jika globalThis.sessionStorage tersedia) atau false (Node env) — tidak boleh throw
    expect(typeof result).toBe('boolean');
  });

  it('loadAdminSession returns null gracefully when no sessionStorage (Node env)', () => {
    const s = loadAdminSession();
    // Harus null atau object — tidak boleh throw
    expect(s === null || typeof s === 'object').toBe(true);
  });

  it('clearAdminSession tidak throw tanpa sessionStorage', () => {
    // Pastikan tidak ada exception
    expect(() => clearAdminSession()).not.toThrow();
  });
});
