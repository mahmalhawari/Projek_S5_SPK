import React from 'react';
import { useLaptop } from '../../lib/laptopContext.jsx';
import { Icon } from '../../components/common/Icons.jsx';

export function UserMethod({ onNavigate }) {
  const { criteriaDefinitions, weights } = useLaptop();

  return (
    <div className="user-page-container">
      <div className="page-header">
        <div className="page-header-info">
          <h1><Icon name="book" size={26} style={{ color: 'var(--color-cyan-400)' }} /><span>Panduan Metode SAW</span></h1>
          <p>Penjelasan metode <em>Simple Additive Weighting (SAW)</em> yang digunakan dalam sistem ini.</p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => onNavigate('recommendations')}>
          <Icon name="trophy" size={14} /><span>Lihat Rekomendasi</span>
        </button>
      </div>

      {/* Pengenalan */}
      <div className="panel" style={{ marginBottom: '20px' }}>
        <h2 className="panel-title" style={{ marginBottom: '12px' }}>Apa itu Metode SAW?</h2>
        <p style={{ lineHeight: '1.7', color: 'var(--color-slate-300)', marginBottom: '12px' }}>
          <strong>Simple Additive Weighting (SAW)</strong> adalah metode pengambilan keputusan multi-kriteria yang mencari penjumlahan terbobot dari nilai kinerja setiap alternatif pada seluruh kriteria. Metode ini transparan — setiap nilai rekomendasi dapat ditelusuri langkah per langkah.
        </p>
      </div>

      {/* 4 Langkah */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '24px' }}>
        {[
          { n: '1', title: 'Matriks Keputusan (X)', color: 'var(--color-blue-400)', desc: 'Kumpulkan nilai 7 kriteria setiap laptop: Harga, CPU skor, RAM, SSD, Baterai mAh, Berat, dan Skor Layar.' },
          {
            n: '2', title: 'Normalisasi (R)', color: 'var(--color-cyan-400)',
            desc: 'Ubah semua nilai ke skala 0–1 sesuai jenis kriteria:',
            formulas: [
              { type: 'Benefit (RAM, SSD, CPU, Baterai, Layar)', formula: 'r_ij = x_ij / max(x_j)' },
              { type: 'Cost (Harga, Berat)', formula: 'r_ij = min(x_j) / x_ij' }
            ]
          },
          { n: '3', title: 'Perkalian Bobot (W × R)', color: 'var(--color-emerald-400)', desc: 'Kalikan nilai normalisasi dengan bobot kriteria: kontribusi = w_j × r_ij. Bobot w_j = persentase / 100.' },
          { n: '4', title: 'Nilai Preferensi (V_i)', color: 'var(--color-warning)', desc: 'Jumlahkan semua kontribusi: V_i = Σ(w_j × r_ij). Laptop dengan V_i tertinggi = peringkat pertama.' },
        ].map(s => (
          <div key={s.n} className="panel">
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '10px' }}>
              <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: `rgba(${s.color === 'var(--color-blue-400)' ? '96,165,250' : s.color === 'var(--color-cyan-400)' ? '34,211,238' : s.color === 'var(--color-emerald-400)' ? '52,211,153' : '251,191,36'},0.2)`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, color: s.color, flexShrink: 0 }}>{s.n}</div>
              <h3 style={{ fontSize: '1.05rem', color: 'var(--color-white-50)' }}>{s.title}</h3>
            </div>
            <p style={{ fontSize: '0.9rem', color: 'var(--color-slate-300)', lineHeight: '1.6' }}>{s.desc}</p>
            {s.formulas && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))', gap: '10px', marginTop: '10px' }}>
                {s.formulas.map(f => (
                  <div key={f.type} style={{ padding: '10px 14px', background: 'var(--color-navy-950)', borderRadius: 'var(--radius-sm)' }}>
                    <div style={{ fontSize: '0.78rem', color: 'var(--color-slate-400)', marginBottom: '4px' }}>{f.type}</div>
                    <code style={{ color: 'var(--color-cyan-400)', fontSize: '0.9rem' }}>{f.formula}</code>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Kriteria & Bobot Aktif */}
      <div className="panel" style={{ marginBottom: '20px' }}>
        <div className="panel-header"><h2 className="panel-title">Kriteria & Bobot yang Digunakan</h2></div>
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr><th>Kode</th><th>Kriteria</th><th>Tipe</th><th>Bobot</th><th>w_j</th></tr>
            </thead>
            <tbody>
              {criteriaDefinitions.map(c => (
                <tr key={c.id}>
                  <td><span className="badge badge-dummy" style={{ fontWeight: 800 }}>{c.code}</span></td>
                  <td style={{ fontWeight: 600 }}>{c.name}<div style={{ fontSize: '0.72rem', color: 'var(--color-slate-400)' }}>{c.unit}</div></td>
                  <td>{c.type === 'cost' ? <span className="badge badge-cost">Cost</span> : <span className="badge badge-benefit">Benefit</span>}</td>
                  <td className="numeric-data" style={{ fontWeight: 700 }}>{weights[c.id] ?? 0}%</td>
                  <td className="numeric-data" style={{ color: 'var(--color-cyan-400)' }}>{((Number(weights[c.id]) || 0) / 100).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr style={{ background: '#0e1728', fontWeight: 700 }}>
                <td colSpan={3} style={{ textAlign: 'right', color: 'var(--color-slate-300)' }}>Total:</td>
                <td className="numeric-data" style={{ color: 'var(--color-success)' }}>
                  {Object.values(weights).reduce((a, b) => a + (Number(b) || 0), 0)}%
                </td>
                <td className="numeric-data" style={{ color: 'var(--color-white-50)' }}>1.00</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Etika */}
      <div className="panel" style={{ background: 'linear-gradient(135deg,rgba(34,211,238,0.04),var(--color-panel))', border: '1px solid rgba(34,211,238,0.3)' }}>
        <h3 style={{ fontSize: '1rem', color: 'var(--color-cyan-400)', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
          <Icon name="info" size={16} />Batasan Sistem
        </h3>
        <p style={{ fontSize: '0.85rem', color: 'var(--color-slate-300)', lineHeight: '1.6' }}>
          Sistem ini adalah alat bantu pengambilan keputusan, bukan penjamin laptop terbaik secara mutlak.
          Hasil sangat dipengaruhi oleh pemilihan kriteria, bobot yang ditetapkan peneliti, dan keakuratan data spesifikasi.
          Keputusan akhir tetap pada mahasiswa dengan mempertimbangkan kebutuhan pribadi, ketersediaan di pasaran, dan garansi resmi.
        </p>
      </div>
    </div>
  );
}
