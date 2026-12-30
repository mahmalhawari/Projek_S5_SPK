import React, { useEffect, useState } from 'react';
import { useLaptop } from '../../lib/laptopContext.jsx';
import { Icon } from '../../components/common/Icons.jsx';
import { formatCurrencyIDR } from '../../domain/scoring.js';

export function AdminDetail({ laptopId, onBack, onNavigate }) {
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
        setDetailError(res.error || 'Data laptop tidak ditemukan.');
      }
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [laptopId, loadLaptopDetail]); // eslint-disable-line react-hooks/exhaustive-deps

  const laptop   = detailLaptop || cachedLaptop;
  const rankInfo = sawResult?.rankings?.find(r => r.id === laptopId);

  if (loading && !laptop) {
    return (
      <div className="page-container">
        <button className="btn btn-ghost btn-sm" onClick={onBack} style={{ marginBottom: '16px' }}>
          <Icon name="arrowLeft" size={16} /><span>Kembali</span>
        </button>
        <div className="panel empty-state" role="status">
          <h3>Memuat Detail Laptop...</h3>
        </div>
      </div>
    );
  }

  if (!laptop) {
    return (
      <div className="page-container">
        <button className="btn btn-ghost btn-sm" onClick={onBack} style={{ marginBottom: '16px' }}>
          <Icon name="arrowLeft" size={16} /><span>Kembali</span>
        </button>
        <div className="panel empty-state">
          <h3>Laptop tidak ditemukan</h3>
          {detailError && <p style={{ color: 'var(--color-slate-400)', margin: '8px 0' }}>{detailError}</p>}
          <button className="btn btn-secondary" onClick={onBack}>Kembali</button>
        </div>
      </div>
    );
  }

  const formatVal = (cId, val) => {
    if (val == null || !Number.isFinite(Number(val))) return '—';
    const num = Number(val);
    if (cId === 'price')      return formatCurrencyIDR(num);
    if (cId === 'ram')        return `${num} GB`;
    if (cId === 'ssd')        return `${num} GB`;
    if (cId === 'batteryMah') return `${num.toLocaleString('id-ID')} mAh`;
    if (cId === 'weight')     return `${num} kg`;
    return num.toFixed(4);
  };

  return (
    <div className="page-container">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
        <button className="btn btn-ghost btn-sm" onClick={onBack}>
          <Icon name="arrowLeft" size={16} /><span>Kembali</span>
        </button>
        <div style={{ display: 'flex', gap: '8px' }}>
          {rankInfo && (
            <button className="btn btn-secondary btn-sm" onClick={() => onNavigate('ranking')}>
              <Icon name="trophy" size={14} /><span>Lihat Peringkat</span>
            </button>
          )}
        </div>
      </div>

      {/* Header Laptop */}
      <div className="panel" style={{ marginBottom: '24px', background: 'linear-gradient(135deg,#131F33,#0f1828)', border: '1px solid var(--color-border)' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: '16px' }}>
          <div>
            <div style={{ display: 'flex', gap: '8px', marginBottom: '6px', flexWrap: 'wrap' }}>
              <span className="laptop-brand">{laptop.brand || '—'}</span>
              {laptop.researchEligible
                ? <span className="badge badge-benefit">Siap Hitung</span>
                : <span className="badge badge-cost">Belum Lengkap</span>}
            </div>
            <h1 style={{ fontSize: '1.5rem', color: 'var(--color-white-50)', marginBottom: '4px' }}>{laptop.model || laptop.name}</h1>
            {laptop.sku && <div style={{ fontSize: '0.8rem', color: 'var(--color-slate-400)' }}>SKU: {laptop.sku}</div>}
          </div>
          {rankInfo && (
            <div style={{ padding: '14px 20px', background: 'var(--color-muted-panel)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--color-border)', textAlign: 'center' }}>
              <div className={`badge-rank ${rankInfo.rank===1?'badge-rank-1':rankInfo.rank===2?'badge-rank-2':rankInfo.rank===3?'badge-rank-3':'badge-rank-default'}`}
                style={{ width: '48px', height: '48px', fontSize: '1.2rem', margin: '0 auto 8px' }}>#{rankInfo.rank}</div>
              <div style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--color-cyan-400)' }}>{rankInfo.displayScoreFormatted}</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--color-slate-400)' }}>{rankInfo.scorePercentage}% kesesuaian</div>
            </div>
          )}
        </div>

        {/* Spesifikasi Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: '14px', marginTop: '20px', paddingTop: '20px', borderTop: '1px solid var(--color-border)' }}>
          {[
            { label: 'Harga (C1)', value: laptop.price != null ? formatCurrencyIDR(laptop.price) : '—', badge: 'badge-cost', bLabel: 'Cost' },
            { label: 'Prosesor (C2)', value: laptop.processorScore != null ? `Skor ${laptop.processorScore}/5` : '—', sub: laptop.processorName, badge: 'badge-benefit', bLabel: 'Benefit' },
            { label: 'RAM (C3)', value: laptop.ram != null ? `${laptop.ram} GB` : '—', badge: 'badge-benefit', bLabel: 'Benefit' },
            { label: 'SSD (C4)', value: laptop.ssd != null ? `${laptop.ssd} GB` : '—', badge: 'badge-benefit', bLabel: 'Benefit' },
            { label: 'Baterai (C5)', value: laptop.batteryMah != null ? `${Number(laptop.batteryMah).toLocaleString('id-ID')} mAh` : '—', sub: laptop.batteryWh ? `${laptop.batteryWh} Wh` : null, badge: 'badge-benefit', bLabel: 'Benefit' },
            { label: 'Berat (C6)', value: laptop.weight != null ? `${laptop.weight} kg` : '—', badge: 'badge-cost', bLabel: 'Cost' },
            { label: 'Kualitas Layar (C7)', value: laptop.displayScore != null ? Number(laptop.displayScore).toFixed(2) : '—', sub: laptop.resolutionScore != null ? `R:${laptop.resolutionScore} P:${laptop.panelScore} B:${laptop.brightnessScore}` : null, badge: 'badge-benefit', bLabel: 'Benefit' },
          ].map(sp => (
            <div key={sp.label}>
              <div style={{ fontSize: '0.72rem', color: 'var(--color-slate-400)', marginBottom: '2px' }}>{sp.label}</div>
              <div style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--color-white-50)' }}>{sp.value ?? '—'}</div>
              {sp.sub && <div style={{ fontSize: '0.72rem', color: 'var(--color-slate-400)' }}>{sp.sub}</div>}
              <span className={`badge ${sp.badge}`} style={{ marginTop: '4px', fontSize: '0.65rem' }}>{sp.bLabel}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Breakdown Kontribusi SAW */}
      {rankInfo && sawResult && (
        <div className="panel" style={{ marginBottom: '24px' }}>
          <div className="panel-header">
            <h2 className="panel-title">
              <Icon name="sparkles" size={18} style={{ color: 'var(--color-cyan-400)' }} />
              Kontribusi Per Kriteria (SAW)
            </h2>
          </div>
          <div style={{ padding: '12px 16px', background: 'var(--color-muted-panel)', borderRadius: 'var(--radius-md)', borderLeft: '4px solid var(--color-cyan-400)', marginBottom: '16px', fontSize: '0.85rem', color: 'var(--color-slate-300)', lineHeight: '1.6' }}>
            Total skor preferensi <strong style={{ color: 'var(--color-cyan-400)' }}>{rankInfo.displayScoreFormatted}</strong> diperoleh dari penjumlahan kontribusi {criteriaDefinitions.length} kriteria berikut:
          </div>
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Kriteria</th><th>Tipe</th><th>Nilai Asli</th>
                  <th>r_ij (Normalisasi)</th><th>w_j (Bobot)</th><th>Kontribusi w_j × r_ij</th>
                  <th>Bar</th>
                </tr>
              </thead>
              <tbody>
                {criteriaDefinitions.map(c => {
                  const raw     = rankInfo.rawValues?.[c.id];
                  const norm    = Number(rankInfo.normalizedValues?.[c.id] ?? 0);
                  const wj      = Number(sawResult.weightsDecimal?.[c.id] ?? 0);
                  const contrib = Number(rankInfo.contributions?.[c.id] ?? 0);
                  const pct     = rankInfo.unroundedScore > 0 ? (contrib / rankInfo.unroundedScore) * 100 : 0;
                  return (
                    <tr key={c.id}>
                      <td>
                        <div style={{ fontWeight: 600, color: 'var(--color-white-50)', fontSize: '0.88rem' }}>{c.name}</div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--color-slate-400)' }}>{c.code}</div>
                      </td>
                      <td>{c.type === 'cost' ? <span className="badge badge-cost">Cost</span> : <span className="badge badge-benefit">Benefit</span>}</td>
                      <td className="numeric-data">{formatVal(c.id, raw)}</td>
                      <td className="numeric-data" style={{ color: 'var(--color-cyan-400)' }}>{norm.toFixed(4)}</td>
                      <td className="numeric-data">{wj.toFixed(4)}</td>
                      <td className="numeric-data"><strong style={{ color: 'var(--color-white-50)' }}>{contrib.toFixed(4)}</strong></td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <div style={{ flex: 1, height: '8px', background: 'var(--color-navy-950)', borderRadius: '4px', overflow: 'hidden' }}>
                            <div style={{ width: `${Math.min(norm * 100, 100)}%`, height: '100%', background: c.type === 'cost' ? 'var(--color-rose-400)' : 'var(--color-blue-500)', borderRadius: '4px' }} />
                          </div>
                          <span style={{ fontSize: '0.72rem', color: 'var(--color-slate-400)', minWidth: '36px' }}>{pct.toFixed(0)}%</span>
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
      )}

      {/* Metadata Teknis */}
      <div className="panel">
        <div className="panel-header"><h2 className="panel-title">Metadata & Sumber Data</h2></div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))', gap: '12px', fontSize: '0.82rem', color: 'var(--color-slate-300)' }}>
          {laptop.processorBenchmark != null && (
            <div><strong style={{ color: 'var(--color-white-50)' }}>Benchmark PassMark:</strong> {Number(laptop.processorBenchmark).toLocaleString('id-ID')} ({laptop.processorName})</div>
          )}
          {laptop.benchmarkSource && (
            <div><strong style={{ color: 'var(--color-white-50)' }}>Sumber Benchmark:</strong> <a href={laptop.benchmarkSource} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--color-blue-400)' }}>Link</a></div>
          )}
          {laptop.benchmarkVerifiedAt && (
            <div><strong style={{ color: 'var(--color-white-50)' }}>Tanggal Benchmark:</strong> {laptop.benchmarkVerifiedAt}</div>
          )}
          {laptop.batteryVoltage != null && (
            <div><strong style={{ color: 'var(--color-white-50)' }}>Tegangan Baterai:</strong> {laptop.batteryVoltage} V</div>
          )}
          {laptop.batteryWh != null && (
            <div><strong style={{ color: 'var(--color-white-50)' }}>Energi Baterai:</strong> {laptop.batteryWh} Wh</div>
          )}
          {laptop.screenResolution && (
            <div><strong style={{ color: 'var(--color-white-50)' }}>Resolusi:</strong> {laptop.screenResolution}</div>
          )}
          {laptop.panelType && (
            <div><strong style={{ color: 'var(--color-white-50)' }}>Panel:</strong> {laptop.panelType}</div>
          )}
          {laptop.screenBrightness != null && (
            <div><strong style={{ color: 'var(--color-white-50)' }}>Kecerahan:</strong> {laptop.screenBrightness} nit</div>
          )}
          {laptop.priceVerifiedAt && (
            <div><strong style={{ color: 'var(--color-white-50)' }}>Tanggal Verifikasi Harga:</strong> {laptop.priceVerifiedAt}</div>
          )}
          {laptop.sourceUrl && (
            <div><strong style={{ color: 'var(--color-white-50)' }}>Sumber Spesifikasi:</strong> <a href={laptop.sourceUrl} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--color-blue-400)' }}>Link</a></div>
          )}
          {laptop.priceSourceUrl && (
            <div><strong style={{ color: 'var(--color-white-50)' }}>Sumber Harga:</strong> <a href={laptop.priceSourceUrl} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--color-blue-400)' }}>Link</a></div>
          )}
        </div>
      </div>
    </div>
  );
}
