import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  apiRequest,
  loginAdmin,
  logoutAdmin,
  loadToken,
  saveToken,
  clearAuthSession,
  fetchLaptops,
  updateAdminWeights,
  createLaptop,
  deleteLaptop,
  ApiError
} from './api.js';
import {
  normalizeLaptop,
  mergeCriteriaWithDefinitions,
  normalizeWeightsPayload,
  normalizeSawResult
} from './mappers.js';
import { CRITERIA_DEFINITIONS } from '../domain/criteria.js';

function createMockStorage() {
  const store = new Map();
  return {
    getItem: key => (store.has(key) ? store.get(key) : null),
    setItem: (key, val) => store.set(key, String(val)),
    removeItem: key => store.delete(key),
    clear: () => store.clear()
  };
}

describe('API client (src/services/api.js)', () => {
  beforeEach(() => {
    globalThis.localStorage = createMockStorage();
    clearAuthSession();
    vi.restoreAllMocks();
  });

  it('menyertakan header Authorization: Bearer <token> secara otomatis jika token ada di localStorage', async () => {
    saveToken('jwt-test-token');
    const fetchSpy = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: { get: () => 'application/json' },
      json: async () => ({ data: [{ id: 'r-01' }], meta: { totalItems: 1 } })
    });
    globalThis.fetch = fetchSpy;

    const result = await fetchLaptops({ brand: 'Asus' });
    expect(result.error).toBeNull();
    expect(result.data).toHaveLength(1);
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    const [calledUrl, calledOptions] = fetchSpy.mock.calls[0];
    expect(calledUrl).toContain('/laptops');
    expect(calledUrl).toContain('brand=Asus');
    expect(calledOptions.headers.Authorization).toBe('Bearer jwt-test-token');
  });

  it('menyimpan token ke localStorage saat loginAdmin berhasil dan menghapusnya saat logoutAdmin', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: { get: () => 'application/json' },
      json: async () => ({
        data: {
          accessToken: 'abc-123',
          admin: { id: 1, email: 'admin@iuqi.ac.id', name: 'Admin IUQI', role: 'admin' }
        }
      })
    });

    const loginRes = await loginAdmin('admin@iuqi.ac.id', 'secret');
    expect(loginRes.error).toBeNull();
    expect(loginRes.data.token).toBe('abc-123');
    expect(loadToken()).toBe('abc-123');

    await logoutAdmin();
    expect(loadToken()).toBeNull();
  });

  it('menangani 204 No Content, CRUD admin, dan error validasi backend secara aman', async () => {
    saveToken('admin-token');

    globalThis.fetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      status: 201,
      headers: { get: () => 'application/json' },
      json: async () => ({ data: { id: 'r-99', brand: 'Acer', model: 'Aspire' } })
    });
    const created = await createLaptop({ brand: 'Acer', model: 'Aspire' });
    expect(created.error).toBeNull();
    expect(created.data.id).toBe('r-99');

    globalThis.fetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      status: 204,
      headers: { get: () => '' }
    });
    const deleted = await deleteLaptop('r-99');
    expect(deleted.error).toBeNull();
    expect(deleted.data).toBe(true);

    globalThis.fetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      status: 204,
      headers: { get: () => '' }
    });
    const noContent = await apiRequest('/admin/laptops/r-01', { method: 'DELETE' });
    expect(noContent.data).toBeNull();

    globalThis.fetch = vi.fn().mockResolvedValueOnce({
      ok: false,
      status: 422,
      headers: { get: () => 'application/json' },
      json: async () => ({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Permintaan tidak valid.',
          details: [{ field: 'weights', message: 'Total bobot harus tepat 100.' }]
        }
      })
    });

    const weightErr = await updateAdminWeights({ price: 50 });
    expect(weightErr.data).toBeNull();
    expect(weightErr.error).toContain('Total bobot harus tepat 100.');

    globalThis.fetch = vi.fn().mockResolvedValueOnce({
      ok: false,
      status: 500,
      headers: { get: () => 'application/json' },
      json: async () => ({ error: { message: 'DB error' } })
    });
    await expect(apiRequest('/weights')).rejects.toThrow(ApiError);
  });
});

