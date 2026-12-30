/**
 * Context Data Laptop & SAW — LaptopRank IUQI
 *
 * Single Source of Truth terhubung ke backend REST API (src/services/api.js):
 * - Daftar laptop (GET /laptops, detail GET /laptops/:id, CRUD admin)
 * - Definisi kriteria (GET /criteria)
 * - Bobot aktif resmi (GET /weights, update PUT /admin/weights)
 * - Hasil kalkulasi & pemeringkatan SAW (GET /rankings, GET /admin/calculations/current)
 */

import React, { createContext, useContext, useState, useMemo, useCallback, useEffect } from 'react';
import {
  CRITERIA_DEFINITIONS,
  getDefaultWeights,
  isEligibleForResearch
} from '../domain/criteria.js';
import { calculateSAW } from '../domain/scoring.js';
import { loadWeightHistory } from '../domain/storage.js';
import { api } from '../services/api.js';
import {
  normalizeLaptop,
  normalizeLaptopList,
  mergeCriteriaWithDefinitions,
  normalizeWeightsPayload
} from '../services/mappers.js';

const LaptopContext = createContext(null);

function areWeightsEqual(a, b, criteriaDefs) {
  if (!a || !b) return false;
  return criteriaDefs.every(c => Math.abs(Number(a[c.id] ?? 0) - Number(b[c.id] ?? 0)) < 0.0001);
}

