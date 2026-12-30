import React, { useState } from 'react';
import { useLaptop } from '../lib/laptopContext.jsx';
import { FilterPanel } from '../components/laptop/FilterPanel.jsx';
import { LaptopCard } from '../components/laptop/LaptopCard.jsx';
import { LaptopImage } from '../components/laptop/LaptopImage.jsx';
import { Icon } from '../components/common/Icons.jsx';
import { formatCurrencyIDR } from '../domain/scoring.js';

export function Catalog({
  alternatives = [],
  sawResult,
  onSelectLaptop,
  onNavigate,
  loading = false,
  apiError = null,
  onRetry
}) {
  const { comparedIds = [], toggleCompare } = useLaptop();
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState({
    brand: 'all',
    ram: 'all',
    ssd: 'all',
    minPrice: '',
    maxPrice: ''
  });
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'table'

  const safeAlternatives = Array.isArray(alternatives) ? alternatives : [];

  // Kumpulkan daftar brand unik
  const uniqueBrands = Array.from(new Set(safeAlternatives.map(a => a.brand))).filter(Boolean).sort();

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setFilters({
      brand: 'all',
      ram: 'all',
      ssd: 'all',
      minPrice: '',
      maxPrice: ''
    });
  };

  // Filter gabungan konjungtif (AND)
  const filteredAlternatives = safeAlternatives.filter(laptop => {
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      const matchName = (laptop.name ?? '').toLowerCase().includes(q);
      const matchModel = (laptop.model ?? '').toLowerCase().includes(q);
      const matchBrand = (laptop.brand ?? '').toLowerCase().includes(q);
      const matchSku = (laptop.sku ?? '').toLowerCase().includes(q);
      const matchCpu = (laptop.processorName ?? laptop.specs?.cpuDetail ?? '').toLowerCase().includes(q);
      if (!matchName && !matchModel && !matchBrand && !matchSku && !matchCpu) return false;
    }

    if (filters.brand !== 'all' && laptop.brand !== filters.brand) {
      return false;
    }

    if (filters.ram !== 'all' && String(laptop.ram) !== String(filters.ram)) {
      return false;
    }

    if (filters.ssd !== 'all' && String(laptop.ssd) !== String(filters.ssd)) {
      return false;
    }

    if (filters.minPrice !== '' && (laptop.price == null || laptop.price < Number(filters.minPrice))) {
      return false;
    }

    if (filters.maxPrice !== '' && (laptop.price == null || laptop.price > Number(filters.maxPrice))) {
      return false;
    }

    return true;
  });

  // Map ranking info for each laptop from shared calculation result
  const rankMap = {};
  if (sawResult && Array.isArray(sawResult.rankings)) {
    sawResult.rankings.forEach(r => {
      rankMap[r.id] = r;
    });
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="page-header-info">
          <h1>
            <Icon name="laptop" size={28} style={{ color: 'var(--color-blue-400)' }} />
            <span>Katalog Alternatif Laptop</span>
          </h1>
          <p>
            Telusuri dan saring alternatif laptop berdasarkan spesifikasi dan anggaran. Skor peringkat berasal dari modul SAW terpadu.
          </p>
        </div>

        {/* View mode toggle & compare */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          {onNavigate && (
            <button
              className={`btn btn-sm ${comparedIds.length > 0 ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => onNavigate('compare')}
            >
              <Icon name="sliders" size={14} />
              <span>Bandingkan ({comparedIds.length}/3)</span>
            </button>
          )}
          <button
            className={`btn btn-sm ${viewMode === 'grid' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setViewMode('grid')}
            aria-label="Tampilan Grid Kartu"
          >
            Kartu
          </button>
          <button
            className={`btn btn-sm ${viewMode === 'table' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setViewMode('table')}
            aria-label="Tampilan Tabel"
          >
            Tabel
          </button>
        </div>
      </div>

      {/* Filter and Search Panel */}
      <FilterPanel
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        filters={filters}
        onFilterChange={handleFilterChange}
        onResetFilters={handleResetFilters}
        totalItems={safeAlternatives.length}
        filteredCount={filteredAlternatives.length}
        brands={uniqueBrands}
      />

      {/* Notice about SAW candidate integrity */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '8px 14px',
          background: 'rgba(34, 211, 238, 0.08)',
          border: '1px solid rgba(34, 211, 238, 0.2)',
          borderRadius: 'var(--radius-md)',
          fontSize: '0.8rem',
          color: 'var(--color-slate-300)',
          marginBottom: '20px'
        }}
      >
        <Icon name="info" size={16} style={{ color: 'var(--color-cyan-400)', flexShrink: 0 }} />
        <span>
          <strong>Data penelitian terpusat:</strong> Filter katalog hanya mengubah tampilan; kandidat perhitungan SAW tetap mengikuti seluruh alternatif layak di server.
        </span>
      </div>

      {/* Loading / Error / Empty States */}
      {loading && safeAlternatives.length === 0 ? (
        <div className="panel empty-state" role="status">
          <Icon name="laptop" size={44} className="empty-icon" />
          <h3 style={{ color: 'var(--color-white-50)' }}>Memuat Katalog Laptop...</h3>
          <p style={{ color: 'var(--color-slate-400)' }}>Mengambil daftar laptop terbaru dari server backend.</p>
        </div>
      ) : apiError && safeAlternatives.length === 0 ? (
        <div className="panel empty-state" role="alert">
          <Icon name="alert" size={44} className="empty-icon" style={{ color: 'var(--color-danger)' }} />
          <h3 style={{ color: 'var(--color-white-50)' }}>Gagal Memuat Katalog</h3>
          <p style={{ maxWidth: '460px', color: 'var(--color-slate-400)' }}>{apiError}</p>
          {onRetry && (
            <button className="btn btn-primary" onClick={onRetry}>
              <Icon name="reset" size={16} /><span>Muat Ulang</span>
            </button>
          )}
        </div>
      ) : safeAlternatives.length === 0 ? (
        <div className="empty-state">
          <Icon name="laptop" size={48} className="empty-icon" />
          <h3 style={{ color: 'var(--color-white-50)' }}>Belum Ada Data Laptop</h3>
          <p style={{ maxWidth: '420px', color: 'var(--color-slate-400)' }}>
            Database backend belum memiliki data laptop. Tambahkan alternatif melalui Panel Admin.
          </p>
        </div>
      ) : filteredAlternatives.length === 0 ? (
        <div className="empty-state">
          <Icon name="search" size={48} className="empty-icon" />
          <h3 style={{ color: 'var(--color-white-50)' }}>Tidak Ada Laptop yang Cocok</h3>
          <p style={{ maxWidth: '420px', color: 'var(--color-slate-400)' }}>
            Tidak ditemukan laptop yang sesuai dengan kombinasi pencarian dan filter Anda. Silakan longgarkan kriteria atau reset filter.
          </p>
          <button className="btn btn-secondary" onClick={handleResetFilters}>
            <Icon name="reset" size={16} />
            <span>Reset Filter Sekarang</span>
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        /* Grid Cards View */
        <div className="laptop-grid">
          {filteredAlternatives.map(laptop => (
            <LaptopCard
              key={laptop.id}
              laptop={laptop}
              rankInfo={rankMap[laptop.id]}
              onSelect={onSelectLaptop}
              isCompared={comparedIds.includes(laptop.id)}
              onToggleCompare={toggleCompare}
            />
          ))}
        </div>
      ) : (
        /* Responsive Table View */
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Peringkat</th>
                <th>Nama Laptop</th>
                <th>Brand</th>
                <th>Harga</th>
                <th>RAM</th>
                <th>SSD</th>
                <th>CPU (Rubrik 1–5)</th>
                <th>Baterai (mAh)</th>
                <th>Berat (kg)</th>
                <th>Layar (1–5)</th>
                <th>Skor SAW</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filteredAlternatives.map(laptop => {
                const rankInfo = rankMap[laptop.id];
                const isCompared = comparedIds.includes(laptop.id);
                return (
                  <tr key={laptop.id}>
                    <td>
                      {rankInfo ? (
                        <div
                          className={`badge-rank ${rankInfo.rank === 1 ? 'badge-rank-1' : rankInfo.rank === 2 ? 'badge-rank-2' : rankInfo.rank === 3 ? 'badge-rank-3' : 'badge-rank-default'}`}
                          style={{ width: '28px', height: '28px', fontSize: '0.8rem' }}
                        >
                          #{rankInfo.rank}
                        </div>
                      ) : '—'}
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <LaptopImage imageUrl={laptop.imageUrl} alt={`Gambar ${laptop.brand || ''} ${laptop.model || laptop.name}`} width={64} height={48} />
                        <span style={{ fontWeight: 600 }}>{laptop.model || laptop.name}</span>
                      </div>
                    </td>
                    <td><span className="laptop-brand">{laptop.brand || '—'}</span></td>
                    <td className="numeric-data">{laptop.price != null ? formatCurrencyIDR(laptop.price) : '—'}</td>
                    <td className="numeric-data">{laptop.ram != null ? `${laptop.ram} GB` : '—'}</td>
                    <td className="numeric-data">{laptop.ssd != null ? `${laptop.ssd} GB` : '—'}</td>
                    <td className="numeric-data">{laptop.processorScore != null ? `Skala ${laptop.processorScore}/5` : '—'}</td>
                    <td className="numeric-data">{laptop.batteryMah != null ? Number(laptop.batteryMah).toLocaleString('id-ID') : '—'}</td>
                    <td className="numeric-data">{laptop.weight != null ? laptop.weight : '—'}</td>
                    <td className="numeric-data">{laptop.displayScore != null ? `${Number(laptop.displayScore).toFixed(2)}/5` : '—'}</td>
                    <td className="numeric-data">
                      {rankInfo ? (
                        <strong style={{ color: 'var(--color-cyan-400)' }}>
                          {rankInfo.displayScoreFormatted ?? rankInfo.sawDisplayScore}
                        </strong>
                      ) : '—'}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button
                          type="button"
                          className={`btn btn-sm ${isCompared ? 'btn-primary' : 'btn-secondary'}`}
                          onClick={() => toggleCompare(laptop.id)}
                          aria-label={isCompared ? 'Hapus dari perbandingan' : 'Tambah ke perbandingan'}
                        >
                          {isCompared ? '✓' : '+'}
                        </button>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => onSelectLaptop(laptop.id)}
                        >
                          Detail
                        </button>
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
