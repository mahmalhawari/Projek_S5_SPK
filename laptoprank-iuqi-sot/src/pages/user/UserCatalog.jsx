import React, { useState, useMemo } from 'react';
import { useLaptop } from '../../lib/laptopContext.jsx';
import { Icon } from '../../components/common/Icons.jsx';
import { formatCurrencyIDR } from '../../domain/scoring.js';
import { LaptopImage } from '../../components/laptop/LaptopImage.jsx';

/**
 * Rentang harga untuk dropdown filter katalog.
 * Filter ini hanya mempengaruhi tampilan katalog — TIDAK mengubah kandidat SAW.
 * Label menunjukkan rentang inklusif sesuai dataset aktual.
 */
const PRICE_RANGES = [
  { value: 'all', label: 'Semua Harga', min: 0, max: Infinity },
  { value: 'u4m', label: '≤ Rp 4.000.000', min: 0, max: 4000000 },
  { value: 'u5m', label: 'Rp 4.000.001 – 5.500.000', min: 4000001, max: 5500000 },
  { value: 'u6m', label: 'Rp 5.500.001 – 7.000.000', min: 5500001, max: 7000000 },
  { value: 'u8m', label: 'Rp 7.000.001 – 9.000.000', min: 7000001, max: 9000000 },
  { value: 'over', label: '> Rp 9.000.000', min: 9000001, max: Infinity },
];

