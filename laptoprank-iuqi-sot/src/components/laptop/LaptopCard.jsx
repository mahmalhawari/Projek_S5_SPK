import React from 'react';
import { formatCurrencyIDR } from '../../domain/scoring.js';
import { Icon } from '../common/Icons.jsx';
import { LaptopImage } from './LaptopImage.jsx';

export function LaptopCard({ laptop, rankInfo, onSelect, isCompared = false, onToggleCompare }) {
  const isRanked = Boolean(rankInfo && rankInfo.rank);
  const scoreDisplay = rankInfo
    ? (rankInfo.displayScoreFormatted ?? rankInfo.sawDisplayScore ?? rankInfo.displayScore ?? '—')
    : '—';
  const title = laptop.model || laptop.name || 'Laptop';

  const getRankBadgeClass = (rank) => {
    if (rank === 1) return 'badge-rank-1';
    if (rank === 2) return 'badge-rank-2';
    if (rank === 3) return 'badge-rank-3';
    return 'badge-rank-default';
  };

  return (
    <article className="laptop-card" aria-labelledby={`laptop-title-${laptop.id}`}>
      <LaptopImage imageUrl={laptop.imageUrl} alt={`${laptop.brand || ''} ${title}`.trim()} height={160} />
      <div>
        <div className="laptop-card-header">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
              <span className="laptop-brand">{laptop.brand || 'Lainnya'}</span>
            </div>
            <h3 id={`laptop-title-${laptop.id}`} className="laptop-card-title">
              {title}
            </h3>
          </div>
          {isRanked && (
            <div
              className={`badge-rank ${getRankBadgeClass(rankInfo.rank)}`}
              title={`Peringkat #${rankInfo.rank} (Skor: ${scoreDisplay})`}
              aria-label={`Peringkat ${rankInfo.rank}`}
            >
              #{rankInfo.rank}
            </div>
          )}
        </div>

        <div style={{ marginTop: '12px', marginBottom: '16px' }}>
          <div className="laptop-price">
            {laptop.price != null ? formatCurrencyIDR(laptop.price) : '—'}
          </div>
          <span style={{ fontSize: '0.75rem', color: 'var(--color-slate-400)' }}>
            Harga (Cost)
          </span>
        </div>

        <div className="spec-pills">
          <div className="spec-pill" title="Kapasitas RAM">
            <span style={{ color: 'var(--color-slate-400)' }}>RAM:</span>
            <strong style={{ color: 'var(--color-white-50)' }}>{laptop.ram != null ? `${laptop.ram} GB` : '—'}</strong>
          </div>
          <div className="spec-pill" title="Kapasitas SSD">
            <span style={{ color: 'var(--color-slate-400)' }}>SSD:</span>
            <strong style={{ color: 'var(--color-white-50)' }}>{laptop.ssd != null ? `${laptop.ssd} GB` : '—'}</strong>
          </div>
          <div className="spec-pill" title="Skor prosesor pada skala 1 sampai 5">
            <span style={{ color: 'var(--color-slate-400)' }}>CPU:</span>
            <strong style={{ color: 'var(--color-cyan-400)' }}>
              {laptop.processorScore != null ? `Skala ${laptop.processorScore}/5` : '—'}
            </strong>
          </div>
          <div className="spec-pill" title="Kapasitas baterai dalam mAh">
            <span style={{ color: 'var(--color-slate-400)' }}>Baterai:</span>
            <strong style={{ color: 'var(--color-cyan-400)' }}>
              {laptop.batteryMah != null ? `${Number(laptop.batteryMah).toLocaleString('id-ID')} mAh` : '—'}
            </strong>
          </div>
          <div className="spec-pill" title="Bobot laptop">
            <span style={{ color: 'var(--color-slate-400)' }}>Berat:</span>
            <strong style={{ color: 'var(--color-white-50)' }}>{laptop.weight != null ? `${laptop.weight} kg` : '—'}</strong>
          </div>
          <div className="spec-pill" title="Skor layar pada skala 1 sampai 5">
            <span style={{ color: 'var(--color-slate-400)' }}>Layar:</span>
            <strong style={{ color: 'var(--color-white-50)' }}>
              {laptop.displayScore != null ? `${Number(laptop.displayScore).toFixed(2)}/5` : '—'}
            </strong>
          </div>
        </div>

        {(laptop.processorName || laptop.specs?.cpuDetail || laptop.screen || laptop.specs?.screen) && (
          <div style={{ marginTop: '14px', fontSize: '0.8rem', color: 'var(--color-slate-400)' }}>
            <span style={{ color: 'var(--color-slate-300)' }}>
              {laptop.processorName || laptop.specs?.cpuDetail || ''}
            </span>
            {(laptop.screen || laptop.specs?.screen) ? ` • ${laptop.screen || laptop.specs?.screen}` : ''}
          </div>
        )}
      </div>

      <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: '14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
        {isRanked ? (
          <div>
            <span style={{ fontSize: '0.75rem', color: 'var(--color-slate-400)', display: 'block' }}>Skor Preferensi</span>
            <span className="score-value" style={{ fontWeight: 800, fontSize: '1.05rem', color: 'var(--color-cyan-400)' }}>
              {scoreDisplay} ({rankInfo.scorePercentage ?? 0}%)
            </span>
          </div>
        ) : (
          <span className="badge badge-dummy">
            {laptop.isDemo ? 'Data Demo' : 'Belum Diranking'}
          </span>
        )}

        <div style={{ display: 'flex', gap: '6px' }}>
          {onToggleCompare && (
            <button
              type="button"
              className={`btn btn-sm ${isCompared ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => onToggleCompare(laptop.id)}
              aria-label={isCompared ? `Hapus ${title} dari perbandingan` : `Tambah ${title} ke perbandingan`}
              title={isCompared ? 'Hapus dari perbandingan' : 'Bandingkan laptop'}
            >
              {isCompared ? '✓' : '+'}
            </button>
          )}
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => onSelect(laptop.id)}
            aria-label={`Lihat Analisis Detail untuk ${title}`}
          >
            <span>Detail Analisis</span>
            <Icon name="chevronRight" size={14} />
          </button>
        </div>
      </div>
    </article>
  );
}