describe('Backend field mappers (src/services/mappers.js)', () => {
  it('menormalkan payload snake_case/camelCase dan menjaga field kosong tetap aman', () => {
    const mapped = normalizeLaptop({
      id: 'lap-1',
      brand: 'Lenovo',
      model: 'IdeaPad Slim 1',
      price: '5499000',
      processor_score: 4,
      ram_gb: 8,
      ssd_gb: 512,
      battery_mah: 4500,
      weight_kg: 1.4,
      display_score: 3.33,
      is_demo: 0
    });

    expect(mapped.name).toBe('IdeaPad Slim 1');
    expect(mapped.price).toBe(5499000);
    expect(mapped.ram).toBe(8);
    expect(mapped.ssd).toBe(512);
    expect(mapped.batteryMah).toBe(4500);
    expect(mapped.weight).toBe(1.4);
    expect(mapped.displayScore).toBe(3.33);
    expect(mapped.isDemo).toBe(false);
    expect(mapped.researchEligible).toBe(true);
  });

  it('memisahkan displayScore C7 laptop dan skor SAW dari GET /rankings tanpa bentrok', () => {
    const laptops = [
      normalizeLaptop({
        id: 'r-01',
        brand: 'Asus',
        model: 'VivoBook Go 14',
        price: 5299000,
        processorScore: 4,
        ram: 8,
        ssd: 512,
        batteryMah: 5000,
        weight: 1.38,
        displayScore: 2.67
      })
    ];

    const saw = normalizeSawResult({
      rankingData: {
        weightsUsed: {
          price: 25,
          processorScore: 15,
          ram: 15,
          ssd: 10,
          batteryMah: 15,
          weight: 5,
          displayScore: 15
        },
        alternativeCount: 1,
        rankings: [
          {
            rank: 1,
            id: 'r-01',
            name: 'Asus VivoBook Go 14',
            score: 0.91234,
            displayScore: 0.9123,
            rawValues: {
              price: 5299000,
              processorScore: 4,
              ram: 8,
              ssd: 512,
              batteryMah: 5000,
              weight: 1.38,
              displayScore: 2.67
            },
            normalizedValues: {
              price: 1,
              processorScore: 1,
              ram: 1,
              ssd: 1,
              batteryMah: 1,
              weight: 1,
              displayScore: 1
            },
            contributions: {
              price: 0.25,
              processorScore: 0.15,
              ram: 0.15,
              ssd: 0.1,
              batteryMah: 0.15,
              weight: 0.05,
              displayScore: 0.15
            }
          }
        ]
      },
      laptops,
      criteriaDefs: CRITERIA_DEFINITIONS
    });

    expect(saw.isValid).toBe(true);
    expect(saw.rankings[0].displayScore).toBe(2.67);
    expect(saw.rankings[0].displayScoreFormatted).toBe(0.9123);
    expect(saw.rankings[0].unroundedScore).toBe(0.91234);
    expect(saw.decisionMatrix).toHaveLength(1);
    expect(saw.normalizedMatrix).toHaveLength(1);
    expect(saw.weightedMatrix).toHaveLength(1);
  });

  it('menangani rankings kosong serta penggabungan criteria & weights tanpa crash', () => {
    const mergedCriteria = mergeCriteriaWithDefinitions(
      [{ id: 'price', code: 'C1', name: 'Harga', direction: 'cost', defaultWeight: 25 }],
      CRITERIA_DEFINITIONS
    );
    expect(mergedCriteria[0].rubricScale).toBeUndefined();
    expect(mergedCriteria[1].rubricScale?.length).toBe(5);

    const w = normalizeWeightsPayload({ weights: { price: 30, processorScore: 10, ram: 15, ssd: 10, batteryMah: 15, weight: 5, displayScore: 15 } });
    expect(w.isValid).toBe(true);
    expect(w.totalWeight).toBe(100);

    const emptySaw = normalizeSawResult({ rankingData: { rankings: [] }, laptops: [] });
    expect(emptySaw.isValid).toBe(false);
    expect(emptySaw.rankings).toEqual([]);
  });
});
