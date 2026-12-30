import React from 'react';
import { useLaptop } from '../../lib/laptopContext.jsx';
import { Icon } from '../../components/common/Icons.jsx';
import { StatCard } from '../../components/common/StatCard.jsx';
import { formatCurrencyIDR } from '../../domain/scoring.js';
import { LaptopImage } from '../../components/laptop/LaptopImage.jsx';

export function AdminDashboard({ onNavigate }) {
  const {
    laptops, eligibleLaptops,
    sawResult, criteriaDefinitions, weights,
    saveCalculationToHistory, calculationHistory,
    loading, backendConnected
  } = useLaptop();

  const incompleteCount = laptops.filter(l => !l.researchEligible).length;
  const totalWeight   = Object.values(weights).reduce((a, b) => a + (Number(b) || 0), 0);
  const isWeightValid = Math.abs(totalWeight - 100) < 0.001;

  const topRanked = sawResult?.topRanked;

  function handleSaveCalculation() {
    const result = saveCalculationToHistory();
    if (result.success) {
      alert('Hasil perhitungan berhasil disimpan ke riwayat sesi.');
    } else {
      alert('Gagal menyimpan: ' + result.error);
    }
  }

  return (
    <div className="page-container">
      {/* Welcome */}
      <div className="page-header">
        <div className="page-header-info">
          <h1>
            <Icon name="dashboard" size={28} style={{ color: 'var(--color-blue-400)' }} />
            <span>Dashboard Admin</span>
          </h1>
          <p>
            Kelola data laptop dan bobot resmi pada database ({backendConnected ? 'terhubung ke API' : 'menunggu koneksi API'}).
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button className="btn btn-secondary btn-sm" onClick={() => onNavigate('laptop-list')}>
            <Icon name="laptop" size={15} /><span>Kelola Laptop</span>
          </button>
          <button className="btn btn-primary btn-sm" onClick={() => onNavigate('calculation')}>
            <Icon name="calculator" size={15} /><span>Jalankan Perhitungan</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="stats-grid">
        <StatCard
          label="Total Data Laptop"
          value={loading && laptops.length === 0 ? '...' : laptops.length}
          description={
            laptops.length === 0
              ? 'Belum ada data'
              : `${eligibleLaptops.length} siap hitung · ${laptops.length - eligibleLaptops.length} belum lengkap`
          }
          icon="laptop" accentColor="blue"
        />
        <StatCard
          label="Siap Dihitung SAW"
          value={loading && laptops.length === 0 ? '...' : eligibleLaptops.length}
          description="Data aktif dengan 7 kriteria lengkap"
          icon="trophy" accentColor="cyan"
        />
        <StatCard
          label="Jumlah Kriteria"
          value={criteriaDefinitions.length}
          description="C1–C7 sesuai model SAW"
          icon="sliders" accentColor="cyan"
        />
        <StatCard
          label="Total Bobot Aktif"
          value={`${totalWeight.toFixed(0)}%`}
          description={isWeightValid ? 'Valid — siap kalkulasi' : 'TIDAK VALID — harus 100%'}
          icon="check" accentColor={isWeightValid ? 'cyan' : 'gold'}
        />
      </div>

      {/* Status + Top Result */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px,1fr))', gap: '24px', marginBottom: '28px' }}>

        {/* Status Kalkulasi */}
        <div className="panel">
          <div className="panel-header">
            <h2 className="panel-title">
              <Icon name="calculator" size={18} style={{ color: 'var(--color-cyan-400)' }} />
              Status Perhitungan SAW
            </h2>
          </div>

          {!isWeightValid && (
            <div className="alert-box alert-danger" style={{ marginBottom: '16px' }}>
              <Icon name="alert" size={18} style={{ flexShrink: 0 }} />
              <div>
                <strong>Bobot tidak valid ({totalWeight.toFixed(1)}%)</strong>
                <div>Perhitungan SAW tidak dapat dijalankan. Total bobot harus tepat 100%.</div>
              </div>
            </div>
          )}

          {incompleteCount > 0 && (
            <div className="alert-box alert-warning" style={{ marginBottom: '16px' }}>
              <Icon name="alert" size={18} style={{ flexShrink: 0 }} />
              <div>
                <strong>{incompleteCount} laptop belum memiliki data 7 kriteria lengkap</strong>
                <div>Laptop ini tidak ikut perhitungan ranking SAW.</div>
              </div>
            </div>
          )}

          {loading && !sawResult?.isValid ? (
            <div className="alert-box alert-info">
              <Icon name="calculator" size={18} style={{ flexShrink: 0 }} />
              <div>Memuat status perhitungan dari backend...</div>
            </div>
          ) : sawResult?.isValid ? (
            <div className="alert-box alert-success">
              <Icon name="check" size={18} style={{ flexShrink: 0 }} />
              <div>
                <strong>Kalkulasi SAW valid</strong>
                <div>{sawResult.alternativeCount} alternatif kandidat, {criteriaDefinitions.length} kriteria, bobot {totalWeight}%</div>
              </div>
            </div>
          ) : (
            <div className="alert-box alert-danger">
              <Icon name="alert" size={18} style={{ flexShrink: 0 }} />
              <div>
                <strong>Kalkulasi tidak dapat dijalankan</strong>
                <div>{sawResult?.errors?.[0] ?? 'Periksa data dan bobot.'}</div>
              </div>
            </div>
          )}

          <div style={{ marginTop: '16px', display: 'flex', gap: '8px' }}>
            <button className="btn btn-secondary btn-sm" onClick={() => onNavigate('weights')}>
              <Icon name="sliders" size={14} /><span>Atur Bobot</span>
            </button>
            {sawResult?.isValid && (
              <button className="btn btn-primary btn-sm" onClick={handleSaveCalculation}>
                <Icon name="check" size={14} /><span>Simpan Hasil</span>
              </button>
            )}
          </div>
        </div>

        {/* Hasil Terbaik */}
        <div className="panel" style={{ border: '1px solid rgba(59,130,246,0.4)' }}>
          <div className="panel-header">
            <h2 className="panel-title" style={{ color: 'var(--color-cyan-400)' }}>
              <Icon name="trophy" size={18} />
              Rekomendasi Terbaik (#1)
            </h2>
            {topRanked && <span className="badge badge-benefit">Skor Tertinggi</span>}
          </div>

          {topRanked ? (
            <div>
              <LaptopImage imageUrl={topRanked.imageUrl} alt={`Gambar ${topRanked.name}`} height={160} />
              <div style={{ marginBottom: '12px' }}>
                <span className="laptop-brand">{topRanked.brand || '—'}</span>
                <h3 style={{ fontSize: '1.1rem', color: 'var(--color-white-50)', marginTop: '2px' }}>{topRanked.name}</h3>
                <div style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--color-white-50)', marginTop: '4px' }}>
                  {formatCurrencyIDR(topRanked.price)}
                </div>
              </div>
              <div className="spec-pills" style={{ marginBottom: '14px' }}>
                <span className="spec-pill">RAM: <strong>{topRanked.ram ?? '—'} GB</strong></span>
                <span className="spec-pill">SSD: <strong>{topRanked.ssd ?? '—'} GB</strong></span>
                <span className="spec-pill">CPU: <strong>{topRanked.processorScore ?? '—'}/5</strong></span>
                <span className="spec-pill">Baterai: <strong>{topRanked.batteryMah != null ? `${Number(topRanked.batteryMah).toLocaleString('id-ID')} mAh` : '—'}</strong></span>
                <span className="spec-pill">Berat: <strong>{topRanked.weight ?? '—'} kg</strong></span>
              </div>
              <div style={{ background: 'var(--color-muted-panel)', borderRadius: 'var(--radius-md)', padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--color-slate-400)' }}>Skor Preferensi V₁</div>
                  <div className="score-value" style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--color-cyan-400)' }}>
                    {topRanked.displayScoreFormatted} <span style={{ fontSize: '0.85rem', color: 'var(--color-slate-400)' }}>({topRanked.scorePercentage}%)</span>
                  </div>
                </div>
                <button className="btn btn-primary btn-sm" onClick={() => onNavigate('ranking')}>
                  Lihat Peringkat <Icon name="chevronRight" size={14} />
                </button>
              </div>
            </div>
          ) : (
            <p style={{ color: 'var(--color-slate-400)' }}>Kalkulasi belum tersedia atau tidak valid.</p>
          )}
        </div>
      </div>

      {/* Mini Ranking */}
      {sawResult?.isValid && sawResult.rankings.length > 0 && (
        <div className="panel" style={{ marginBottom: '24px' }}>
          <div className="panel-header">
            <h2 className="panel-title">
              <Icon name="award" size={18} style={{ color: 'var(--color-blue-400)' }} />
              Klasemen Sementara
            </h2>
            <button className="btn btn-ghost btn-sm" onClick={() => onNavigate('ranking')} style={{ color: 'var(--color-cyan-400)' }}>
              Lihat Semua <Icon name="chevronRight" size={14} />
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {sawResult.rankings.slice(0, 5).map(item => (
              <div key={item.id} style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '10px 14px', background: 'var(--color-muted-panel)',
                borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <LaptopImage imageUrl={item.imageUrl} alt={`Gambar ${item.name}`} width={44} height={36} />
                  <div className={`badge-rank ${item.rank===1?'badge-rank-1':item.rank===2?'badge-rank-2':item.rank===3?'badge-rank-3':'badge-rank-default'}`}
                    style={{ width: '28px', height: '28px', fontSize: '0.8rem' }}>
                    #{item.rank}
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--color-white-50)' }}>{item.name}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--color-slate-400)' }}>
                      {formatCurrencyIDR(item.price)} · RAM {item.ram ?? '—'}GB · {item.weight ?? '—'}kg
                    </div>
                  </div>
                </div>
                <div className="score-value" style={{ fontWeight: 700, color: 'var(--color-cyan-400)', fontSize: '0.95rem' }}>
                  {item.displayScoreFormatted}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Riwayat Perhitungan */}
      {calculationHistory.length > 0 && (
        <div className="panel">
          <div className="panel-header">
            <h2 className="panel-title">
              <Icon name="book" size={18} style={{ color: 'var(--color-slate-400)' }} />
              Riwayat Perhitungan Tersimpan
            </h2>
            <span className="badge badge-dummy">{calculationHistory.length} entri</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {calculationHistory.slice(0, 3).map(h => (
              <div key={h.id} style={{ padding: '10px 14px', background: 'var(--color-muted-panel)', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', fontSize: '0.85rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <strong style={{ color: 'var(--color-white-50)' }}>#1 {h.topRankedName}</strong>
                  <span style={{ color: 'var(--color-cyan-400)' }}>{Number(h.topRankedScore).toFixed(4)}</span>
                </div>
                <div style={{ color: 'var(--color-slate-400)', marginTop: '2px' }}>
                  {new Date(h.calculatedAt).toLocaleString('id-ID')} · {h.alternativeCount} alternatif
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
