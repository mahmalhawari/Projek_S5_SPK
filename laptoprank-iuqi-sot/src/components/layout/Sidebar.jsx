import React from 'react';
import { ADMIN_NAV_ITEMS } from '../../app/navigation.js';
import { Icon } from '../common/Icons.jsx';
import { useAuth } from '../../lib/authContext.jsx';

export function Sidebar({ currentTab, onSelectTab, isOpen, onClose }) {
  const { admin, logout } = useAuth();

  async function handleLogout() {
    await logout();
  }

  return (
    <>
      {isOpen && <div className="sidebar-backdrop" onClick={onClose} aria-hidden="true" />}
      <aside className={`sidebar ${isOpen ? 'open' : ''}`} aria-label="Navigasi Admin">
        <div className="sidebar-header">
          <div className="brand-badge">
            <img
              src="/logo.svg"
              alt="Logo LaptopRank IUQI"
              className="brand-logo"
              style={{ width: '32px', height: '32px', flex: '0 0 auto' }}
            />
            <div>
              <div>LaptopRank</div>
              <span className="brand-subtitle">IUQI Bogor — Admin</span>
            </div>
          </div>
          {isOpen && (
            <button className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Tutup Menu">
              <Icon name="close" size={18} />
            </button>
          )}
        </div>

        <nav className="sidebar-nav">
          {ADMIN_NAV_ITEMS.map(item => {
            const isActive = currentTab === item.id;
            return (
              <button key={item.id} className={`nav-link ${isActive ? 'active' : ''}`}
                onClick={() => { onSelectTab(item.id); if (onClose) onClose(); }}
                aria-current={isActive ? 'page' : undefined}>
                <Icon name={item.icon} size={18} />
                <span style={{ flex: 1 }}>{item.label}</span>
                {item.badge && <span className="badge badge-dummy" style={{ fontSize: '0.65rem' }}>{item.badge}</span>}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          {admin && (
            <div style={{ marginBottom: '8px', padding: '8px 10px', background: 'var(--color-muted-panel)', borderRadius: 'var(--radius-sm)', fontSize: '0.78rem' }}>
              <div style={{ color: 'var(--color-white-50)', fontWeight: 600 }}>{admin.name}</div>
              <div style={{ color: 'var(--color-slate-400)' }}>{admin.email}</div>
            </div>
          )}
          <button className="nav-link" onClick={handleLogout} style={{ color: 'var(--color-danger)', width: '100%' }}
            aria-label="Logout dari panel admin">
            <Icon name="close" size={18} />
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}
