import React from 'react';
import { useLaptop } from '../../lib/laptopContext.jsx';
import { Icon } from '../../components/common/Icons.jsx';
import { formatCurrencyIDR } from '../../domain/scoring.js';
import { LaptopImage } from '../../components/laptop/LaptopImage.jsx';

export function UserCompare({ onNavigate, onSelectLaptop }) {
  const { laptops, rankMap, comparedIds, toggleCompare, clearCompare, sawResult, loading } = useLaptop();
  const compared = laptops.filter(l => comparedIds.includes(l.id));

  const validNums = (arr, fn) => arr.map(fn).filter(v => typeof v === 'number' && Number.isFinite(v));
  const maxVal = (arr, fn) => {
    const nums = validNums(arr, fn);
    return nums.length ? Math.max(...nums) : null;
  };
  const minVal = (arr, fn) => {
    const nums = validNums(arr, fn);
    return nums.length ? Math.min(...nums) : null;
  };

  const bestPrice = compared.length ? minVal(compared, l => l.price) : null;
  const bestRam = compared.length ? maxVal(compared, l => l.ram) : null;
  const bestSsd = compared.length ? maxVal(compared, l => l.ssd) : null;
  const bestCpu = compared.length ? maxVal(compared, l => l.processorScore) : null;
  const bestBatt = compared.length ? maxVal(compared, l => l.batteryMah) : null;
  const bestWt = compared.length ? minVal(compared, l => l.weight) : null;
  const bestDisp = compared.length ? maxVal(compared, l => l.displayScore) : null;

  function quickTop(n) {
    if (!sawResult?.rankings?.length) return;
    sawResult.rankings.slice(0, n).forEach(r => {
      if (!comparedIds.includes(r.id)) toggleCompare(r.id);
    });
  }

  return (
    <div className="user-page-container">
      <div className="page-header">
        <div className="page-header-info">
          <h1><Icon name="sliders" size={26} style={{ color: 'var(--color-cyan-400)' }} /><span>Perbandingan Laptop</span></h1>
          <p>Bandingkan hingga 3 laptop secara berdampingan.</p>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          {compared.length > 0 && (
            <button className="btn btn-ghost btn-sm" onClick={clearCompare} style={{ color: 'var(--color-slate-400)' }}>
              <Icon name="close" size={14} /><span>Bersihkan</span>
            </button>
          )}
          <button className="btn btn-secondary btn-sm" onClick={() => onNavigate('catalog')}>
            <Icon name="laptop" size={14} /><span>Pilih dari Katalog</span>
          </button>
        </div>
      </div>

        { loading && laptops.length === 0 ? (
          <div className="empty-state panel" role="status">
            <h3 style={{ color: 'var(--color-white-50)' }}>Memuat Data Perbandingan...</h3>
          </div>
        ) : compared.length === 0 ? (
          <div className="empty-state panel" style={{ padding: '40px' }}>
            <Icon name="sliders" size={48} className="empty-icon" style={{ color: 'var(--color-cyan-400)' }} />
            <h3 style={{ color: 'var(--color-white-50)' }}>Belum Ada Laptop Dipilih</h3>
            <p style={{ color: 'var(--color-slate-400)', maxWidth: '400px', margin: '8px auto 16px' }}>
              Pilih laptop dari katalog atau gunakan shortcut di bawah untuk membandingkan peringkat teratas.
            </p>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
              <button className="btn btn-primary" onClick={() => quickTop(2)} disabled={!sawResult?.rankings?.length}>
                Bandingkan Top 2
              </button>
              <button className="btn btn-secondary" onClick={() => quickTop(3)} disabled={!sawResult?.rankings?.length}>
                Bandingkan Top 3
              </button>
            </div>
          </div>
        ) : (
          <div>
            {compared.length < 3 && (
              <div style={{ textAlign: 'right', marginBottom: '12px' }}>
                <button className="btn btn-ghost btn-sm" onClick={() => onNavigate('catalog')} style={{ color: 'var(--color-cyan-400)' }}>
                  + Tambah laptop dari katalog
                </button>
              </div>
            )}
            <div className="table-wrapper panel" style={{ padding: 0, overflowX: 'auto' }}>
              <table className="data-table" style={{ minWidth: '600px' }}>
                <thead>
                  <tr>
                    <th style={{ width: '180px', background: 'var(--color-navy-950)' }}>Parameter</th>
                    {compared.map(l => {
                      const rank = rankMap[l.id];
                      return (
                        <th key={l.id} style={{ textAlign: 'center', background: 'var(--color-navy-950)', minWidth: '200px' }}>
                          <LaptopImage imageUrl={l.imageUrl} alt={`Gambar ${l.brand || ''} ${l.model || l.name}`} width="100%" height={100} />
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '6px' }}>
                            <span className="laptop-brand">{l.brand || '—'}</span>
                            <button className="btn btn-ghost btn-sm" onClick={() => toggleCompare(l.id)}
                              style={{ padding: '2px 6px', color: 'var(--color-danger)' }} title="Hapus dari perbandingan">
                              <Icon name="close" size={13} />
                            </button>
                          </div>
                          <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--color-white-50)', marginBottom: '4px' }}>{l.model || l.name}</div>
                          {rank && (
                            <span className={`badge-rank ${rank.rank === 1 ? 'badge-rank-1' : rank.rank === 2 ? 'badge-rank-2' : rank.rank === 3 ? 'badge-rank-3' : 'badge-rank-default'}`}
                              style={{ width: '24px', height: '24px', fontSize: '0.72rem', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                              #{rank.rank}
                            </span>
                          )}
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {/* Skor SAW */}
                  <tr style={{ background: 'rgba(34,211,238,0.04)' }}>
                    <td style={{ fontWeight: 600 }}>Skor SAW (V_i)</td>
                    {compared.map(l => {
                      const r = rankMap[l.id];
                      return (
                        <td key={l.id} style={{ textAlign: 'center' }}>
                          {r ? (
                            <>
                              <div style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--color-cyan-400)' }}>{r.displayScoreFormatted}</div>
                              <span className="badge badge-benefit" style={{ fontSize: '0.7rem' }}>{r.scorePercentage}%</span>
                            </>
                          ) : '—'}
                        </td>
                      );
                    })}
                  </tr>
                  {[
                    {
                      label: 'Harga (C1)', badge: 'badge-cost', bLabel: 'Cost',
                      fn: l => ({ val: l.price != null ? formatCurrencyIDR(l.price) : '—', isBest: bestPrice !== null && l.price === bestPrice })
                    },
                    {
                      label: 'CPU Skor (C2)', badge: 'badge-benefit', bLabel: 'Benefit',
                      fn: l => ({ val: l.processorScore != null ? `${l.processorScore}/5` : '—', sub: l.processorBenchmark?.toLocaleString('id-ID'), isBest: bestCpu !== null && l.processorScore === bestCpu })
                    },
                    {
                      label: 'RAM (C3)', badge: 'badge-benefit', bLabel: 'Benefit',
                      fn: l => ({ val: l.ram != null ? `${l.ram} GB` : '—', isBest: bestRam !== null && l.ram === bestRam })
                    },
                    {
                      label: 'SSD (C4)', badge: 'badge-benefit', bLabel: 'Benefit',
                      fn: l => ({ val: l.ssd != null ? `${l.ssd} GB` : '—', isBest: bestSsd !== null && l.ssd === bestSsd })
                    },
                    {
                      label: 'Baterai (C5)', badge: 'badge-benefit', bLabel: 'Benefit',
                      fn: l => ({ val: l.batteryMah != null ? `${Number(l.batteryMah).toLocaleString('id-ID')} mAh` : '—', isBest: bestBatt !== null && l.batteryMah === bestBatt })
                    },
                    {
                      label: 'Berat (C6)', badge: 'badge-cost', bLabel: 'Cost',
                      fn: l => ({ val: l.weight != null ? `${l.weight} kg` : '—', isBest: bestWt !== null && l.weight === bestWt })
                    },
                    {
                      label: 'Kualitas Layar (C7)', badge: 'badge-benefit', bLabel: 'Benefit',
                      fn: l => ({
                        val: l.displayScore != null ? `${Number(l.displayScore).toFixed(2)}/5` : '—',
                        sub: l.resolutionScore != null ? `R:${l.resolutionScore} P:${l.panelScore} B:${l.brightnessScore}` : null,
                        isBest: bestDisp !== null && l.displayScore === bestDisp
                      })
                    },
                  ].map(row => (
                    <tr key={row.label}>
                      <td style={{ fontWeight: 600 }}>
                        <div>{row.label}</div>
                        <span className={`badge ${row.badge}`} style={{ fontSize: '0.65rem' }}>{row.bLabel}</span>
                      </td>
                      {compared.map(l => {
                        const { val, sub, isBest } = row.fn(l);
                        return (
                          <td key={l.id} style={{ textAlign: 'center', background: isBest ? 'rgba(52,211,153,0.07)' : undefined }}>
                            <div style={{ fontWeight: 600, color: 'var(--color-white-50)' }}>{val ?? '—'}</div>
                            {sub && <div style={{ fontSize: '0.72rem', color: 'var(--color-slate-400)', marginTop: '2px' }}>{sub}</div>}
                            {isBest && <div style={{ fontSize: '0.68rem', color: 'var(--color-emerald-400)', marginTop: '2px' }}>✓ Terbaik</div>}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                  {/* Aksi */}
                  <tr>
                    <td style={{ fontWeight: 600 }}>Detail SAW</td>
                    {compared.map(l => (
                      <td key={l.id} style={{ textAlign: 'center' }}>
                        <button className="btn btn-secondary btn-sm" onClick={() => onSelectLaptop(l.id)} style={{ width: '100%' }}>
                          Lihat Analisis
                        </button>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}
    </div>
  );
}