export function UserCatalog({ onSelectLaptop, onNavigate }) {
  const { laptops, rankMap, comparedIds, toggleCompare, loading } = useLaptop();

  const [search, setSearch] = useState('');
  const [filterBrand, setFilterBrand] = useState('all');
  const [filterPrice, setFilterPrice] = useState('all');
  const [viewMode, setViewMode] = useState('grid');

  const uniqueBrands = useMemo(
    () => [...new Set(laptops.map(l => l.brand).filter(Boolean))].sort(),
    [laptops]
  );

  // Rentang harga aktual dataset untuk info kontekstual
  const priceStats = useMemo(() => {
    if (!laptops.length) return null;
    const prices = laptops.map(l => Number(l.price)).filter(p => Number.isFinite(p) && p > 0);
    if (!prices.length) return null;
    return {
      min: Math.min(...prices),
      max: Math.max(...prices),
    };
  }, [laptops]);

  const priceRange = PRICE_RANGES.find(r => r.value === filterPrice) ?? PRICE_RANGES[0];

  const filtered = useMemo(() => laptops.filter(l => {
    const q = search.toLowerCase();
    if (q && !l.brand?.toLowerCase().includes(q) &&
      !l.model?.toLowerCase().includes(q) &&
      !(l.processorName ?? '').toLowerCase().includes(q)) return false;
    if (filterBrand !== 'all' && l.brand !== filterBrand) return false;
    if (filterPrice !== 'all') {
      const p = Number(l.price);
      if (p < priceRange.min || p > priceRange.max) return false;
    }
    return true;
  }), [laptops, search, filterBrand, filterPrice, priceRange]);

  const isFiltered = search || filterBrand !== 'all' || filterPrice !== 'all';

  function reset() {
    setSearch('');
    setFilterBrand('all');
    setFilterPrice('all');
  }

  return (
    <div className="user-page-container">
      <div className="page-header">
        <div className="page-header-info">
          <h1>
            <Icon name="laptop" size={26} style={{ color: 'var(--color-blue-400)' }} />
            <span>Katalog Laptop</span>
          </h1>
          <p>
            Daftar alternatif laptop beserta skor SAW.
            {priceStats && (
              <span style={{ color: 'var(--color-slate-500)', fontSize: '0.8rem' }}>
                {' '}Rentang harga dataset: {formatCurrencyIDR(priceStats.min)} – {formatCurrencyIDR(priceStats.max)}.
              </span>
            )}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          {comparedIds.length > 0 && (
            <button className="btn btn-primary btn-sm" onClick={() => onNavigate('compare')}>
              Bandingkan ({comparedIds.length}/3)
            </button>
          )}
          <div style={{ display: 'flex', gap: '4px', background: 'var(--color-panel)', padding: '2px', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}>
            {['grid', 'table'].map(m => (
              <button key={m} className={`btn btn-sm ${viewMode === m ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => setViewMode(m)} style={{ padding: '4px 10px' }}>
                {m === 'grid' ? 'Kartu' : 'Tabel'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Filter */}
      <div className="panel" style={{ marginBottom: '20px', padding: '16px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px', alignItems: 'flex-end' }}>

          {/* Pencarian teks */}
          <div style={{ gridColumn: 'span 2' }}>
            <label className="form-label" htmlFor="cat-search">Cari Brand / Model / CPU</label>
            <div style={{ position: 'relative' }}>
              <Icon name="search" size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-slate-500)' }} />
              <input id="cat-search" type="search" className="form-input"
                placeholder="Contoh: Asus, ThinkPad, Ryzen 5…"
                value={search} onChange={e => setSearch(e.target.value)}
                style={{ paddingLeft: '36px' }} />
            </div>
          </div>

          {/* Filter brand */}
          <div>
            <label className="form-label" htmlFor="cat-brand">Brand</label>
            <select id="cat-brand" className="form-select"
              value={filterBrand} onChange={e => setFilterBrand(e.target.value)}>
              <option value="all">Semua Brand</option>
              {uniqueBrands.map(b => <option key={b} value={b}>{b}</option>)}
            </select>
          </div>

          {/* Filter rentang harga */}
          <div>
            <label className="form-label" htmlFor="cat-price">Rentang Harga</label>
            <select id="cat-price" className="form-select"
              value={filterPrice} onChange={e => setFilterPrice(e.target.value)}>
              {PRICE_RANGES.map(r => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Catatan filter hanya mempengaruhi tampilan */}
        <div style={{ marginTop: '10px', padding: '8px 12px', background: 'rgba(99,102,241,0.07)', borderRadius: 'var(--radius-sm)', fontSize: '0.78rem', color: 'var(--color-slate-400)', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Icon name="info" size={13} style={{ color: 'var(--color-blue-400)', flexShrink: 0 }} />
          <span>Filter ini hanya mempengaruhi tampilan katalog — tidak mengubah kandidat atau hasil perhitungan SAW.</span>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px', paddingTop: '10px', borderTop: '1px solid var(--color-border)', fontSize: '0.82rem' }}>
          <span style={{ color: 'var(--color-slate-400)' }}>
            Menampilkan <strong style={{ color: 'var(--color-cyan-400)' }}>{filtered.length}</strong> dari {laptops.length} laptop
          </span>
          {isFiltered && (
            <button className="btn btn-ghost btn-sm" onClick={reset} style={{ color: 'var(--color-cyan-400)' }}>
              <Icon name="reset" size={14} /><span>Reset Filter</span>
            </button>
          )}
        </div>
      </div>

        {/* Empty / Loading state */ }
      {loading && laptops.length === 0 ? (
        <div className="empty-state panel" role="status">
          <Icon name="laptop" size={48} className="empty-icon" />
          <h3 style={{ color: 'var(--color-white-50)' }}>Memuat Katalog Laptop...</h3>
          <p style={{ color: 'var(--color-slate-400)' }}>Mengambil data laptop dari backend.</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <Icon name="search" size={48} className="empty-icon" />
          <h3 style={{ color: 'var(--color-white-50)' }}>Tidak Ada Hasil</h3>
          <p style={{ color: 'var(--color-slate-400)' }}>
            Tidak ada laptop yang cocok dengan filter saat ini.
          </p>
          <button className="btn btn-secondary" onClick={reset}>
            <Icon name="reset" size={14} /><span>Reset Filter</span>
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="laptop-grid">
          {filtered.map(laptop => {
            const rank = rankMap[laptop.id];
            const isCompared = comparedIds.includes(laptop.id);
            return (
              <article key={laptop.id} className="laptop-card" aria-labelledby={`ltitle-${laptop.id}`}>
                <LaptopImage imageUrl={laptop.imageUrl} alt={`${laptop.brand || ''} ${laptop.model || laptop.name || 'Laptop'}`.trim()} height={160} />
                <div>
                  <div className="laptop-card-header">
                    <div>
                      <span className="laptop-brand">{laptop.brand}</span>
                      <h3 id={`ltitle-${laptop.id}`} className="laptop-card-title">{laptop.model || laptop.name}</h3>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
                      {rank && (
                        <div className={`badge-rank ${rank.rank === 1 ? 'badge-rank-1' : rank.rank === 2 ? 'badge-rank-2' : rank.rank === 3 ? 'badge-rank-3' : 'badge-rank-default'}`}>
                          #{rank.rank}
                        </div>
                      )}
                    </div>
                  </div>

                  <div style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--color-white-50)', margin: '10px 0 4px' }}>
                    {formatCurrencyIDR(laptop.price)}
                  </div>

                  {/* Nama prosesor jika tersedia */}
                  {laptop.processorName && (
                    <div style={{ fontSize: '0.78rem', color: 'var(--color-slate-400)', marginBottom: '10px' }}>
                      {laptop.processorName}
                    </div>
                  )}

                  <div className="spec-pills" style={{ marginBottom: '10px' }}>
                    <span className="spec-pill">CPU: <strong>{laptop.processorScore}/5</strong></span>
                    <span className="spec-pill">RAM: <strong>{laptop.ram} GB</strong></span>
                    <span className="spec-pill">SSD: <strong>{laptop.ssd} GB</strong></span>
                    <span className="spec-pill">Baterai: <strong>{Number(laptop.batteryMah).toLocaleString('id-ID')} mAh</strong></span>
                    <span className="spec-pill">Berat: <strong>{laptop.weight} kg</strong></span>
                  </div>
                </div>

                <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    {rank ? (
                      <>
                        <div style={{ fontSize: '0.7rem', color: 'var(--color-slate-400)' }}>Skor SAW</div>
                        <div style={{ fontWeight: 700, color: 'var(--color-cyan-400)' }}>{rank.displayScoreFormatted}</div>
                      </>
                    ) : (
                      <span style={{ fontSize: '0.78rem', color: 'var(--color-slate-500)' }}>—</span>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button className={`btn btn-sm ${isCompared ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => toggleCompare(laptop.id)} style={{ fontSize: '0.75rem', padding: '5px 9px' }}
                      aria-label={isCompared ? 'Hapus dari perbandingan' : 'Tambah ke perbandingan'}>
                      {isCompared ? '✓' : '+'}
                    </button>
                    <button className="btn btn-secondary btn-sm" onClick={() => onSelectLaptop(laptop.id)}>
                      Detail <Icon name="chevronRight" size={13} />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Rank</th>
                <th>Laptop</th>
                <th>Harga</th>
                <th>CPU</th>
                <th>RAM</th>
                <th>SSD</th>
                <th>Baterai</th>
                <th>Berat</th>
                <th>Layar</th>
                <th>Skor SAW</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(laptop => {
                const rank = rankMap[laptop.id];
                const isCompared = comparedIds.includes(laptop.id);
                return (
                  <tr key={laptop.id}>
                    <td>
                      {rank ? (
                        <div className={`badge-rank ${rank.rank === 1 ? 'badge-rank-1' : rank.rank === 2 ? 'badge-rank-2' : rank.rank === 3 ? 'badge-rank-3' : 'badge-rank-default'}`}
                          style={{ width: '28px', height: '28px', fontSize: '0.75rem' }}>
                          #{rank.rank}
                        </div>
                      ) : '—'}
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <LaptopImage imageUrl={laptop.imageUrl} alt={`Gambar ${laptop.brand} ${laptop.model || laptop.name}`} width={64} height={48} />
                        <div>
                          <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{laptop.brand} {laptop.model || laptop.name}</div>
                          {laptop.processorName && (
                            <div style={{ fontSize: '0.72rem', color: 'var(--color-slate-400)' }}>{laptop.processorName}</div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="numeric-data">{formatCurrencyIDR(laptop.price)}</td>
                    <td className="numeric-data">{laptop.processorScore}/5</td>
                    <td className="numeric-data">{laptop.ram} GB</td>
                    <td className="numeric-data">{laptop.ssd} GB</td>
                    <td className="numeric-data">{Number(laptop.batteryMah).toLocaleString('id-ID')} mAh</td>
                    <td className="numeric-data">{laptop.weight} kg</td>
                    <td className="numeric-data">{Number(laptop.displayScore)?.toFixed(2)}</td>
                    <td className="numeric-data">
                      {rank ? <strong style={{ color: 'var(--color-cyan-400)' }}>{rank.displayScoreFormatted}</strong> : '—'}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '5px' }}>
                        <button className={`btn btn-sm ${isCompared ? 'btn-primary' : 'btn-secondary'}`}
                          onClick={() => toggleCompare(laptop.id)} style={{ fontSize: '0.72rem', padding: '3px 7px' }}>
                          {isCompared ? '✓' : '+'}
                        </button>
                        <button className="btn btn-secondary btn-sm" onClick={() => onSelectLaptop(laptop.id)}>Detail</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
