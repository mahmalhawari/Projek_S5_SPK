import React from 'react';
import { useLaptop } from '../../lib/laptopContext.jsx';
import { Icon } from '../../components/common/Icons.jsx';
import { LaptopImage } from '../../components/laptop/LaptopImage.jsx';
import { formatCurrencyIDR } from '../../domain/scoring.js';

  export function UserHome({ onNavigate, onSelectLaptop }) {
    const {
      sawResult,
      laptops,
      eligibleLaptops,
      criteriaDefinitions,
      weights,
      loading,
      backendConnected
    } = useLaptop();
    const topLaptop = sawResult?.topRanked ?? null;
    const totalCount = laptops.length;
    const candidateCount = eligibleLaptops.length || sawResult?.alternativeCount || 0;

    return (
      <div className="user-page-container">
        {/* Hero */}
        <section className="user-hero-section">
          <div className="user-hero-content">
              <div className="badge badge-dummy" style={{ marginBottom: '16px', display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: backendConnected ? 'var(--color-emerald-400)' : 'var(--color-cyan-400)' }} />
                <span>
                  Sistem Pendukung Keputusan SAW · {backendConnected ? 'Terhubung ke API Backend' : 'Menghubungkan ke Backend'}
                </span>
              </div>
              <h1 className="user-hero-title">
                Temukan Laptop Tepat untuk <span className="text-gradient">Perkuliahan Anda</span>
              </h1>
              <p className="user-hero-desc">
                Bantu mahasiswa BKI IUQI Bogor memilih laptop secara transparan dan objektif menggunakan metode <strong>Simple Additive Weighting (SAW)</strong> dengan {criteriaDefinitions.length} kriteria terukur.
              </p>
              <div className="user-hero-actions">
                  <button className="btn btn-primary" onClick={() => onNavigate('recommendations')} style={{ padding: '12px 24px', fontSize: '1rem' }}>
                    <Icon name="trophy" size={18} /><span>Lihat Rekomendasi</span>
                  </button>
                    <button className="btn btn-secondary" onClick={() => onNavigate('catalog')} style={{ padding: '12px 20px', fontSize: '1rem' }}>
                      <Icon name="laptop" size={18} /><span>Jelajahi Katalog</span>
                    </button>
                  </div>
              </div>

                { loading && !topLaptop ? (
                  <div className="user-hero-card-wrapper">
                    <div className="panel user-highlight-card" role="status">
                      <div style={{ color: 'var(--color-slate-300)', fontSize: '0.9rem' }}>
                        Memuat rekomendasi terbaik dari backend...
                      </div>
                    </div>
                  </div>
                ) : topLaptop ? (
                  <div className="user-hero-card-wrapper">
                    <div className="panel user-highlight-card">
                      <div className="panel-header" style={{ marginBottom: '12px' }}>
                        <span className="badge badge-benefit"><Icon name="trophy" size={14} /><span>Rekomendasi #1 SAW</span></span>
                        <span className="badge-rank badge-rank-1">#1</span>
                      </div>
                        <LaptopImage imageUrl={topLaptop.imageUrl} alt={`${topLaptop.brand || ''} ${topLaptop.name}`} height={160} />
                        <span className="laptop-brand">{topLaptop.brand || '—'}</span>
                        <h3 style={{ fontSize: '1.15rem', color: 'var(--color-white-50)', marginTop: '2px' }}>{topLaptop.name}</h3>
                        <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--color-white-50)', margin: '6px 0 14px' }}>
                          {formatCurrencyIDR(topLaptop.price)}
                        </div>
                        <div className="spec-pills" style={{ marginBottom: '14px' }}>
                          <span className="spec-pill">CPU: <strong>{topLaptop.processorScore ?? '—'}/5</strong></span>
                          <span className="spec-pill">RAM: <strong>{topLaptop.ram ?? '—'} GB</strong></span>
                          <span className="spec-pill">SSD: <strong>{topLaptop.ssd ?? '—'} GB</strong></span>
                          <span className="spec-pill">
                            Baterai: <strong>{topLaptop.batteryMah != null ? `${Number(topLaptop.batteryMah).toLocaleString('id-ID')} mAh` : '—'}</strong>
                          </span>
                        </div>
                          <div style={{ background: 'var(--color-navy-950)', padding: '10px 14px', borderRadius: 'var(--radius-md)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div>
                              <div style={{ fontSize: '0.72rem', color: 'var(--color-slate-400)' }}>Skor SAW</div>
                              <div style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--color-cyan-400)' }}>
                                {topLaptop.displayScoreFormatted}{' '}
                                <span style={{ fontSize: '0.82rem', color: 'var(--color-emerald-400)' }}>({topLaptop.scorePercentage}%)</span>
                              </div>
                            </div>
                              <button
                                className="btn btn-primary btn-sm"
                                onClick={() => (onSelectLaptop ? onSelectLaptop(topLaptop.id) : onNavigate('recommendations'))}
                              >
                                Detail <Icon name="chevronRight" size={14} />
                              </button>
                          </div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--color-slate-500)', textAlign: 'center', marginTop: '8px' }}>
                            *Menggunakan bobot kriteria aktif
                          </div>
                        </div>
                      </div>
        ) : null}
                    </section>

                    {/* Stats */}
                    <section style={{ marginBottom: '40px' }}>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: '16px' }}>
                        {[
                          { icon: 'laptop', label: 'Alternatif Laptop', value: loading ? 'Memuat...' : `${totalCount} Laptop`, desc: `${candidateCount} kandidat layak SAW` },
                          { icon: 'sliders', label: 'Kriteria Evaluasi', value: `${criteriaDefinitions.length} Kriteria`, desc: 'Model SAW aktif' },
                          { icon: 'calculator', label: 'Metode', value: 'SAW', desc: 'Simple Additive Weighting' },
                          { icon: 'info', label: 'Sumber Data', value: backendConnected ? 'Backend API' : 'Offline', desc: backendConnected ? 'Database laptrank_iuqi' : 'Menunggu koneksi API' },
                        ].map(s => (
                          <div key={s.label} className="panel" style={{ textAlign: 'center', padding: '20px' }}>
                            <Icon name={s.icon} size={28} style={{ color: 'var(--color-cyan-400)', margin: '0 auto 10px' }} />
                            <div style={{ fontWeight: 800, fontSize: '1.2rem', color: 'var(--color-white-50)' }}>{s.value}</div>
                            <div style={{ fontSize: '0.82rem', color: 'var(--color-slate-400)', marginTop: '2px' }}>{s.desc}</div>
                          </div>
                        ))}
                      </div>
                    </section>

                    {/* 7 Kriteria */}
                    <section style={{ marginBottom: '40px' }}>
                      <div className="user-section-header">
                        <h2>{criteriaDefinitions.length} Kriteria Penilaian</h2>
                        <p>Setiap laptop dinilai berdasarkan kriteria terukur dengan bobot aktif dari server backend.</p>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))', gap: '14px' }}>
                                {criteriaDefinitions.map(c => (
                                  <div key={c.code || c.id} className="panel" style={{ padding: '14px' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                                      <span className="badge badge-dummy" style={{ fontWeight: 800 }}>{c.code}</span>
                                      <div style={{ display: 'flex', gap: '4px' }}>
                                        <span className={`badge ${c.type === 'cost' ? 'badge-cost' : 'badge-benefit'}`} style={{ fontSize: '0.68rem' }}>
                                          {c.type === 'cost' ? 'Cost' : 'Benefit'}
                                        </span>
                                        <span className="badge badge-dummy" style={{ fontSize: '0.68rem' }}>
                                          {weights[c.id] ?? c.defaultWeight}%
                                        </span>
                                      </div>
                                    </div>
                                    <div style={{ fontWeight: 600, color: 'var(--color-white-50)', fontSize: '0.9rem', marginBottom: '4px' }}>{c.name}</div>
                                    <div style={{ fontSize: '0.78rem', color: 'var(--color-slate-400)', lineHeight: '1.4' }}>{c.description}</div>
                                  </div>
                                ))}
                              </div>
                            </section>

                            {/* Disclaimer */}
                            <div className="panel" style={{ borderLeft: '4px solid var(--color-warning)', background: 'linear-gradient(180deg,rgba(251,191,36,0.04),var(--color-panel))' }}>
                              <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                                <Icon name="alert" size={18} style={{ color: 'var(--color-warning)', flexShrink: 0, marginTop: '2px' }} />
                                <div style={{ fontSize: '0.85rem', color: 'var(--color-slate-300)', lineHeight: '1.6' }}>
                                  <strong style={{ color: 'var(--color-warning)' }}>Catatan Penting:</strong>{' '}
                                  Hasil rekomendasi merupakan kalkulasi berdasarkan kriteria, bobot, dan data yang tersimpan di backend.
                                  Spesifikasi dan skor adalah data penelitian/ilustratif, bukan listing pasar komersial terverifikasi.
                                  Keputusan pembelian akhir tetap berada pada pertimbangan mahasiswa secara pribadi.
                                </div>
                              </div>
                            </div>
                          </div>
  );
}
