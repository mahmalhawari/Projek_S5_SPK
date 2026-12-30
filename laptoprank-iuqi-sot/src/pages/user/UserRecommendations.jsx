import React, { useState } from 'react';
import { useLaptop } from '../../lib/laptopContext.jsx';
import { Icon } from '../../components/common/Icons.jsx';
import { formatCurrencyIDR } from '../../domain/scoring.js';
import { LaptopImage } from '../../components/laptop/LaptopImage.jsx';

export function UserRecommendations({ onNavigate, onSelectLaptop }) {
  const { sawResult, comparedIds, toggleCompare, loading } = useLaptop();
  const [budgetLimit, setBudgetLimit] = useState('all');

  const rankings = sawResult?.rankings ?? [];

  const filtered = rankings.filter(item => {
    if (budgetLimit === 'u4m') return item.price <= 4000000;
    if (budgetLimit === 'u5m') return item.price <= 5000000;
    if (budgetLimit === 'u6m') return item.price <= 6000000;
    return true;
  });

  if (loading && rankings.length === 0) {
    return (
      <div className="user-page-container">
        <div className="panel empty-state" role="status">
          <Icon name="trophy" size={44} className="empty-icon" />
          <h2 style={{ color: 'var(--color-white-50)' }}>Memuat Rekomendasi...</h2>
          <p style={{ color: 'var(--color-slate-400)' }}>Mengambil hasil pemeringkatan SAW dari backend.</p>
        </div>
      </div>
    );
  }

  if (!sawResult?.isValid) {
    return (
      <div className="user-page-container">
        <div className="page-header">
          <div className="page-header-info">
            <h1><Icon name="trophy" size={26} style={{ color: '#F59E0B' }} /><span>Rekomendasi Laptop</span></h1>
          </div>
        </div>
        <div className="panel">
          <div className="alert-box alert-warning">
            <Icon name="alert" size={18} style={{ flexShrink: 0 }} />
            <div>Hasil rekomendasi belum tersedia. Kalkulasi SAW sedang dalam proses validasi.</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="user-page-container">
      <div className="page-header">
        <div className="page-header-info">
          <h1><Icon name="trophy" size={26} style={{ color: '#F59E0B' }} /><span>Rekomendasi Laptop Mahasiswa BKI</span></h1>
          <p>Peringkat berdasarkan perhitungan SAW 7 kriteria. Skor lebih tinggi = lebih sesuai dengan kebutuhan mahasiswa BKI.</p>
        </div>
        {comparedIds.length > 0 && (
          <button className="btn btn-primary btn-sm" onClick={() => onNavigate('compare')}>
            <Icon name="sliders" size={14} /><span>Bandingkan ({comparedIds.length}/3)</span>
          </button>
        )}
      </div>

      {/* Filter Anggaran */}
      <div className="panel" style={{ marginBottom: '24px', padding: '16px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px' }}>
          <span style={{ fontSize: '0.88rem', color: 'var(--color-slate-300)', fontWeight: 600 }}>Filter Anggaran:</span>
          {[
            { val: 'all', label: `Semua (${rankings.length})` },
            { val: 'u4m', label: `≤ Rp4 Juta (${rankings.filter(r => r.price <= 4000000).length})` },
            { val: 'u5m', label: `≤ Rp5 Juta (${rankings.filter(r => r.price <= 5000000).length})` },
            { val: 'u6m', label: `≤ Rp6 Juta (${rankings.filter(r => r.price <= 6000000).length})` },
          ].map(opt => (
            <button key={opt.val}
              className={`btn btn-sm ${budgetLimit === opt.val ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setBudgetLimit(opt.val)}>{opt.label}</button>
          ))}
        </div>
        <div style={{ marginTop: '12px', fontSize: '0.8rem', color: 'var(--color-slate-400)' }}>
          Menampilkan <strong style={{ color: 'var(--color-cyan-400)' }}>{filtered.length}</strong> dari {rankings.length} alternatif.
          Skor SAW dihitung menggunakan 7 kriteria C1–C7.
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state panel">
          <Icon name="search" size={48} className="empty-icon" />
          <h3 style={{ color: 'var(--color-white-50)' }}>Tidak Ada Laptop dalam Anggaran Ini</h3>
          <button className="btn btn-secondary" onClick={() => setBudgetLimit('all')}>Tampilkan Semua</button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {filtered.map((item, idx) => {
            const isTop = idx === 0;
            const isCompared = comparedIds.includes(item.id);
            return (
              <div key={item.id} className="panel" style={{
                border: isTop ? '1px solid rgba(34,211,238,0.4)' : '1px solid var(--color-border)',
                background: isTop ? 'linear-gradient(180deg,rgba(34,211,238,0.05),#131F33)' : 'var(--color-panel)',
                padding: '18px'
              }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: '14px' }}>
                  <div style={{ display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
                    <LaptopImage imageUrl={item.imageUrl} alt={`Gambar ${item.name}`} width={92} height={68} />
                    <div className={`badge-rank ${item.rank === 1 ? 'badge-rank-1' : item.rank === 2 ? 'badge-rank-2' : item.rank === 3 ? 'badge-rank-3' : 'badge-rank-default'}`}
                      style={{ width: '44px', height: '44px', fontSize: '1.1rem', flexShrink: 0 }}>#{item.rank}</div>
                    <div>
                      <span className="laptop-brand">{item.brand}</span>
                      {isTop && <span className="badge badge-benefit" style={{ marginLeft: '8px', fontSize: '0.68rem' }}>Rekomendasi Teratas</span>}
                      <h3 style={{ fontSize: '1.1rem', color: 'var(--color-white-50)', marginTop: '2px' }}>{item.name}</h3>
                      <div style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--color-white-50)', marginTop: '4px' }}>
                        {formatCurrencyIDR(item.price)}
                      </div>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '0.72rem', color: 'var(--color-slate-400)', textTransform: 'uppercase' }}>Skor SAW</div>
                    <div style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--color-cyan-400)' }}>{item.displayScoreFormatted}</div>
                    <span className="badge badge-benefit" style={{ fontSize: '0.68rem' }}>{item.scorePercentage}%</span>
                  </div>
                </div>

                <div className="spec-pills" style={{ margin: '12px 0 10px' }}>
                  <span className="spec-pill">CPU: <strong>{item.processorScore}/5</strong>{item.processorBenchmark && <span style={{ color: 'var(--color-slate-400)', marginLeft: '4px', fontSize: '0.7rem' }}>({item.processorBenchmark.toLocaleString()})</span>}</span>
                  <span className="spec-pill">RAM: <strong>{item.ram} GB</strong></span>
                  <span className="spec-pill">SSD: <strong>{item.ssd} GB</strong></span>
                  <span className="spec-pill">Baterai: <strong>{item.batteryMah?.toLocaleString('id-ID')} mAh</strong></span>
                  <span className="spec-pill">Berat: <strong>{item.weight} kg</strong></span>
                  <span className="spec-pill">Layar: <strong>{Number(item.displayScore)?.toFixed(2)}/5</strong></span>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '8px', paddingTop: '12px', borderTop: '1px solid var(--color-border)' }}>
                  <span style={{ fontSize: '0.75rem', color: 'var(--color-slate-400)' }}>Peringkat #{item.rank} dari {rankings.length} alternatif</span>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button className={`btn btn-sm ${isCompared ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => toggleCompare(item.id)}>
                      {isCompared ? '✓ Terpilih' : '+ Bandingkan'}
                    </button>
                    <button className="btn btn-secondary btn-sm" onClick={() => onSelectLaptop(item.id)}>
                      Analisis Lengkap <Icon name="chevronRight" size={14} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
