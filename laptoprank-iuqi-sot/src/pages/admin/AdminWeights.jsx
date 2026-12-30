import React, { useState, useEffect } from 'react';
import { useLaptop } from '../../lib/laptopContext.jsx';
import { Icon } from '../../components/common/Icons.jsx';

export function AdminWeights({ onNavigate }) {
  const {
    weights,
    saveOfficialAdminWeights,
    handleResetWeights,
    criteriaDefinitions,
    weightHistory,
    loading
  } = useLaptop();
  const [localWeights, setLocalWeights] = useState({ ...weights });
  const [saving, setSaving]             = useState(false);
  const [saveResult, setSaveResult]     = useState(null);

  useEffect(() => {
    setLocalWeights({ ...weights });
  }, [weights]);

  const total = Object.values(localWeights).reduce((a, b) => a + (Number(b) || 0), 0);
  const isPerfect = Math.abs(total - 100) < 0.001;
  const diff = total - 100;

  function setWeight(id, val) {
    setLocalWeights(prev => ({ ...prev, [id]: val === '' ? '' : Number(val) }));
    setSaveResult(null);
  }

  async function handleSave() {
    setSaving(true);
    setSaveResult(null);
    const result = await saveOfficialAdminWeights(localWeights);
    setSaving(false);
    setSaveResult(result);
  }

  function handleReset() {
    const defaults = handleResetWeights();
    setLocalWeights({ ...defaults });
    setSaveResult(null);
  }

  const presets = [
    { label: 'Default Penelitian', desc: 'Bobot awal penelitian BKI IUQI', w: { price:25, processorScore:15, ram:15, ssd:10, batteryMah:15, weight:5, displayScore:15 } },
    { label: 'Prioritas Harga Murah', desc: 'Menitikberatkan harga terjangkau', w: { price:45, processorScore:10, ram:15, ssd:10, batteryMah:10, weight:5, displayScore:5 } },
    { label: 'Prioritas Performa', desc: 'CPU dan RAM sebagai prioritas utama', w: { price:15, processorScore:25, ram:25, ssd:15, batteryMah:10, weight:5, displayScore:5 } },
    { label: 'Prioritas Portabilitas', desc: 'Baterai dan bobot ringan utama', w: { price:20, processorScore:10, ram:10, ssd:10, batteryMah:30, weight:15, displayScore:5 } },
  ];

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="page-header-info">
          <h1><Icon name="sliders" size={26} style={{ color: 'var(--color-blue-400)' }} /><span>Pengaturan Bobot Kriteria</span></h1>
          <p>Total bobot <strong>harus tepat 100%</strong>. Perubahan yang disimpan dikirim ke endpoint admin backend secara atomik.</p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => onNavigate('calculation')}>
          <Icon name="calculator" size={14} /><span>Jalankan Perhitungan</span>
        </button>
      </div>

      {/* Preset */}
      <div className="panel" style={{ marginBottom: '24px' }}>
        <div className="panel-header" style={{ marginBottom: '12px' }}>
          <h3 className="panel-title" style={{ fontSize: '1rem' }}>
            <Icon name="sparkles" size={16} style={{ color: 'var(--color-cyan-400)' }} />
            Preset Bobot Cepat
          </h3>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: '12px' }}>
          {presets.map(p => (
            <div key={p.label} style={{ padding: '12px', background: 'var(--color-muted-panel)', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}>
              <div style={{ fontWeight: 600, fontSize: '0.88rem', color: 'var(--color-white-50)', marginBottom: '2px' }}>{p.label}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--color-slate-400)', marginBottom: '8px' }}>{p.desc}</div>
              <button className="btn btn-secondary btn-sm" style={{ width: '100%' }} onClick={() => { setLocalWeights({ ...p.w }); setSaveResult(null); }}>
                Gunakan Preset
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Editor */}
      <div className="panel">
        <div className="panel-header">
          <h2 className="panel-title">
            <Icon name="sliders" size={18} style={{ color: 'var(--color-blue-400)' }} />
            Editor Bobot Kriteria (%)
          </h2>
          <button className="btn btn-secondary btn-sm" onClick={handleReset} disabled={saving || loading}>
            <Icon name="reset" size={14} /><span>Kembalikan ke Bobot Server</span>
          </button>
        </div>

        {/* Validasi feedback */}
        {!isPerfect && (
          <div className="alert-box alert-danger" style={{ marginBottom: '16px' }}>
            <Icon name="alert" size={18} style={{ flexShrink: 0 }} />
            <div>
              <strong>Total bobot {total.toFixed(1)}% — Harus tepat 100%</strong>
              <div>Selisih: {diff > 0 ? '+' : ''}{diff.toFixed(1)}%. Perhitungan SAW tidak dapat disimpan atau dijalankan.</div>
            </div>
          </div>
        )}
        {isPerfect && (
          <div className="alert-box alert-success" style={{ marginBottom: '16px' }}>
            <Icon name="check" size={18} style={{ flexShrink: 0 }} />
            <div><strong>Total bobot tepat 100%</strong> — siap untuk kalkulasi SAW.</div>
          </div>
        )}
        {saveResult && !saveResult.success && (
          <div className="alert-box alert-danger" role="alert" style={{ marginBottom: '16px' }}>
            <Icon name="alert" size={18} /><span>{saveResult.error}</span>
          </div>
        )}
        {saveResult?.success && (
          <div className="alert-box alert-success" role="status" style={{ marginBottom: '16px' }}>
            <Icon name="check" size={18} /><span>Bobot resmi berhasil disimpan ke database backend.</span>
          </div>
        )}

        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Kode</th>
                <th>Kriteria</th>
                <th>Tipe</th>
                <th>Satuan</th>
                <th style={{ width: '160px' }}>Bobot (%)</th>
                <th>Bobot Desimal (w_j)</th>
              </tr>
            </thead>
            <tbody>
              {criteriaDefinitions.map(c => {
                const val = localWeights[c.id] ?? '';
                const numVal = Number(val) || 0;
                const wj = numVal / 100;
                return (
                  <tr key={c.id}>
                    <td><span className="badge badge-dummy" style={{ fontWeight: 700 }}>{c.code}</span></td>
                    <td>
                      <div style={{ fontWeight: 600, color: 'var(--color-white-50)' }}>{c.name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--color-slate-400)' }}>{c.description?.slice(0, 60)}…</div>
                    </td>
                    <td>
                      {c.type === 'cost'
                        ? <span className="badge badge-cost">Cost</span>
                        : <span className="badge badge-benefit">Benefit</span>}
                    </td>
                    <td style={{ fontSize: '0.82rem', color: 'var(--color-slate-300)' }}>{c.unit}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <input
                          id={`weight-${c.id}`}
                          type="number" min="0" max="100" step="1"
                          className="form-input"
                          style={{ width: '80px', textAlign: 'right' }}
                          value={val}
                          onChange={e => setWeight(c.id, e.target.value)}
                          aria-label={`Bobot ${c.name}`}
                          disabled={saving}
                        />
                        <span style={{ color: 'var(--color-slate-400)' }}>%</span>
                      </div>
                    </td>
                    <td className="numeric-data" style={{ color: 'var(--color-cyan-400)', fontWeight: 600 }}>
                      {wj.toFixed(4)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr style={{ background: '#0e1728', fontWeight: 700 }}>
                <td colSpan={4} style={{ textAlign: 'right', color: 'var(--color-slate-300)' }}>Total:</td>
                <td>
                  <span className="numeric-data" style={{ fontSize: '1.1rem', color: isPerfect ? 'var(--color-success)' : 'var(--color-danger)' }}>
                    {total.toFixed(1)}%
                  </span>
                </td>
                <td className="numeric-data" style={{ color: 'var(--color-white-50)' }}>
                  {(total / 100).toFixed(4)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '16px' }}>
          <button className="btn btn-primary" onClick={handleSave} disabled={!isPerfect || saving}>
            <Icon name="check" size={16} /><span>{saving ? 'Menyimpan ke Server...' : 'Simpan Bobot'}</span>
          </button>
        </div>
      </div>

      {/* Riwayat */}
      {weightHistory.length > 0 && (
        <div className="panel" style={{ marginTop: '24px' }}>
          <div className="panel-header">
            <h3 className="panel-title" style={{ fontSize: '1rem' }}>
              <Icon name="book" size={16} style={{ color: 'var(--color-slate-400)' }} />
              Riwayat Perubahan Bobot
            </h3>
            <span className="badge badge-dummy">{weightHistory.length} entri</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {weightHistory.slice(0, 5).map((h, i) => (
              <div key={i} style={{ padding: '10px 14px', background: 'var(--color-muted-panel)', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', fontSize: '0.82rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                  <span style={{ color: 'var(--color-slate-400)' }}>{new Date(h.changedAt).toLocaleString('id-ID')}</span>
                  <span className="badge badge-dummy">{h.changedBy}</span>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {criteriaDefinitions.map(c => (
                    <span key={c.id} style={{ fontSize: '0.75rem', color: 'var(--color-slate-300)' }}>
                      {c.code}: <strong>{h.weights?.[c.id] ?? 0}%</strong>
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
