import React, { useState } from 'react';
import { useLaptop } from '../../lib/laptopContext.jsx';
import { Icon } from '../../components/common/Icons.jsx';
import { formatCurrencyIDR } from '../../domain/scoring.js';
import { LaptopImage } from '../../components/laptop/LaptopImage.jsx';

export function AdminLaptopList({ onNavigate, onEditLaptop, onAddLaptop }) {
  const { laptops, deleteLaptop, rankMap, loading } = useLaptop();
  const [search,          setSearch]        = useState('');
  const [filterStatus,    setFilter]        = useState('all');
  const [viewMode,        setViewMode]      = useState('card'); // 'card' | 'table'
  const [pendingDeleteId, setPendingDelete] = useState(null);
  const [deleting,        setDeleting]      = useState(false);
  const [actionError,     setActionError]   = useState('');

  const filtered = laptops.filter(l => {
    const q = search.toLowerCase();
    const matchSearch =
      !q ||
      l.name?.toLowerCase().includes(q)  ||
      l.brand?.toLowerCase().includes(q) ||
      l.model?.toLowerCase().includes(q) ||
      l.sku?.toLowerCase().includes(q);
    if (!matchSearch) return false;
    const ready = !l.isDemo && l.researchEligible;
    if (filterStatus === 'eligible')   return ready;
    if (filterStatus === 'incomplete') return !ready;
    return true;
  });

  async function handleDeleteConfirm(id) {
    setDeleting(true);
    setActionError('');
    const result = await deleteLaptop(id);
    setDeleting(false);
    if (!result.success) {
      setActionError(result.error || 'Gagal menghapus data laptop dari server.');
      return;
    }
    setPendingDelete(null);
  }

  const statusBadge = (laptop) => {
    if (laptop.isDemo) return <span className="badge badge-warning">Contoh</span>;
    return laptop.researchEligible
      ? <span className="badge badge-benefit">Siap Hitung</span>
      : <span className="badge badge-cost">Belum Lengkap</span>;
  };

  const getRankBadgeClass = (rank) => {
    if (rank === 1) return 'badge-rank-1';
    if (rank === 2) return 'badge-rank-2';
    if (rank === 3) return 'badge-rank-3';
    return 'badge-rank-default';
  };

  /* ── Tampilan kartu ──────────────────────────────────────────── */
  const CardView = () => (
    <div style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
      gap: '16px',
    }}>
      {filtered.map(laptop => {
        const rank = rankMap[laptop.id];
        return (
          <div key={laptop.id} className="laptop-card animate-fade-in">
            <LaptopImage imageUrl={laptop.imageUrl} alt={`${laptop.brand || ''} ${laptop.model || laptop.name || 'Laptop'}`.trim()} height={150} />
            {/* Header kartu */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px', flexWrap: 'wrap' }}>
                    <span className="laptop-brand">{laptop.brand || '—'}</span>
                    {statusBadge(laptop)}
                  </div>
                  <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--color-white-50)', lineHeight: '1.3' }}>
                    {laptop.model || laptop.name}
                  </h3>
                  {laptop.processorName && (
                    <div style={{ fontSize: '0.72rem', color: 'var(--color-slate-400)', marginTop: '2px' }}>
                      {laptop.processorName}
                    </div>
                  )}
                </div>
                {rank && (
                  <div className={`badge-rank ${getRankBadgeClass(rank.rank)}`}
                    style={{ width: '32px', height: '32px', fontSize: '0.8rem', flexShrink: 0, marginLeft: '8px' }}>
                    #{rank.rank}
                  </div>
                )}
              </div>

              {/* Harga */}
              <div style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--color-white-50)', marginBottom: '12px', fontVariantNumeric: 'tabular-nums' }}>
                {laptop.price != null ? formatCurrencyIDR(laptop.price) : <span style={{ color: 'var(--color-danger)' }}>Harga —</span>}
              </div>

              {/* Spec pills */}
              <div className="spec-pills" style={{ marginBottom: '12px' }}>
                <span className="spec-pill">CPU: <strong>{laptop.processorScore != null ? `${laptop.processorScore}/5` : '—'}</strong></span>
                <span className="spec-pill">RAM: <strong>{laptop.ram != null ? `${laptop.ram} GB` : '—'}</strong></span>
                <span className="spec-pill">SSD: <strong>{laptop.ssd != null ? `${laptop.ssd} GB` : '—'}</strong></span>
                <span className="spec-pill">Baterai: <strong>{laptop.batteryMah != null ? `${Number(laptop.batteryMah).toLocaleString('id-ID')} mAh` : '—'}</strong></span>
                <span className="spec-pill">Berat: <strong>{laptop.weight != null ? `${laptop.weight} kg` : '—'}</strong></span>
              </div>
            </div>

            {/* Footer kartu */}
            <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
              <div>
                {rank ? (
                  <>
                    <div style={{ fontSize: '0.68rem', color: 'var(--color-slate-400)' }}>Skor SAW</div>
                    <div style={{ fontWeight: 700, color: 'var(--color-cyan-400)', fontVariantNumeric: 'tabular-nums' }}>
                      {rank.displayScoreFormatted}
                    </div>
                  </>
                ) : (
                  <span style={{ fontSize: '0.78rem', color: 'var(--color-slate-500)' }}>Belum dihitung</span>
                )}
              </div>
              <div style={{ display: 'flex', gap: '6px' }}>
                <button className="btn btn-secondary btn-sm" onClick={() => onEditLaptop(laptop.id)}>Edit</button>
                <button className="btn btn-sm"
                  onClick={() => { setActionError(''); setPendingDelete(laptop.id); }}
                  style={{ background: 'var(--color-danger-bg)', color: 'var(--color-danger)', border: '1px solid var(--color-danger-border)' }}>
                  Hapus
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );

  /* ── Tampilan tabel ──────────────────────────────────────────── */
  const TableView = () => (
    <div className="table-wrapper">
      <table className="data-table">
        <thead>
          <tr>
            <th>Status</th>
            <th>Brand & Model</th>
            <th>Harga (C1)</th>
            <th>CPU (C2)</th>
            <th>RAM (C3)</th>
            <th>SSD (C4)</th>
            <th>Baterai (C5)</th>
            <th>Berat (C6)</th>
            <th>Layar (C7)</th>
            <th>Skor SAW</th>
            <th>Aksi</th>
          </tr>
        </thead>
        <tbody>
          {filtered.map(laptop => {
            const rank = rankMap[laptop.id];
            return (
              <tr key={laptop.id}>
                <td>{statusBadge(laptop)}</td>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <LaptopImage imageUrl={laptop.imageUrl} alt={`Gambar ${laptop.brand} ${laptop.model || laptop.name}`} width={64} height={48} />
                    <div>
                      <div style={{ fontWeight: 600, color: 'var(--color-white-50)', fontSize: '0.88rem' }}>
                        {laptop.brand} {laptop.model || laptop.name}
                      </div>
                      {laptop.processorName && (
                        <div style={{ fontSize: '0.72rem', color: 'var(--color-slate-400)' }}>{laptop.processorName}</div>
                      )}
                    </div>
                  </div>
                </td>
                <td className="numeric-data">
                  {laptop.price != null ? formatCurrencyIDR(laptop.price) : <span style={{ color: 'var(--color-danger)' }}>—</span>}
                </td>
                <td className="numeric-data">
                  {laptop.processorScore != null ? `${laptop.processorScore}/5` : <span style={{ color: 'var(--color-danger)' }}>—</span>}
                  {laptop.processorBenchmark != null && (
                    <div style={{ fontSize: '0.7rem', color: 'var(--color-slate-400)' }}>{Number(laptop.processorBenchmark).toLocaleString()}</div>
                  )}
                </td>
                <td className="numeric-data">{laptop.ram != null ? `${laptop.ram} GB` : <span style={{ color: 'var(--color-danger)' }}>—</span>}</td>
                <td className="numeric-data">{laptop.ssd != null ? `${laptop.ssd} GB` : <span style={{ color: 'var(--color-danger)' }}>—</span>}</td>
                <td className="numeric-data">
                  {laptop.batteryMah != null ? `${Number(laptop.batteryMah).toLocaleString('id-ID')} mAh` : <span style={{ color: 'var(--color-danger)' }}>—</span>}
                </td>
                <td className="numeric-data">{laptop.weight != null ? `${laptop.weight} kg` : <span style={{ color: 'var(--color-danger)' }}>—</span>}</td>
                <td className="numeric-data">
                  {laptop.displayScore != null ? (
                    <div>
                      {Number(laptop.displayScore).toFixed(2)}
                      {laptop.resolutionScore != null && (
                        <div style={{ fontSize: '0.7rem', color: 'var(--color-slate-400)' }}>
                          R:{laptop.resolutionScore} P:{laptop.panelScore} B:{laptop.brightnessScore}
                        </div>
                      )}
                    </div>
                  ) : <span style={{ color: 'var(--color-danger)' }}>—</span>}
                </td>
                <td className="numeric-data">
                  {rank ? (
                    <div>
                      <span style={{ color: 'var(--color-cyan-400)', fontWeight: 700 }}>{rank.displayScoreFormatted}</span>
                      <div style={{ fontSize: '0.7rem', color: 'var(--color-slate-400)' }}>#{rank.rank}</div>
                    </div>
                  ) : <span style={{ color: 'var(--color-slate-500)' }}>—</span>}
                </td>
                <td>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button className="btn btn-secondary btn-sm" onClick={() => onEditLaptop(laptop.id)}>Edit</button>
                    <button className="btn btn-sm"
                      onClick={() => { setActionError(''); setPendingDelete(laptop.id); }}
                      style={{ background: 'var(--color-danger-bg)', color: 'var(--color-danger)', border: '1px solid var(--color-danger-border)' }}>
                      Hapus
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );

  /* ── Render utama ────────────────────────────────────────────── */
  return (
    <div className="page-container">
      <div className="page-header">
        <div className="page-header-info">
          <h1><Icon name="laptop" size={26} style={{ color: 'var(--color-blue-400)' }} /><span>Data Laptop</span></h1>
          <p>Kelola data laptop di database. Laptop dengan 7 kriteria lengkap otomatis masuk perhitungan SAW.</p>
        </div>
        <button className="btn btn-primary" onClick={onAddLaptop}>
          <Icon name="sparkles" size={16} /><span>Tambah Laptop Baru</span>
        </button>
      </div>

      {actionError && (
        <div className="alert-box alert-danger" role="alert" style={{ marginBottom: '16px' }}>
          <Icon name="alert" size={18} style={{ flexShrink: 0 }} />
          <span>{actionError}</span>
        </div>
      )}

      {/* Filter + toggle tampilan */}
      <div className="panel" style={{ marginBottom: '20px', padding: '16px' }}>
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
          {/* Search */}
          <div style={{ flex: 1, minWidth: '200px', position: 'relative' }}>
            <Icon name="search" size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-slate-500)' }} />
            <input
              type="search"
              className="form-input"
              placeholder="Cari nama, brand, model, SKU..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ paddingLeft: '36px' }}
              aria-label="Cari laptop"
            />
          </div>

          {/* Filter status */}
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {['all', 'eligible', 'incomplete'].map(s => (
              <button key={s}
                className={`btn btn-sm ${filterStatus === s ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setFilter(s)}
              >
                {s === 'all'       ? `Semua (${laptops.length})` :
                 s === 'eligible' ? `Siap Hitung (${laptops.filter(l => !l.isDemo && l.researchEligible).length})` :
                 `Belum Lengkap (${laptops.filter(l => l.isDemo || !l.researchEligible).length})`}
              </button>
            ))}
          </div>

          {/* Toggle kartu / tabel */}
          <div style={{ display: 'flex', gap: '2px', background: 'var(--color-muted-panel)', padding: '3px', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', marginLeft: 'auto' }}>
            {[
              { mode: 'card',  icon: 'laptop',     label: 'Kartu' },
              { mode: 'table', icon: 'calculator', label: 'Tabel' },
            ].map(v => (
              <button key={v.mode}
                className={`btn btn-sm ${viewMode === v.mode ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => setViewMode(v.mode)}
                style={{ padding: '4px 12px', fontSize: '0.8rem' }}
                aria-pressed={viewMode === v.mode}
              >
                {v.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Konten */}
      {loading && laptops.length === 0 ? (
        <div className="empty-state panel" role="status">
          <Icon name="laptop" size={44} className="empty-icon" />
          <h3 style={{ color: 'var(--color-white-50)' }}>Memuat Data Laptop...</h3>
          <p style={{ color: 'var(--color-slate-400)' }}>Mengambil daftar laptop dari server backend.</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <Icon name="laptop" size={48} className="empty-icon" />
          <h3 style={{ color: 'var(--color-white-50)' }}>Tidak Ada Data</h3>
          <p style={{ color: 'var(--color-slate-400)' }}>
            {laptops.length === 0
              ? 'Database belum memiliki data laptop. Klik "Tambah Laptop Baru" untuk menambahkan.'
              : 'Tidak ada laptop yang cocok dengan filter.'}
          </p>
          {laptops.length > 0 && (
            <button className="btn btn-secondary" onClick={() => { setSearch(''); setFilter('all'); }}>
              <Icon name="reset" size={14} /><span>Reset Filter</span>
            </button>
          )}
        </div>
      ) : viewMode === 'card' ? (
        <CardView />
      ) : (
        <TableView />
      )}

      {/* Dialog konfirmasi hapus */}
      {pendingDeleteId && (() => {
        const target = laptops.find(l => l.id === pendingDeleteId);
        return (
          <div style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)',
            backdropFilter: 'blur(4px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, padding: '16px'
          }} role="dialog" aria-modal="true" aria-labelledby="delete-confirm-title">
            <div className="panel animate-fade-scale" style={{ maxWidth: '420px', width: '100%' }}>
              <h3 id="delete-confirm-title" style={{ color: 'var(--color-danger)', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Icon name="alert" size={20} />Konfirmasi Hapus
              </h3>
              <p style={{ color: 'var(--color-slate-300)', marginBottom: '20px', lineHeight: '1.5' }}>
                Hapus <strong style={{ color: 'var(--color-white-50)' }}>{target?.model || target?.name}</strong> dari database?
                Tindakan ini tidak dapat dibatalkan.
              </p>
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                <button className="btn btn-secondary" onClick={() => setPendingDelete(null)} disabled={deleting}>Batal</button>
                <button className="btn btn-sm" onClick={() => handleDeleteConfirm(pendingDeleteId)} disabled={deleting}
                  style={{ background: 'var(--color-danger-bg)', color: 'var(--color-danger)', border: '1px solid var(--color-danger-border)', padding: '8px 16px' }}>
                  {deleting ? 'Menghapus...' : 'Ya, Hapus'}
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
