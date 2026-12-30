import React, { useState } from 'react';
import { USER_NAV_ITEMS } from '../../app/navigation.js';
import { Icon } from '../common/Icons.jsx';

export function UserNavbar({ currentTab, onSelectTab, onSwitchToAdmin }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  function nav(id) { onSelectTab(id); setMobileOpen(false); }

  const items = USER_NAV_ITEMS;

  return (
    <header className="user-navbar-wrapper">
      <div className="user-navbar-container">
        <div className="user-brand" onClick={() => nav('home')} role="button" tabIndex={0}
          onKeyDown={e => { if (e.key === 'Enter') nav('home'); }} style={{ cursor: 'pointer' }}>
          <img src="/logo.svg" alt="Logo SPK Laptop BKI IUQI" className="brand-logo" style={{ width: '36px', height: '36px' }} />
          <div>
            <div className="user-brand-title">LaptopRank <span className="user-brand-highlight">IUQI</span></div>
            <div className="user-brand-subtitle">Portal Mahasiswa BKI</div>
          </div>
        </div>

        <nav className="user-nav-links" aria-label="Navigasi Mahasiswa">
          {items.map(item => {
            const isActive = currentTab === item.id;
            return (
              <button key={item.id} className={`user-nav-link ${isActive ? 'active' : ''}`}
                onClick={() => nav(item.id)} aria-current={isActive ? 'page' : undefined}>
                <Icon name={item.icon} size={16} />
                <span>{item.label}</span>
                {item.badge && (
                  <span className="badge badge-dummy" style={{ fontSize: '0.65rem', padding: '1px 5px' }}>{item.badge}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="user-nav-actions">
          <button className="user-mobile-toggle" onClick={() => setMobileOpen(v => !v)}
            aria-label={mobileOpen ? 'Tutup Menu' : 'Buka Menu'} aria-expanded={mobileOpen}>
            <Icon name={mobileOpen ? 'close' : 'menu'} size={22} />
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="user-mobile-drawer">
          <nav className="user-mobile-nav">
            {items.map(item => (
              <button key={item.id} className={`user-mobile-nav-item ${currentTab===item.id?'active':''}`}
                onClick={() => nav(item.id)}>
                <Icon name={item.icon} size={18} />
                <span style={{ flex: 1, textAlign: 'left' }}>{item.label}</span>
                {item.badge && <span className="badge badge-dummy" style={{ fontSize: '0.7rem' }}>{item.badge}</span>}
              </button>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
