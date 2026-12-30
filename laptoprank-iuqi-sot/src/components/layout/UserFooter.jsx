import React from 'react';
import { Icon } from '../common/Icons.jsx';

export function UserFooter({ onNavigate }) {
  return (
    <footer className="user-footer">
      <div className="user-footer-container">
        <div className="user-footer-grid">

          {/* Identitas */}
          <div className="user-footer-col">
            <div className="user-footer-brand">
              <img src="/logo.svg" alt="Logo LaptopRank IUQI" className="brand-logo" />
              <span style={{ fontWeight: 700, fontSize: '1.1rem', color: 'var(--color-white-50)' }}>
                LaptopRank IUQI
              </span>
            </div>
            <p style={{ fontSize: '0.85rem', color: 'var(--color-slate-400)', marginTop: '8px', lineHeight: '1.6' }}>
              Sistem Pendukung Keputusan Pemilihan Laptop bagi Mahasiswa Program Studi
              Bimbingan dan Konseling Islam (BKI) IUQI Bogor, berbasis metode{' '}
              <em>Simple Additive Weighting (SAW)</em>.
            </p>
            <div style={{
              marginTop: '12px',
              display: 'inline-flex', alignItems: 'center', gap: '6px',
              fontSize: '0.78rem', color: 'var(--color-slate-500)',
            }}>
              <Icon name="info" size={13} style={{ color: 'var(--color-slate-500)' }} />
              <span>Sistem Pendukung Keputusan Akademik BKI IUQI Bogor</span>
            </div>
          </div>

          {/* Menu */}
          <div className="user-footer-col">
            <h4 className="user-footer-title">Menu</h4>
            <ul className="user-footer-list">
              <li><button className="user-footer-link" onClick={() => onNavigate('home')}>Beranda</button></li>
              <li><button className="user-footer-link" onClick={() => onNavigate('catalog')}>Katalog Laptop</button></li>
              <li><button className="user-footer-link" onClick={() => onNavigate('recommendations')}>Pemeringkatan</button></li>
              <li><button className="user-footer-link" onClick={() => onNavigate('criteria')}>Kriteria &amp; Bobot</button></li>
              <li><button className="user-footer-link" onClick={() => onNavigate('method')}>Metode SAW</button></li>
              <li><button className="user-footer-link" onClick={() => onNavigate('about')}>Tentang</button></li>
            </ul>
          </div>

          {/* Transparansi */}
          <div className="user-footer-col">
            <h4 className="user-footer-title">Transparansi Sistem</h4>
            <p style={{ fontSize: '0.8rem', color: 'var(--color-slate-400)', lineHeight: '1.7' }}>
              Setiap skor dan peringkat dihasilkan dari satu modul SAW terpusat dengan bobot
              kriteria aktif yang dapat diperiksa dan disesuaikan melalui halaman Kriteria &amp; Bobot.
              Tidak ada nilai yang diperkeras atau dikodekan secara manual.
            </p>
          </div>

        </div>

        {/* Baris bawah */}
        <div className="user-footer-bottom">
          <div>
            © {new Date().getFullYear()} LaptopRank IUQI Bogor.
            Dikembangkan untuk mendukung pengambilan keputusan objektif mahasiswa BKI.
          </div>
          <div style={{ color: 'var(--color-slate-500)', fontSize: '0.75rem' }}>
            SPK Berbasis SAW · 7 Kriteria Terukur
          </div>
        </div>
      </div>
    </footer>
  );
}
