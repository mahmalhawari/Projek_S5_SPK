import React, { useState } from 'react';
import { useLaptop } from '../../lib/laptopContext.jsx';
import { Icon } from '../../components/common/Icons.jsx';
import { formatCurrencyIDR } from '../../domain/scoring.js';
import { LaptopImage } from '../../components/laptop/LaptopImage.jsx';

export function AdminCalculation({ onNavigate }) {
  const { sawResult, laptops, eligibleLaptops, weights, criteriaDefinitions, saveCalculationToHistory, loading } = useLaptop();
  const [activeTab, setActiveTab] = useState('decision');
  const [saveMsg, setSaveMsg] = useState('');

  const total = Object.values(weights).reduce((a, b) => a + (Number(b) || 0), 0);
  const isWeightValid = Math.abs(total - 100) < 0.001;

  function handleSave() {
    const res = saveCalculationToHistory();
    setSaveMsg(res.success ? 'Hasil berhasil disimpan ke riwayat.' : res.error);
    setTimeout(() => setSaveMsg(''), 3000);
  }

  const formatVal = (criterionId, val) => {
    if (val == null) return '—';
    if (criterionId === 'price') return formatCurrencyIDR(val);
    if (criterionId === 'ram')   return `${val} GB`;
    if (criterionId === 'ssd')   return `${val} GB`;
    if (criterionId === 'batteryMah') return `${Number(val).toLocaleString('id-ID')} mAh`;
    if (criterionId === 'weight') return `${val} kg`;
    return Number(val).toFixed(2);
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="page-header-info">
          <h1><Icon name="calculator" size={26} style={{ color: 'var(--color-cyan-400)' }} /><span>Perhitungan Metode SAW</span></h1>
          <p>Transparansi seluruh tahapan komputasi SAW — matriks keputusan, normalisasi, pembobotan, dan nilai preferensi.</p>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button className="btn btn-secondary btn-sm" onClick={() => onNavigate('weights')}>
            <Icon name="sliders" size={14} /><span>Ubah Bobot</span>
          </button>
          <button className="btn btn-primary btn-sm" onClick={() => onNavigate('ranking')}>
            <Icon name="trophy" size={14} /><span>Lihat Peringkat</span>
          </button>
        </div>
      </div>

      {/* Validasi Pra-Kalkulasi */}
      {!isWeightValid && (
        <div className="alert-box alert-danger" style={{ marginBottom: '20px' }}>
          <Icon name="alert" size={18} style={{ flexShrink: 0 }} />
          <div>
            <strong>Bobot tidak valid ({total.toFixed(1)}%)</strong> — Total bobot harus tepat 100% sebelum kalkulasi dapat ditampilkan.
            <button className="btn btn-sm" style={{ marginTop: '8px', background: 'var(--color-danger-bg)', color: 'var(--color-danger)', border: '1px solid var(--color-danger-border)' }} onClick={() => onNavigate('weights')}>
              Perbaiki Bobot
            </button>
          </div>
        </div>
      )}

      {loading && !sawResult?.isValid && (
        <div className="alert-box alert-info" role="status" style={{ marginBottom: '20px' }}>
          <Icon name="calculator" size={18} style={{ flexShrink: 0 }} />
          <div>Memuat matriks perhitungan SAW dari backend...</div>
        </div>
      )}

      {!loading && eligibleLaptops.length === 0 && !sawResult?.isValid && (
        <div className="alert-box alert-warning" style={{ marginBottom: '20px' }}>
          <Icon name="alert" size={18} style={{ flexShrink: 0 }} />
          <div>Tidak ada alternatif laptop yang layak penelitian. Tambah data laptop non-demo dengan 7 kriteria lengkap.</div>
        </div>
      )}

      {sawResult?.isValid && (
        <>
          {/* Info Bobot Aktif */}
          <div className="panel" style={{ marginBottom: '20px' }}>
            <div className="panel-header">
              <h3 className="panel-title" style={{ fontSize: '0.95rem' }}>
                <Icon name="sliders" size={16} style={{ color: 'var(--color-cyan-400)' }} />
                Bobot Aktif Digunakan
              </h3>
              {saveMsg && <span className="badge badge-benefit">{saveMsg}</span>}
              <button className="btn btn-secondary btn-sm" onClick={handleSave}>
                <Icon name="check" size={14} /><span>Simpan Hasil</span>
              </button>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {criteriaDefinitions.map(c => (
                <div key={c.id} style={{ padding: '6px 12px', background: 'var(--color-muted-panel)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--color-border)', fontSize: '0.82rem' }}>
                  <span className="badge badge-dummy" style={{ marginRight: '6px', fontSize: '0.7rem' }}>{c.code}</span>
                  <strong style={{ color: 'var(--color-white-50)' }}>{weights[c.id]}%</strong>
                  <span style={{ color: 'var(--color-slate-400)', marginLeft: '4px' }}>
                    (w={sawResult.weightsDecimal[c.id]?.toFixed(2)})
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Tab Selector */}
          <div style={{ display: 'flex', gap: '4px', marginBottom: '20px', background: 'var(--color-navy-950)', padding: '4px', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', flexWrap: 'wrap' }}>
            {[
              { id: 'decision',   label: '① Matriks Keputusan (X)' },
              { id: 'normalized', label: '② Matriks Normalisasi (R)' },
              { id: 'weighted',   label: '③ Matriks Terbobot' },
              { id: 'score',      label: '④ Nilai Preferensi (V)' },
            ].map(t => (
              <button key={t.id} className={`btn btn-sm ${activeTab === t.id ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => setActiveTab(t.id)}>{t.label}</button>
            ))}
          </div>

          {/* Penjelasan tab */}
          <div style={{ padding: '12px 16px', background: 'var(--color-muted-panel)', borderRadius: 'var(--radius-md)', borderLeft: '4px solid var(--color-blue-500)', marginBottom: '16px', fontSize: '0.85rem', color: 'var(--color-slate-300)' }}>
            {activeTab === 'decision'   && <><strong>Matriks Keputusan (X):</strong> Nilai asli setiap alternatif pada setiap kriteria. Baris bawah menampilkan nilai ekstrem (Min untuk Cost, Max untuk Benefit).</>}
            {activeTab === 'normalized' && <><strong>Matriks Normalisasi (R):</strong> Benefit: r = x / max(x) | Cost: r = min(x) / x. Semua nilai dalam rentang 0–1.</>}
            {activeTab === 'weighted'   && <><strong>Matriks Terbobot:</strong> Kontribusi tiap kriteria = w_j × r_ij. Bobot w_j = persen / 100.</>}
            {activeTab === 'score'      && <><strong>Nilai Preferensi (V):</strong> V_i = Σ(w_j × r_ij). Diurutkan dari terbesar. Pembulatan hanya untuk tampilan.</>}
          </div>

          {/* Tab 1: Matriks Keputusan */}
          {activeTab === 'decision' && (
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Alternatif</th>
                    {criteriaDefinitions.map(c => (
                      <th key={c.id}>
                        {c.code}<br />
                        <span style={{ fontSize: '0.7rem', fontWeight: 400, color: 'var(--color-slate-400)' }}>{c.name}</span><br />
                        <span className={`badge ${c.type === 'cost' ? 'badge-cost' : 'badge-benefit'}`} style={{ fontSize: '0.65rem' }}>{c.type}</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {sawResult.decisionMatrix.map(row => (
                    <tr key={row.id}>
                      <td><div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><LaptopImage imageUrl={laptops.find(laptop => String(laptop.id) === String(row.id))?.imageUrl} alt={`Gambar ${row.name}`} width={52} height={40} /><span style={{ fontWeight: 600 }}>{row.name}<br /><span style={{ fontSize: '0.72rem', color: 'var(--color-slate-400)' }}>{row.brand}</span></span></div></td>
                      {criteriaDefinitions.map(c => (
                        <td key={c.id} className="numeric-data">{formatVal(c.id, row.values[c.id])}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr style={{ background: '#0e1728', fontWeight: 700 }}>
                    <td style={{ color: 'var(--color-cyan-400)' }}>Nilai Ekstrem</td>
                    {criteriaDefinitions.map(c => (
                      <td key={c.id} className="numeric-data" style={{ color: c.type === 'cost' ? 'var(--color-rose-400)' : 'var(--color-emerald-400)' }}>
                        {c.type === 'cost' ? 'Min: ' : 'Max: '}{formatVal(c.id, sawResult.extremes[c.id]?.targetValue)}
                      </td>
                    ))}
                  </tr>
                </tfoot>
              </table>
            </div>
          )}

          {/* Tab 2: Normalisasi */}
          {activeTab === 'normalized' && (
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Alternatif</th>
                    {criteriaDefinitions.map(c => <th key={c.id}>{c.code}<br /><span style={{ fontSize: '0.7rem', color: 'var(--color-slate-400)', fontWeight: 400 }}>{c.name}</span></th>)}
                  </tr>
                </thead>
                <tbody>
                  {sawResult.normalizedMatrix.map(row => (
                    <tr key={row.id}>
                      <td><div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><LaptopImage imageUrl={laptops.find(laptop => String(laptop.id) === String(row.id))?.imageUrl} alt={`Gambar ${row.name}`} width={52} height={40} /><span style={{ fontWeight: 600 }}>{row.name}</span></div></td>
                      {criteriaDefinitions.map(c => (
                        <td key={c.id} className="numeric-data" style={{ color: 'var(--color-cyan-400)' }}>
                          {row.values[c.id]?.toFixed(4) ?? '—'}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr style={{ background: '#0e1728', fontWeight: 700 }}>
                    <td style={{ color: 'var(--color-slate-300)' }}>Bobot (w_j)</td>
                    {criteriaDefinitions.map(c => (
                      <td key={c.id} className="numeric-data" style={{ color: 'var(--color-white-50)' }}>
                        {sawResult.weightsDecimal[c.id]?.toFixed(4)}
                      </td>
                    ))}
                  </tr>
                </tfoot>
              </table>
            </div>
          )}

          {/* Tab 3: Terbobot */}
          {activeTab === 'weighted' && (
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Alternatif</th>
                    {criteriaDefinitions.map(c => <th key={c.id}>{c.code} × w_j<br /><span style={{ fontSize: '0.7rem', color: 'var(--color-slate-400)', fontWeight: 400 }}>{c.name}</span></th>)}
                    <th>Σ Kontribusi</th>
                  </tr>
                </thead>
                <tbody>
                  {sawResult.weightedMatrix.map(row => (
                    <tr key={row.id}>
                      <td><div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><LaptopImage imageUrl={laptops.find(laptop => String(laptop.id) === String(row.id))?.imageUrl} alt={`Gambar ${row.name}`} width={52} height={40} /><span style={{ fontWeight: 600 }}>{row.name}</span></div></td>
                      {criteriaDefinitions.map(c => (
                        <td key={c.id} className="numeric-data">{row.values[c.id]?.toFixed(4) ?? '—'}</td>
                      ))}
                      <td className="numeric-data">
                        <strong style={{ color: 'var(--color-cyan-400)', fontSize: '1rem' }}>{row.totalScore?.toFixed(4)}</strong>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Tab 4: Nilai Preferensi */}
          {activeTab === 'score' && (
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Peringkat</th>
                    <th>Alternatif</th>
                    <th>V_i (Presisi Penuh)</th>
                    <th>V_i (4 Desimal)</th>
                    <th>%</th>
                  </tr>
                </thead>
                <tbody>
                  {sawResult.rankings.map(item => (
                    <tr key={item.id} style={{ background: item.rank === 1 ? 'rgba(245,158,11,0.05)' : undefined }}>
                      <td>
                        <div className={`badge-rank ${item.rank===1?'badge-rank-1':item.rank===2?'badge-rank-2':item.rank===3?'badge-rank-3':'badge-rank-default'}`}
                          style={{ width: '32px', height: '32px' }}>#{item.rank}</div>
                      </td>
                      <td><div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><LaptopImage imageUrl={item.imageUrl} alt={`Gambar ${item.name}`} width={52} height={40} /><span style={{ fontWeight: 600 }}>{item.name}<br /><span style={{ fontSize: '0.72rem', color: 'var(--color-slate-400)' }}>{item.brand}</span></span></div></td>
                      <td className="numeric-data" style={{ fontFamily: 'var(--font-mono)', fontSize: '0.82rem', color: 'var(--color-slate-300)' }}>
                        {item.unroundedScore}
                      </td>
                      <td className="numeric-data">
                        <strong style={{ color: 'var(--color-cyan-400)', fontSize: '1.05rem' }}>{item.displayScoreFormatted}</strong>
                      </td>
                      <td className="numeric-data">
                        <span className="badge badge-benefit">{item.scorePercentage}%</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {!sawResult?.isValid && isWeightValid && eligibleLaptops.length > 0 && (
        <div className="panel">
          <p style={{ color: 'var(--color-danger)' }}>Kalkulasi SAW tidak valid: {sawResult?.errors?.[0]}</p>
        </div>
      )}
    </div>
  );
}