export function LaptopProvider({ children }) {
  // ── Data dari backend ────────────────────────────────────────────
  const [laptops, setLaptops] = useState([]);
  const [criteriaDefinitions, setCriteriaDefinitions] = useState(CRITERIA_DEFINITIONS);
  const [officialWeights, setOfficialWeights] = useState(() => getDefaultWeights());
  const [weights, setWeights] = useState(() => getDefaultWeights());

  // ── Loading & Error State ────────────────────────────────────────
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [apiError, setApiError] = useState(null);
  const [backendConnected, setBackendConnected] = useState(false);

  // ── Riwayat perhitungan SAW & bobot lokal ────────────────────────
  const [calculationHistory, setCalculationHistory] = useState([]);
  const [weightHistory, setWeightHistory] = useState(() => loadWeightHistory());

  // ── Perbandingan & Detail ────────────────────────────────────────
  const [comparedIds, setComparedIds] = useState([]);
  const [selectedLaptopId, setSelectedLaptopId] = useState(null);

  const loadFromBackend = useCallback(async ({ silent = false } = {}) => {
    if (silent) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setApiError(null);

    try {
      const [laptopsRes, criteriaRes, weightsRes] = await Promise.all([
        api.fetchLaptops({ pageSize: 100 }),
        api.fetchCriteria(),
        api.fetchWeights()
      ]);

      const coreErrors = [laptopsRes.error, criteriaRes.error, weightsRes.error].filter(Boolean);

      if (coreErrors.length === 3) {
        setBackendConnected(false);
        setApiError(
          coreErrors[0] ||
            'Gagal terhubung ke backend API. Pastikan server berjalan di http://localhost:3000/api/v1.'
        );
        return { success: false, error: coreErrors[0] };
      }

      setBackendConnected(true);

      let activeCriteria = CRITERIA_DEFINITIONS;
      if (!criteriaRes.error && Array.isArray(criteriaRes.data)) {
        activeCriteria = mergeCriteriaWithDefinitions(criteriaRes.data, CRITERIA_DEFINITIONS);
        setCriteriaDefinitions(activeCriteria);
      }

      if (!laptopsRes.error) {
        setLaptops(normalizeLaptopList(laptopsRes.data ?? []));
      } else {
        setApiError(laptopsRes.error);
      }

      if (!weightsRes.error && weightsRes.data) {
        const parsedWeights = normalizeWeightsPayload(weightsRes.data, activeCriteria);
        setOfficialWeights(parsedWeights.weights);
        setWeights(parsedWeights.weights);
      }

      return { success: true };
    } catch (err) {
      setBackendConnected(false);
      setApiError(err?.message || 'Terjadi kesalahan saat mengambil data dari server.');
      return { success: false, error: err?.message };
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadFromBackend();
  }, [loadFromBackend]);

  // Kandidat layak perhitungan SAW (non-demo & 7 kriteria valid)
  const eligibleLaptops = useMemo(
    () => laptops.filter(l => !l.isDemo && l.researchEligible !== false && isEligibleForResearch(l)),
    [laptops]
  );

  const isCustomWeights = useMemo(
    () => !areWeightsEqual(weights, officialWeights, criteriaDefinitions),
    [weights, officialWeights, criteriaDefinitions]
  );

  // ─────────────────────────────────────────────────────────────────
  // KALKULASI SAW TERPADU memakai skor C7 yang diturunkan dari spesifikasi mentah.
  // ─────────────────────────────────────────────────────────────────
  const sawResult = useMemo(() => {
    const candidates = eligibleLaptops.length > 0 ? eligibleLaptops : laptops;
    return calculateSAW(candidates, weights, criteriaDefinitions);
  }, [
    laptops,
    eligibleLaptops,
    weights,
    criteriaDefinitions
  ]);

  const rankMap = useMemo(() => {
    const map = {};
    if (sawResult?.rankings) {
      sawResult.rankings.forEach(r => {
        map[r.id] = r;
      });
    }
    return map;
  }, [sawResult]);

  // ─────────────────────────────────────────────────────────────────
  // DETAIL LAPTOP (GET /laptops/:id)
  // ─────────────────────────────────────────────────────────────────
  const loadLaptopDetail = useCallback(async (id) => {
    if (!id) return { success: false, error: 'ID laptop tidak valid.' };
    const { data, error } = await api.fetchLaptopById(id);
    if (error || !data) {
      return { success: false, error: error || 'Gagal memuat detail laptop.' };
    }
    const normalized = normalizeLaptop(data);
    if (normalized) {
      setLaptops(prev => {
        const exists = prev.some(item => item.id === normalized.id);
        return exists
          ? prev.map(item => (item.id === normalized.id ? { ...item, ...normalized } : item))
          : prev;
      });
    }
    return { success: true, laptop: normalized };
  }, []);

  // ─────────────────────────────────────────────────────────────────
  // CRUD LAPTOP (ADMIN ENDPOINTS)
  // ─────────────────────────────────────────────────────────────────
  const addLaptop = useCallback(async (laptopData) => {
    const { data, error } = await api.createLaptop(laptopData);
    if (error) return { success: false, error };
    await loadFromBackend({ silent: true });
    return { success: true, laptop: normalizeLaptop(data) };
  }, [loadFromBackend]);

  const updateLaptop = useCallback(async (id, updates) => {
    const { data, error } = await api.updateLaptop(id, updates);
    if (error) return { success: false, error };
    await loadFromBackend({ silent: true });
    return { success: true, laptop: normalizeLaptop(data) };
  }, [loadFromBackend]);

  const deleteLaptop = useCallback(async (id) => {
    const { error } = await api.deleteLaptop(id);
    if (error) return { success: false, error };
    setComparedIds(prev => prev.filter(cid => cid !== id));
    if (selectedLaptopId === id) setSelectedLaptopId(null);
    await loadFromBackend({ silent: true });
    return { success: true };
  }, [loadFromBackend, selectedLaptopId]);

  const uploadLaptopImage = useCallback(async (id, file) => {
    const { data, error } = await api.uploadLaptopImage(id, file);
    if (error) return { success: false, error };
    await loadFromBackend({ silent: true });
    return { success: true, imageUrl: data?.imageUrl ?? data?.laptop?.imageUrl ?? null };
  }, [loadFromBackend]);

  const removeLaptopImage = useCallback(async (id) => {
    const { error } = await api.deleteLaptopImage(id);
    if (error) return { success: false, error };
    await loadFromBackend({ silent: true });
    return { success: true };
  }, [loadFromBackend]);

  // ─────────────────────────────────────────────────────────────────
  // BOBOT (Simulasi Mahasiswa & Simpan Resmi Admin)
  // ─────────────────────────────────────────────────────────────────
  const updateWeights = useCallback((newWeights) => {
    setWeights(newWeights);
    return { success: true };
  }, []);

  const saveOfficialAdminWeights = useCallback(async (newWeights) => {
    const cleanWeights = {};
    criteriaDefinitions.forEach(c => {
      cleanWeights[c.id] = Number(newWeights[c.id]);
    });

    const { data, error } = await api.updateAdminWeights(cleanWeights);
    if (error) return { success: false, error };

    const parsed = normalizeWeightsPayload(data ?? cleanWeights, criteriaDefinitions);
    setOfficialWeights(parsed.weights);
    setWeights(parsed.weights);
    setWeightHistory(prev => [
      { weights: { ...parsed.weights }, changedBy: 'admin', changedAt: new Date().toISOString() },
      ...prev.slice(0, 19)
    ]);
    await loadFromBackend({ silent: true });
    return { success: true, weights: parsed.weights };
  }, [criteriaDefinitions, loadFromBackend]);

  const handleResetWeights = useCallback(() => {
    setWeights({ ...officialWeights });
    return { ...officialWeights };
  }, [officialWeights]);

  // ─────────────────────────────────────────────────────────────────
  // SIMPAN SNAPSHOT SESI
  // ─────────────────────────────────────────────────────────────────
  const saveCalculationToHistory = useCallback(() => {
    if (!sawResult?.isValid) return { success: false, error: 'Hasil kalkulasi tidak valid.' };

    const snapshot = {
      id: `calc-${Date.now()}`,
      calculatedAt: sawResult.calculatedAt,
      weightsUsed: { ...sawResult.weightsUsed },
      alternativeCount: sawResult.alternativeCount,
      topRankedName: sawResult.topRanked?.name ?? '-',
      topRankedScore: sawResult.topRanked?.unroundedScore ?? 0,
      rankings: sawResult.rankings.map(r => ({
        rank: r.rank,
        id: r.id,
        name: r.name,
        score: r.unroundedScore,
        displayScore: r.displayScoreFormatted
      }))
    };

    setCalculationHistory(prev => [snapshot, ...prev.slice(0, 9)]);
    return { success: true, snapshot };
  }, [sawResult]);

  // ─────────────────────────────────────────────────────────────────
  // PERBANDINGAN
  // ─────────────────────────────────────────────────────────────────
  const toggleCompare = useCallback((id) => {
    setComparedIds(prev => {
      if (prev.includes(id)) return prev.filter(cid => cid !== id);
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  }, []);

  const clearCompare = useCallback(() => setComparedIds([]), []);

  const value = {
    // Status API
    loading,
    refreshing,
    apiError,
    backendConnected,
    refreshData: loadFromBackend,
    // Data
    laptops,
    eligibleLaptops,
    loadLaptopDetail,
    // SAW
    sawResult,
    rankMap,
    weights,
    officialWeights,
    isCustomWeights,
    criteriaDefinitions,
    // CRUD Admin
    addLaptop,
    updateLaptop,
    deleteLaptop,
    uploadLaptopImage,
    removeLaptopImage,
    // Bobot
    updateWeights,
    saveOfficialAdminWeights,
    handleResetWeights,
    weightHistory,
    // Riwayat
    calculationHistory,
    saveCalculationToHistory,
    // Navigasi state
    selectedLaptopId,
    setSelectedLaptopId,
    comparedIds,
    toggleCompare,
    clearCompare
  };

  return (
    <LaptopContext.Provider value={value}>
      {children}
    </LaptopContext.Provider>
  );
}

export function useLaptop() {
  const ctx = useContext(LaptopContext);
  if (!ctx) throw new Error('useLaptop harus digunakan di dalam LaptopProvider.');
  return ctx;
}
