import React from 'react';
import { useLaptop } from '../../lib/laptopContext.jsx';
import { Icon } from '../../components/common/Icons.jsx';
import { formatCurrencyIDR } from '../../domain/scoring.js';
import { LaptopImage } from '../../components/laptop/LaptopImage.jsx';

export function AdminRanking({ onNavigate, onSelectLaptop }) {
  const { sawResult, criteriaDefinitions, weights } = useLaptop();

  if (!sawResult?.isValid) {
    return (
      <div className="page-container">
        <div className="page-header">
          <div className="page-header-info">
            <h1><Icon name="trophy" size={26} style={{ color: '#F59E0B' }} /><span>Hasil Perangkingan</span></h1>
          </div>
        </div>
        <div className="panel">
          <div className="alert-box alert-danger">
            <Icon name="alert" size={18} style={{ flexShrink: 0 }} />
            <div>
              <strong>Kalkulasi Belum Valid</strong>
              <div>{sawResult?.errors?.[0] ?? 'Periksa bobot dan data laptop.'}</div>
            </div>
          </div>
          <button className="btn btn-primary" style={{ marginTop: '16px' }} onClick={() => onNavigate('weights')}>
            Perbaiki Bobot Kriteria
          </button>
        </div>
      </div>
    );
  }

  const { rankings } = sawResult;

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="page-header-info">
          <h1><Icon name="trophy" size={26} style={{ color: '#F59E0B' }} /><span>Hasil Perangkingan Alternatif</span></h1>
          <p>Diurutkan berdasarkan nilai preferensi V_i dari tertinggi ke terendah menggunakan metode SAW.</p>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button className="btn btn-secondary btn-sm" onClick={() => onNavigate('calculation')}>
            <Icon name="calculator" size={14} /><span>Lihat Matriks</span>
          </button>
          <button className="btn btn-primary btn-sm" onClick={() => onNavigate('report')}>
            <Icon name="book" size={14} /><span>Buat Laporan</span>
          </button>
        </div>
      </div>

      {/* Podium Top 3 */}
      {rankings.length >= 3 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))', gap: '16px', marginBottom: '28px' }}>
          {rankings.slice(0, 3).map(item => (
            <div key={item.id} className="panel" style={{
              border: item.rank === 1 ? '1px solid rgba(245,158,11,0.5)' : '1px solid var(--color-border)',
              background: item.rank === 1 ? 'linear-gradient(180deg,rgba(245,158,11,0.08),#131F33)' : 'var(--color-panel)'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                <span className={`badge-rank ${item.rank===1?'badge-rank-1':item.rank===2?'badge-rank-2':'badge-rank-3'}`}>#{item.rank}</span>
                <span className="badge badge-dummy">{item.rank === 1 ? 'Rekomendasi Utama' : `Peringkat ${item.rank}`}</span>
              </div>
              <LaptopImage imageUrl={item.imageUrl} alt={`Gambar ${item.name}`} height={140} />
              <span className="laptop-brand">{item.brand}</span>
              <h3 style={{ fontSize: '1rem', color: 'var(--color-white-50)', margin: '4px 0 8px' }}>{item.name}</h3>
              <div style={{ fontWeight: 800, fontSize: '1.15rem', color: 'var(--color-white-50)', marginBottom: '12px' }}>
                {formatCurrencyIDR(item.price)}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--color-border)', paddingTop: '12px' }}>
                <div>
                  <span style={{ fontSize: '0.72rem', color: 'var(--color-slate-400)', display: 'block' }}>Skor SAW</span>
                  <strong style={{ color: 'var(--color-cyan-400)', fontSize: '1.1rem' }}>
                    {item.displayScoreFormatted} <span style={{ fontSize: '0.78rem', color: 'var(--color-slate-400)' }}>({item.scorePercentage}%)</span>
                  </strong>
                </div>
                <button className="btn btn-secondary btn-sm" onClick={() => onSelectLaptop(item.id)}>Detail</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tabel Lengkap */}
      <div className="panel">
        <div className="panel-header">
          <h2 className="panel-title">
            <Icon name="award" size={18} style={{ color: 'var(--color-cyan-400)' }} />
            Tabel Peringkat Lengkap ({rankings.length} Alternatif)
          </h2>
          <span style={{ fontSize: '0.82rem', color: 'var(--color-slate-400)' }}>Diurutkan berdasarkan V_i presisi penuh</span>
        </div>
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Rank</th>
                <th>Laptop</th>
                <th>Harga (C1)</th>
                <th>CPU (C2)</th>
                <th>RAM (C3)</th>
                <th>SSD (C4)</th>
                <th>Baterai (C5)</th>
                <th>Berat (C6)</th>
                <th>Layar (C7)</th>
                <th>V_i</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {rankings.map(item => (
                <tr key={item.id} style={{ background: item.rank === 1 ? 'rgba(245,158,11,0.04)' : undefined }}>
                  <td>
                    <div className={`badge-rank ${item.rank===1?'badge-rank-1':item.rank===2?'badge-rank-2':item.rank===3?'badge-rank-3':'badge-rank-default'}`}
                      style={{ width: '32px', height: '32px' }}>#{item.rank}</div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <LaptopImage imageUrl={item.imageUrl} alt={`Gambar ${item.name}`} width={64} height={48} />
                      <div>
                    <div style={{ fontWeight: 600, color: 'var(--color-white-50)', fontSize: '0.88rem' }}>{item.name}</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--color-slate-400)' }}>{item.brand} · {item.processorName}</div>
                      </div>
                    </div>
                  </td>
                  <td className="numeric-data">{formatCurrencyIDR(item.price)}</td>
                  <td className="numeric-data">{item.processorScore}/5<br /><span style={{ fontSize: '0.7rem', color: 'var(--color-slate-400)' }}>{item.processorBenchmark?.toLocaleString()}</span></td>
                  <td className="numeric-data">{item.ram} GB</td>
                  <td className="numeric-data">{item.ssd} GB</td>
                  <td className="numeric-data">{item.batteryMah?.toLocaleString('id-ID')} mAh</td>
                  <td className="numeric-data">{item.weight} kg</td>
                  <td className="numeric-data">{Number(item.displayScore)?.toFixed(2)}</td>
                  <td className="numeric-data">
                    <strong style={{ color: 'var(--color-cyan-400)', fontSize: '1.02rem' }}>{item.displayScoreFormatted}</strong>
                    <div style={{ fontSize: '0.7rem', color: 'var(--color-slate-400)' }}>{item.scorePercentage}%</div>
                  </td>
                  <td>
                    <button className="btn btn-secondary btn-sm" onClick={() => onSelectLaptop(item.id)}>Analisis</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
