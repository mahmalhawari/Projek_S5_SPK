import React, { useRef } from 'react';
import { useLaptop } from '../../lib/laptopContext.jsx';
import { Icon } from '../../components/common/Icons.jsx';
import { formatCurrencyIDR } from '../../domain/scoring.js';
import { LaptopImage } from '../../components/laptop/LaptopImage.jsx';

export function AdminReport({ onNavigate }) {
  const { sawResult, criteriaDefinitions, weights, eligibleLaptops } = useLaptop();
  const printRef = useRef();

  function handlePrint() {
    window.print();
  }

  if (!sawResult?.isValid) {
    return (
      <div className="page-container">
        <div className="page-header">
          <div className="page-header-info">
            <h1><Icon name="book" size={26} style={{ color: 'var(--color-blue-400)' }} /><span>Laporan Hasil Rekomendasi</span></h1>
          </div>
        </div>
        <div className="panel">
          <div className="alert-box alert-danger">
            <Icon name="alert" size={18} style={{ flexShrink: 0 }} />
            <div>Kalkulasi SAW belum valid. Selesaikan pengaturan bobot dan data laptop terlebih dahulu.</div>
          </div>
          <button className="btn btn-primary" style={{ marginTop: '16px' }} onClick={() => onNavigate('calculation')}>
            Ke Halaman Perhitungan
          </button>
        </div>
      </div>
    );
  }

  const topRanked = sawResult.topRanked;
  const now = new Date(sawResult.calculatedAt || Date.now());

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="page-header-info">
          <h1><Icon name="book" size={26} style={{ color: 'var(--color-blue-400)' }} /><span>Laporan Hasil Rekomendasi</span></h1>
          <p>Dokumen ringkasan metodologi, data, dan hasil perhitungan SAW untuk kebutuhan pelaporan penelitian.</p>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button className="btn btn-secondary btn-sm" onClick={() => onNavigate('ranking')}>
            <Icon name="trophy" size={14} /><span>Kembali ke Peringkat</span>
          </button>
          <button className="btn btn-primary btn-sm" onClick={handlePrint}>
            <Icon name="sparkles" size={14} /><span>Cetak / Simpan PDF</span>
          </button>
        </div>
      </div>

      <div ref={printRef} id="report-content">
        {/* Header Laporan */}
        <div className="panel" style={{ marginBottom: '20px', textAlign: 'center', padding: '28px' }}>
          <div className="badge badge-dummy" style={{ marginBottom: '12px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <Icon name="info" size={13} style={{ color: 'var(--color-cyan-400)' }} />
            Dokumen Laporan Penelitian
          </div>
          <h2 style={{ fontSize: '1.3rem', color: 'var(--color-white-50)', marginBottom: '8px' }}>
            Laporan Hasil SPK Pemilihan Laptop Mahasiswa
          </h2>
          <p style={{ fontSize: '0.88rem', color: 'var(--color-slate-300)', marginBottom: '4px' }}>
            Program Studi Bimbingan dan Konseling Islam (BKI) — IUQI Bogor
          </p>
          <p style={{ fontSize: '0.82rem', color: 'var(--color-slate-400)' }}>
            Metode: Simple Additive Weighting (SAW) | Tanggal: {now.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
        </div>

        {/* Ringkasan Metodologi */}
        <div className="panel" style={{ marginBottom: '20px' }}>
          <div className="panel-header"><h2 className="panel-title">Ringkasan Metodologi</h2></div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: '14px', fontSize: '0.88rem', color: 'var(--color-slate-300)', lineHeight: '1.6' }}>
            <div><strong style={{ color: 'var(--color-white-50)' }}>Metode:</strong> Simple Additive Weighting (SAW)</div>
            <div><strong style={{ color: 'var(--color-white-50)' }}>Jumlah Kriteria:</strong> {criteriaDefinitions.length} kriteria (C1–C7)</div>
            <div><strong style={{ color: 'var(--color-white-50)' }}>Jumlah Alternatif:</strong> {sawResult.alternativeCount} laptop</div>
            <div><strong style={{ color: 'var(--color-white-50)' }}>Total Bobot:</strong> {sawResult.totalWeight}%</div>
            <div><strong style={{ color: 'var(--color-white-50)' }}>Normalisasi Benefit:</strong> r = x / max(x)</div>
            <div><strong style={{ color: 'var(--color-white-50)' }}>Normalisasi Cost:</strong> r = min(x) / x</div>
            <div><strong style={{ color: 'var(--color-white-50)' }}>Nilai Preferensi:</strong> V_i = Σ(w_j × r_ij)</div>
            <div><strong style={{ color: 'var(--color-white-50)' }}>Sumber Benchmark CPU:</strong> PassMark CPU Mark (cpubenchmark.net)</div>
          </div>
        </div>

        {/* Bobot Kriteria */}
        <div className="panel" style={{ marginBottom: '20px' }}>
          <div className="panel-header"><h2 className="panel-title">Bobot Kriteria yang Digunakan</h2></div>
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr><th>Kode</th><th>Kriteria</th><th>Tipe</th><th>Bobot (%)</th><th>w_j (desimal)</th></tr>
              </thead>
              <tbody>
                {criteriaDefinitions.map(c => (
                  <tr key={c.id}>
                    <td><span className="badge badge-dummy">{c.code}</span></td>
                    <td style={{ fontWeight: 600 }}>{c.name}</td>
                    <td>{c.type === 'cost' ? <span className="badge badge-cost">Cost</span> : <span className="badge badge-benefit">Benefit</span>}</td>
                    <td className="numeric-data">{weights[c.id]}%</td>
                    <td className="numeric-data">{sawResult.weightsDecimal[c.id]?.toFixed(4)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr style={{ background: '#0e1728', fontWeight: 700 }}>
                  <td colSpan={3} style={{ textAlign: 'right' }}>Total:</td>
                  <td className="numeric-data">{sawResult.totalWeight}%</td>
                  <td className="numeric-data">1.0000</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        {/* Data Alternatif */}
        <div className="panel" style={{ marginBottom: '20px' }}>
          <div className="panel-header"><h2 className="panel-title">Data Alternatif Laptop</h2></div>
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Kode</th><th>Laptop</th>
                  <th>C1 Harga</th><th>C2 CPU</th><th>C3 RAM</th>
                  <th>C4 SSD</th><th>C5 Baterai</th><th>C6 Berat</th><th>C7 Layar</th>
                </tr>
              </thead>
              <tbody>
                {eligibleLaptops.map((l, i) => (
                  <tr key={l.id}>
                    <td><span className="badge badge-dummy">A{i+1}</span></td>
                    <td><div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><LaptopImage imageUrl={l.imageUrl} alt={`Gambar ${l.brand} ${l.model}`} width={56} height={42} /><span style={{ fontWeight: 600 }}>{l.brand} {l.model}</span></div></td>
                    <td className="numeric-data">{formatCurrencyIDR(l.price)}</td>
                    <td className="numeric-data">{l.processorScore}/5<br /><span style={{ fontSize: '0.7rem', color: 'var(--color-slate-400)' }}>{l.processorBenchmark?.toLocaleString()}</span></td>
                    <td className="numeric-data">{l.ram} GB</td>
                    <td className="numeric-data">{l.ssd} GB</td>
                    <td className="numeric-data">{l.batteryMah?.toLocaleString('id-ID')} mAh</td>
                    <td className="numeric-data">{l.weight} kg</td>
                    <td className="numeric-data">{Number(l.displayScore)?.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Matriks Normalisasi */}
        <div className="panel" style={{ marginBottom: '20px' }}>
          <div className="panel-header"><h2 className="panel-title">Matriks Normalisasi (R)</h2></div>
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Alternatif</th>
                  {criteriaDefinitions.map(c => <th key={c.id}>{c.code}</th>)}
                </tr>
              </thead>
              <tbody>
                {sawResult.normalizedMatrix.map((row, i) => (
                  <tr key={row.id}>
                    <td><div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><LaptopImage imageUrl={sawResult.rankings.find(item => String(item.id) === String(row.id))?.imageUrl} alt={`Gambar ${row.name}`} width={56} height={42} /><span style={{ fontWeight: 600 }}>A{i+1} — {row.name}</span></div></td>
                    {criteriaDefinitions.map(c => (
                      <td key={c.id} className="numeric-data" style={{ color: 'var(--color-cyan-400)' }}>
                        {row.values[c.id]?.toFixed(4)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Hasil Peringkat */}
        <div className="panel" style={{ marginBottom: '20px' }}>
          <div className="panel-header"><h2 className="panel-title">Hasil Perangkingan Akhir</h2></div>
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr><th>Peringkat</th><th>Laptop</th><th>Nilai Preferensi V_i</th><th>Kesesuaian (%)</th></tr>
              </thead>
              <tbody>
                {sawResult.rankings.map(item => (
                  <tr key={item.id} style={{ background: item.rank === 1 ? 'rgba(245,158,11,0.05)' : undefined }}>
                    <td>
                      <div className={`badge-rank ${item.rank===1?'badge-rank-1':item.rank===2?'badge-rank-2':item.rank===3?'badge-rank-3':'badge-rank-default'}`}
                        style={{ width: '32px', height: '32px' }}>#{item.rank}</div>
                    </td>
                    <td><div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><LaptopImage imageUrl={item.imageUrl} alt={`Gambar ${item.name}`} width={56} height={42} /><span style={{ fontWeight: 600 }}>{item.name}<br /><span style={{ fontSize: '0.72rem', color: 'var(--color-slate-400)' }}>{item.brand}</span></span></div></td>
                    <td className="numeric-data"><strong style={{ color: 'var(--color-cyan-400)', fontSize: '1.05rem' }}>{item.displayScoreFormatted}</strong></td>
                    <td className="numeric-data"><span className="badge badge-benefit">{item.scorePercentage}%</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Kesimpulan */}
        <div className="panel" style={{ marginBottom: '20px', borderLeft: '4px solid var(--color-cyan-400)' }}>
          <h2 className="panel-title" style={{ marginBottom: '12px' }}>Kesimpulan</h2>
          <p style={{ lineHeight: '1.7', color: 'var(--color-slate-300)', fontSize: '0.9rem' }}>
            Berdasarkan hasil perhitungan menggunakan metode Simple Additive Weighting (SAW) terhadap {sawResult.alternativeCount} alternatif laptop
            dengan {criteriaDefinitions.length} kriteria dan total bobot {sawResult.totalWeight}%,
            diperoleh laptop dengan nilai preferensi tertinggi (V₁ = <strong style={{ color: 'var(--color-cyan-400)' }}>{topRanked?.displayScoreFormatted}</strong>) adalah{' '}
            <strong style={{ color: 'var(--color-white-50)' }}>{topRanked?.name}</strong> ({topRanked?.brand}) dengan harga {formatCurrencyIDR(topRanked?.price)}.
          </p>
          <p style={{ lineHeight: '1.7', color: 'var(--color-slate-400)', fontSize: '0.82rem', marginTop: '10px', fontStyle: 'italic' }}>
            Catatan: Hasil rekomendasi ini merupakan hasil kalkulasi berdasarkan kriteria, bobot, dan data yang ditetapkan peneliti.
            Keputusan pemilihan akhir tetap berada pada pertimbangan mahasiswa secara pribadi.
          </p>
        </div>
      </div>

      <style>{`
        @media print {
          .topbar, .sidebar, .page-header > div:last-child, button { display: none !important; }
          body, .app-container, .main-wrapper { background: white !important; color: black !important; }
          .panel { border: 1px solid #ccc !important; background: white !important; }
          .data-table th { background: #f0f0f0 !important; color: black !important; }
          .data-table td { color: black !important; }
        }
      `}</style>
    </div>
  );
}
