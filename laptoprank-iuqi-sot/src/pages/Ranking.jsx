import React from 'react';
import { useLaptop } from '../lib/laptopContext.jsx';
import { formatCurrencyIDR } from '../domain/scoring.js';
import { Icon } from '../components/common/Icons.jsx';
import { LaptopImage } from '../components/laptop/LaptopImage.jsx';

export function Ranking({ sawResult, onSelectLaptop, onNavigate, loading = false }) {
  const { comparedIds = [], toggleCompare } = useLaptop();

  if (loading && (!sawResult || !sawResult.rankings?.length)) {
    return (
      <div className="page-container">
        <div className="panel empty-state" role="status">
          <Icon name="trophy" size={44} className="empty-icon" />
          <h2 style={{ color: 'var(--color-white-50)' }}>Memuat Pemeringkatan SAW...</h2>
          <p style={{ color: 'var(--color-slate-400)' }}>Mengambil hasil perhitungan dan ranking dari backend.</p>
        </div>
      </div>
    );
  }

  if (!sawResult || !sawResult.isValid) {
    return (
      <div className="page-container">
        <div className="panel">
          <h2 style={{ color: 'var(--color-danger)' }}>Kalkulasi Belum Tersedia</h2>
          <p style={{ marginTop: '8px', color: 'var(--color-slate-300)' }}>
            {sawResult?.errors?.[0] || 'Silakan periksa kriteria dan bobot untuk menyelesaikan kalkulasi pemeringkatan.'}
          </p>
          <button
            className="btn btn-primary"
            style={{ marginTop: '16px' }}
            onClick={() => onNavigate('criteria')}
          >
            Buka Kriteria & Bobot
          </button>
        </div>
      </div>
    );
  }

  const { rankings = [] } = sawResult;

  if (rankings.length === 0) {
    return (
      <div className="page-container">
        <div className="panel empty-state">
          <Icon name="trophy" size={44} className="empty-icon" />
          <h2 style={{ color: 'var(--color-white-50)' }}>Belum Ada Alternatif Layak Ranking</h2>
          <p style={{ color: 'var(--color-slate-400)' }}>
            Tambahkan data laptop penelitian dengan ketujuh kriteria lengkap di Panel Admin.
          </p>
        </div>
      </div>
    );
  }

  const getRankBadgeClass = (rank) => {
    if (rank === 1) return 'badge-rank-1';
    if (rank === 2) return 'badge-rank-2';
    if (rank === 3) return 'badge-rank-3';
    return 'badge-rank-default';
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="page-header-info">
          <h1>
            <Icon name="trophy" size={28} style={{ color: '#F59E0B' }} />
            <span>Hasil Pemeringkatan Alternatif Laptop</span>
          </h1>
          <p>
            Urutan berasal dari skor Simple Additive Weighting (V<sub>i</sub>) pada data backend dan bobot aktif. Hasil bergantung pada alternatif, skala, kriteria, dan bobot yang digunakan.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button
            className={`btn btn-sm ${comparedIds.length > 0 ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => onNavigate('compare')}
          >
            <Icon name="sliders" size={16} />
            <span>Bandingkan ({comparedIds.length}/3)</span>
          </button>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => onNavigate('calculation')}
          >
            <Icon name="calculator" size={16} />
            <span>Lihat Matriks Perhitungan</span>
          </button>
        </div>
      </div>

      {/* Top Podium Cards (1–3) — ukuran kartu berbeda per peringkat */}
      {rankings.length > 0 && (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: '16px',
          marginBottom: '32px',
          alignItems: 'end',
        }}>
          {rankings.slice(0, 3).map((item) => {
            const isFirst  = item.rank === 1;
            const isSecond = item.rank === 2;
            return (
              <div
                key={item.id}
                className="panel animate-fade-scale"
                style={{
                  border: isFirst
                    ? '1px solid rgba(245,158,11,0.5)'
                    : isSecond
                    ? '1px solid rgba(148,163,184,0.3)'
                    : '1px solid var(--color-border)',
                  background: isFirst
                    ? 'linear-gradient(160deg, rgba(245,158,11,0.10) 0%, #131F33 50%)'
                    : 'var(--color-panel)',
                  boxShadow: isFirst ? 'var(--shadow-glow-gold)' : 'var(--shadow-card)',
                  transform: isFirst ? 'scale(1.02)' : 'scale(1)',
                  paddingTop: isFirst ? '24px' : '20px',
                  animationDelay: `${item.rank * 0.06}s`,
                  position: 'relative',
                  overflow: 'hidden',
                }}
              >
                {/* Stripe atas */}
                <div style={{
                  position: 'absolute', top: 0, left: 0, right: 0, height: '3px',
                  background: isFirst
                    ? 'var(--gradient-gold)'
                    : isSecond
                    ? 'linear-gradient(90deg, #E2E8F0, #94A3B8)'
                    : 'linear-gradient(90deg, #CD7F32, #8B4513)',
                }} />

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
                  <span className={`badge-rank ${getRankBadgeClass(item.rank)}`}
                    style={{ width: isFirst ? '40px' : '34px', height: isFirst ? '40px' : '34px', fontSize: isFirst ? '1rem' : '0.85rem' }}>
                    #{item.rank}
                  </span>
                  <span className="badge badge-dummy" style={{ fontSize: '0.68rem' }}>
                    {item.rank === 1 ? '🏆 Terbaik' : `Peringkat ${item.rank}`}
                  </span>
                </div>

                <LaptopImage imageUrl={item.imageUrl} alt={`Gambar ${item.name}`} height={isFirst ? 170 : 140} />
                <span className="laptop-brand">{item.brand || '—'}</span>
                <h3 style={{ fontSize: isFirst ? '1.1rem' : '1rem', color: 'var(--color-white-50)', marginBottom: '8px', lineHeight: '1.3' }}>
                  {item.name}
                </h3>

                <div style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--color-white-50)', marginBottom: '14px', fontVariantNumeric: 'tabular-nums' }}>
                  {formatCurrencyIDR(item.price)}
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--color-border)', paddingTop: '12px', gap: '8px', flexWrap: 'wrap' }}>
                  <div>
                    <span style={{ fontSize: '0.72rem', color: 'var(--color-slate-400)', display: 'block' }}>Skor SAW</span>
                    <strong style={{ color: 'var(--color-cyan-400)', fontSize: isFirst ? '1.15rem' : '1.05rem', fontVariantNumeric: 'tabular-nums' }}>
                      {item.displayScoreFormatted}
                      <span style={{ fontSize: '0.78rem', color: 'var(--color-slate-400)', marginLeft: '4px' }}>
                        ({item.scorePercentage}%)
                      </span>
                    </strong>
                  </div>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button type="button"
                      className={`btn btn-sm ${comparedIds.includes(item.id) ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => toggleCompare(item.id)}>
                      {comparedIds.includes(item.id) ? '✓' : '+'}
                    </button>
                    <button className="btn btn-secondary btn-sm" onClick={() => onSelectLaptop(item.id)}>
                      Detail
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Full Ranking Table */}
      <div className="panel">
        <div className="panel-header">
          <h2 className="panel-title">
            <Icon name="award" size={20} style={{ color: 'var(--color-cyan-400)' }} />
            <span>Tabel Klasemen Keseluruhan</span>
          </h2>
          <span style={{ fontSize: '0.85rem', color: 'var(--color-slate-400)' }}>
            Diurutkan berdasarkan skor unrounded tertinggi
          </span>
        </div>

        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: '80px' }}>Rank</th>
                <th>Gambar</th>
                <th>Nama Alternatif</th>
                <th>Brand</th>
                <th>Harga (Cost)</th>
                <th>RAM</th>
                <th>SSD</th>
                <th>CPU (1–5)</th>
                <th>Baterai (mAh)</th>
                <th>Berat (kg)</th>
                <th>Layar (1–5)</th>
                <th>Skor Preferensi (V<sub>i</sub>)</th>
                <th>Persentase</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {rankings.map(item => (
                <tr
                  key={item.id}
                  style={{
                    backgroundColor: item.rank === 1 ? 'rgba(245, 158, 11, 0.05)' : undefined
                  }}
                >
                  <td>
                    <div
                      className={`badge-rank ${getRankBadgeClass(item.rank)}`}
                      style={{ width: '32px', height: '32px' }}
                    >
                      #{item.rank}
                    </div>
                  </td>
                  <td><LaptopImage imageUrl={item.imageUrl} alt={`Gambar ${item.name}`} width={64} height={48} /></td>
                  <td>
                    <div style={{ fontWeight: 600, color: 'var(--color-white-50)' }}>
                      {item.name}
                    </div>
                    {(item.processorName || item.specs?.cpuDetail) && (
                      <div style={{ fontSize: '0.75rem', color: 'var(--color-slate-400)' }}>
                        {item.processorName || item.specs?.cpuDetail}
                      </div>
                    )}
                  </td>
                  <td><span className="laptop-brand">{item.brand || '—'}</span></td>
                  <td className="numeric-data">{formatCurrencyIDR(item.price)}</td>
                  <td className="numeric-data">{item.ram != null ? `${item.ram} GB` : '—'}</td>
                  <td className="numeric-data">{item.ssd != null ? `${item.ssd} GB` : '—'}</td>
                  <td className="numeric-data">{item.processorScore != null ? `Skala ${item.processorScore}/5` : '—'}</td>
                  <td className="numeric-data">{item.batteryMah != null ? `${Number(item.batteryMah).toLocaleString('id-ID')} mAh` : '—'}</td>
                  <td className="numeric-data">{item.weight != null ? `${item.weight} kg` : '—'}</td>
                  <td className="numeric-data">{item.displayScore != null ? `${Number(item.displayScore).toFixed(2)}/5` : '—'}</td>
                  <td className="numeric-data">
                    <strong style={{ color: 'var(--color-cyan-400)', fontSize: '1rem' }}>
                      {item.displayScoreFormatted}
                    </strong>
                  </td>
                  <td className="numeric-data">
                    <span className="badge badge-benefit">
                      {item.scorePercentage}%
                    </span>
                  </td>
                  <td>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => onSelectLaptop(item.id)}
                      aria-label={`Buka detail analisis rekomendasi untuk ${item.name}`}
                    >
                      Analisis
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
