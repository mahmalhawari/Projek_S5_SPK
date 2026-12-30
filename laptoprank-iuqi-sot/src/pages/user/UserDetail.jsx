import React, { useEffect, useState } from 'react';
import { useLaptop } from '../../lib/laptopContext.jsx';
import { Icon } from '../../components/common/Icons.jsx';
import { formatCurrencyIDR } from '../../domain/scoring.js';
import { LaptopImage } from '../../components/laptop/LaptopImage.jsx';

export function UserDetail({ laptopId, onBack }) {
  const { laptops, sawResult, criteriaDefinitions, loadLaptopDetail } = useLaptop();
  const cachedLaptop = laptops.find(l => l.id === laptopId) ?? null;

  const [detailLaptop, setDetailLaptop] = useState(cachedLaptop);
  const [loading, setLoading] = useState(!cachedLaptop);
  const [detailError, setDetailError] = useState(null);

  useEffect(() => {
    let active = true;
    setDetailError(null);
    if (!cachedLaptop) setLoading(true);

    loadLaptopDetail(laptopId).then(res => {
      if (!active) return;
      if (res.success && res.laptop) {
        setDetailLaptop(res.laptop);
      } else if (!cachedLaptop) {
        setDetailError(res.error || 'Data laptop tidak ditemukan di server.');
      }
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [laptopId, loadLaptopDetail]); // eslint-disable-line react-hooks/exhaustive-deps

  const laptop = detailLaptop || cachedLaptop;
  const rankInfo = sawResult?.rankings?.find(r => r.id === laptopId);

  if (loading && !laptop) {
    return (
      <div className="user-page-container">
        <button className="btn btn-ghost btn-sm" onClick={onBack} style={{ marginBottom: '16px' }}>
          <Icon name="arrowLeft" size={16} /><span>Kembali</span>
        </button>
        <div className="panel empty-state" role="status">
          <h3>Memuat Detail Laptop...</h3>
          <p style={{ color: 'var(--color-slate-400)' }}>Mengambil spesifikasi lengkap dari backend.</p>
        </div>
      </div>
    );
  }

  if (!laptop) {
    return (
      <div className="user-page-container">
        <button className="btn btn-ghost btn-sm" onClick={onBack} style={{ marginBottom: '16px' }}>
          <Icon name="arrowLeft" size={16} /><span>Kembali</span>
        </button>
        <div className="panel empty-state">
          <h3>Laptop tidak ditemukan</h3>
          {detailError && <p style={{ color: 'var(--color-slate-400)', marginTop: '6px' }}>{detailError}</p>}
        </div>
      </div>
    );
  }

  const formatVal = (cId, val) => {
    if (val == null || !Number.isFinite(Number(val))) return '—';
    const num = Number(val);
    if (cId === 'price') return formatCurrencyIDR(num);
    if (cId === 'ram') return `${num} GB`;
    if (cId === 'ssd') return `${num} GB`;
    if (cId === 'batteryMah') return `${num.toLocaleString('id-ID')} mAh`;
    if (cId === 'weight') return `${num} kg`;
    if (cId === 'processorScore') return `Skala ${num}/5 (ilustratif)`;
    if (cId === 'displayScore') return `${num.toFixed(2)}/5 (ilustratif)`;
    return num.toFixed(4);
  };

    const largestContribution = rankInfo && criteriaDefinitions.reduce((largest, criterion) => {
      const value = Number(rankInfo.contributions?.[criterion.id] ?? 0);
      return !largest || value > largest.value ? { criterion, value } : largest;
    }, null);

    return (
      <div className="user-page-container">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
            <button className="btn btn-ghost btn-sm" onClick={onBack}>
              <Icon name="arrowLeft" size={16} /><span>Kembali</span>
            </button>
          </div>

          {/* Banner */}
          <div className="panel" style={{ marginBottom: '24px', background: 'linear-gradient(135deg,#131F33,#0f1828)' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '16px' }}>
              <LaptopImage imageUrl={laptop.imageUrl} alt={`${laptop.brand || ''} ${laptop.model || laptop.name || 'Laptop'}`.trim()} height={220} width="min(100%, 320px)" />
              <div>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <span className="laptop-brand">{laptop.brand || '—'}</span>
                  {laptop.isDemo && <span className="badge badge-dummy">Data Demo</span>}
                </div>
                <h1 style={{ fontSize: '1.5rem', color: 'var(--color-white-50)', marginTop: '2px' }}>{laptop.model || laptop.name}</h1>
                {laptop.sku && <div style={{ fontSize: '0.8rem', color: 'var(--color-slate-400)', marginTop: '2px' }}>SKU: {laptop.sku}</div>}
                <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--color-white-50)', marginTop: '6px' }}>
                  {laptop.price != null ? formatCurrencyIDR(laptop.price) : '—'}
                </div>
              </div>
              {rankInfo && (
                  <div style={{ padding: '14px 20px', background: 'var(--color-muted-panel)', borderRadius: 'var(--radius-lg)', textAlign: 'center' }}>
                    <div className={`badge-rank ${rankInfo.rank === 1 ? 'badge-rank-1' : rankInfo.rank === 2 ? 'badge-rank-2' : rankInfo.rank === 3 ? 'badge-rank-3' : 'badge-rank-default'}`}
                      style={{ width: '48px', height: '48px', fontSize: '1.2rem', margin: '0 auto 8px' }}>#{rankInfo.rank}</div>
                    <div style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--color-cyan-400)' }}>{rankInfo.displayScoreFormatted}</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--color-slate-400)' }}>{rankInfo.scorePercentage}% kesesuaian</div>
                  </div>
          )}
                </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: '14px', marginTop: '20px', paddingTop: '18px', borderTop: '1px solid var(--color-border)' }}>
                      {[
                        { l: 'CPU (C2)', v: laptop.processorScore != null ? `${laptop.processorScore}/5` : '—', s: laptop.processorName },
                        { l: 'RAM (C3)', v: laptop.ram != null ? `${laptop.ram} GB` : '—' },
                        { l: 'SSD (C4)', v: laptop.ssd != null ? `${laptop.ssd} GB` : '—' },
                        { l: 'Baterai (C5)', v: laptop.batteryMah != null ? `${Number(laptop.batteryMah).toLocaleString('id-ID')} mAh` : '—' },
                        { l: 'Berat (C6)', v: laptop.weight != null ? `${laptop.weight} kg` : '—' },
                        { l: 'Layar (C7)', v: laptop.displayScore != null ? `${Number(laptop.displayScore).toFixed(2)}/5` : '—' },
                      ].map(sp => (
                        <div key={sp.l}>
                          <div style={{ fontSize: '0.72rem', color: 'var(--color-slate-400)' }}>{sp.l}</div>
                          <div style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--color-white-50)' }}>{sp.v ?? '—'}</div>
                          {sp.s && <div style={{ fontSize: '0.7rem', color: 'var(--color-slate-400)' }}>{sp.s}</div>}
                        </div>
          ))}
                  </div>
                  {laptop.description && (
                    <p style={{ marginTop: '16px', fontSize: '0.86rem', color: 'var(--color-slate-300)', lineHeight: '1.6' }}>
                      {laptop.description}
                    </p>
                  )}
                </div>

                  {/* Breakdown SAW */ }
      {rankInfo && sawResult ? (
                  <div className="panel" style={{ marginBottom: '20px' }}>
                    <div className="panel-header">
                      <h2 className="panel-title"><Icon name="sparkles" size={16} style={{ color: 'var(--color-cyan-400)' }} />Analisis Kontribusi SAW</h2>
                    </div>
                      <div style={{ padding: '10px 14px', background: 'var(--color-muted-panel)', borderRadius: 'var(--radius-md)', borderLeft: '4px solid var(--color-cyan-400)', marginBottom: '14px', fontSize: '0.84rem', color: 'var(--color-slate-300)' }}>
                        Skor total <strong style={{ color: 'var(--color-cyan-400)' }}>{rankInfo.displayScoreFormatted}</strong> diperoleh dari penjumlahan {criteriaDefinitions.length} kontribusi kriteria di bawah ini.
                      </div>
                          { largestContribution && (
                            <p role="status" style={{ marginBottom: '14px', color: 'var(--color-slate-300)', fontSize: '0.84rem', lineHeight: '1.6' }}>
                              Kontribusi terbesar berasal dari <strong>{largestContribution.criterion.name}</strong>:
                              {' '}{largestContribution.value.toFixed(4)} dari skor total, dengan bobot {sawResult.weightsUsed?.[largestContribution.criterion.id] ?? 0}%.
                              Nilai {formatVal(largestContribution.criterion.id, rankInfo.rawValues?.[largestContribution.criterion.id])}
                              {' '}dinormalisasi menjadi {Number(rankInfo.normalizedValues?.[largestContribution.criterion.id] ?? 0).toFixed(4)}.
                            </p>
                          )}
                        <div className="table-wrapper">
                          <table className="data-table">
                            <thead>
                              <tr><th>Kriteria</th><th>Tipe</th><th>Nilai</th><th>r_ij</th><th>w_j</th><th>Kontribusi</th><th>Proporsi</th></tr>
                            </thead>
                            <tbody>
                              {criteriaDefinitions.map(c => {
                                const norm = Number(rankInfo.normalizedValues?.[c.id] ?? 0);
                                const wj = Number(sawResult.weightsDecimal?.[c.id] ?? 0);
                                const contrib = Number(rankInfo.contributions?.[c.id] ?? 0);
                                const pct = rankInfo.unroundedScore > 0 ? (contrib / rankInfo.unroundedScore) * 100 : 0;
                                return (
                                  <tr key={c.id}>
                                    <td style={{ fontWeight: 600, fontSize: '0.88rem' }}>{c.name}<div style={{ fontSize: '0.7rem', color: 'var(--color-slate-400)' }}>{c.code}</div></td>
                                    <td>{c.type === 'cost' ? <span className="badge badge-cost">Cost</span> : <span className="badge badge-benefit">Benefit</span>}</td>
                                    <td className="numeric-data">{formatVal(c.id, rankInfo.rawValues?.[c.id])}</td>
                                    <td className="numeric-data" style={{ color: 'var(--color-cyan-400)' }}>{norm.toFixed(4)}</td>
                                    <td className="numeric-data">{wj.toFixed(4)}</td>
                                    <td className="numeric-data"><strong>{contrib.toFixed(4)}</strong></td>
                                    <td>
                                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                          <div style={{ flex: 1, height: '7px', background: 'var(--color-navy-950)', borderRadius: '4px', overflow: 'hidden' }}>
                                            <div style={{ width: `${Math.min(norm * 100, 100)}%`, height: '100%', background: c.type === 'cost' ? 'var(--color-rose-400)' : 'var(--color-blue-500)', borderRadius: '4px' }} />
                                          </div>
                                          <span style={{ fontSize: '0.7rem', color: 'var(--color-slate-400)', minWidth: '32px' }}>{pct.toFixed(0)}%</span>
                                        </div>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                            <tfoot>
                              <tr style={{ background: '#0e1728', fontWeight: 700 }}>
                                <td colSpan={5} style={{ textAlign: 'right', color: 'var(--color-slate-300)' }}>Total V_i:</td>
                                <td className="numeric-data" style={{ color: 'var(--color-cyan-400)', fontSize: '1.05rem' }}>{rankInfo.displayScoreFormatted}</td>
                                <td><span className="badge badge-benefit">100%</span></td>
                              </tr>
                            </tfoot>
                          </table>
                        </div>
                      </div>
                    ) : (
                    <div className="panel" role="status" style={{ marginBottom: '20px' }}>
                      <p style={{ color: 'var(--color-slate-400)', fontSize: '0.88rem' }}>
                        Laptop ini belum masuk dalam daftar pemeringkatan SAW aktif (misalnya ditandai sebagai data demo atau memiliki kriteria yang belum lengkap).
                      </p>
                    </div>
      )}
                  </div>
                );
}
