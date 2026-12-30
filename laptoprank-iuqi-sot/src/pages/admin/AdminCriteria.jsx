import React, { useState } from 'react';
import { useLaptop } from '../../lib/laptopContext.jsx';
import { Icon } from '../../components/common/Icons.jsx';

export function AdminCriteria({ onNavigate }) {
  const { criteriaDefinitions } = useLaptop();
  const [expandedId, setExpandedId] = useState(null);

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="page-header-info">
          <h1><Icon name="sliders" size={26} style={{ color: 'var(--color-blue-400)' }} /><span>Data Kriteria SAW</span></h1>
          <p>7 kriteria penelitian yang ditetapkan. Struktur kriteria dilindungi — perubahan hanya melalui revisi metodologi penelitian.</p>
        </div>
        <button className="btn btn-secondary btn-sm" onClick={() => onNavigate('weights')}>
          <Icon name="sliders" size={14} /><span>Atur Bobot Kriteria</span>
        </button>
      </div>

      <div className="alert-box alert-info" style={{ marginBottom: '24px' }}>
        <Icon name="info" size={18} style={{ flexShrink: 0 }} />
        <div>
          <strong>Kriteria Terkunci</strong> — 7 kriteria ini ditetapkan peneliti dan tidak dapat diubah melalui UI.
          Perubahan metodologis harus didokumentasikan secara akademik.
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {criteriaDefinitions.map(c => (
          <div key={c.id} className="panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '16px' }}>
              <div style={{ display: 'flex', gap: '14px', alignItems: 'flex-start', flex: 1 }}>
                <span className="badge badge-dummy" style={{ fontWeight: 800, fontSize: '0.9rem', padding: '4px 10px', flexShrink: 0 }}>{c.code}</span>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--color-white-50)', marginBottom: '4px' }}>
                    {c.name}
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' }}>
                    {c.type === 'cost'
                      ? <span className="badge badge-cost">Cost (Biaya)</span>
                      : <span className="badge badge-benefit">Benefit (Keuntungan)</span>}
                    <span className="badge badge-dummy">{c.unit}</span>
                    <span className="badge badge-dummy">Bobot Default: {c.defaultWeight}%</span>
                    {c.isSubcriteriaComposite && <span className="badge badge-dummy">Komposit 3 Subkriteria</span>}
                  </div>
                  <p style={{ fontSize: '0.85rem', color: 'var(--color-slate-300)', lineHeight: '1.5' }}>{c.description}</p>
                </div>
              </div>
              {(c.isRubric || c.isSubcriteriaComposite) && (
                <button className="btn btn-ghost btn-sm" style={{ flexShrink: 0 }}
                  onClick={() => setExpandedId(expandedId === c.id ? null : c.id)}>
                  <Icon name={expandedId === c.id ? 'close' : 'info'} size={16} />
                  <span>{expandedId === c.id ? 'Tutup' : 'Lihat Rubrik'}</span>
                </button>
              )}
            </div>

            {/* Rubrik */}
            {expandedId === c.id && c.rubricScale && !c.isSubcriteriaComposite && (
              <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid var(--color-border)' }}>
                <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--color-slate-300)', marginBottom: '10px' }}>
                  Rubrik Penilaian:
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {c.rubricScale.map(r => (
                    <div key={r.score} style={{ display: 'flex', gap: '12px', alignItems: 'center', padding: '8px 12px', background: 'var(--color-muted-panel)', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}>
                      <span className="badge badge-dummy" style={{ background: 'var(--color-blue-500)', color: '#fff', minWidth: '28px', textAlign: 'center', fontWeight: 700 }}>{r.score}</span>
                      <div>
                        <div style={{ fontWeight: 600, color: 'var(--color-white-50)', fontSize: '0.88rem' }}>{r.label}</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--color-slate-400)' }}>{r.benchmarkRange || r.detail}</div>
                      </div>
                    </div>
                  ))}
                </div>
                {c.dataNote && (
                  <div style={{ marginTop: '10px', fontSize: '0.78rem', color: 'var(--color-warning)', lineHeight: '1.5' }}>
                    ⚠ {c.dataNote}
                  </div>
                )}
              </div>
            )}

            {/* C7 subkriteria */}
            {expandedId === c.id && c.isSubcriteriaComposite && c.subcriteria && (
              <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid var(--color-border)' }}>
                <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--color-slate-300)', marginBottom: '10px' }}>
                  Formula: <code style={{ color: 'var(--color-cyan-400)' }}>{c.compositeFormula}</code>
                </div>
                {Object.entries(c.subcriteria).map(([key, sub]) => (
                  <div key={key} style={{ marginBottom: '14px' }}>
                    <div style={{ fontWeight: 600, color: 'var(--color-white-50)', fontSize: '0.88rem', marginBottom: '6px' }}>{sub.name}</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      {sub.rubric.map(r => (
                        <div key={r.score} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '6px 10px', background: 'var(--color-muted-panel)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--color-border)', fontSize: '0.8rem' }}>
                          <span className="badge badge-dummy" style={{ background: 'var(--color-blue-500)', color: '#fff', padding: '1px 6px', fontWeight: 700 }}>{r.score}</span>
                          <span style={{ color: 'var(--color-slate-300)' }}>{r.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
