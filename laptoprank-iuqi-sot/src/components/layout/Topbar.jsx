import React from 'react';
import { Icon } from '../common/Icons.jsx';
import { ADMIN_NAV_ITEMS } from '../../app/navigation.js';
import { useLaptop } from '../../lib/laptopContext.jsx';

export function Topbar({ currentTab, onOpenMenu, onSwitchToUser, selectedLaptopId, onClearSelectedLaptop }) {
  const { sawResult } = useLaptop();
  const navItem = ADMIN_NAV_ITEMS.find(n => n.id === currentTab);
  const pageTitle = selectedLaptopId ? 'Detail Laptop' : (navItem?.label ?? 'Dashboard');
  const isValid = sawResult?.isValid;

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button className="menu-toggle" onClick={onOpenMenu} aria-label="Buka Menu">
          <Icon name="menu" size={20} />
        </button>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {selectedLaptopId && (
            <button className="btn btn-ghost btn-sm" onClick={onClearSelectedLaptop} style={{ padding: '4px 8px' }}>
              <Icon name="arrowLeft" size={16} /><span>Kembali</span>
            </button>
          )}
          <span style={{ color: 'var(--color-slate-400)', fontSize: '0.88rem' }}>Panel Admin</span>
          <span style={{ color: 'var(--color-slate-500)' }}>/</span>
          <span style={{ fontWeight: 600, color: 'var(--color-white-50)', fontSize: '0.92rem' }}>{pageTitle}</span>
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <div className={`badge ${isValid ? 'badge-benefit' : 'badge-cost'}`}
          style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '4px 10px' }}>
          <Icon name={isValid ? 'check' : 'alert'} size={13} />
          <span>{isValid ? 'SAW Valid' : 'SAW Belum Valid'}</span>
        </div>
        {onSwitchToUser && (
          <button className="btn btn-primary btn-sm" onClick={onSwitchToUser}>
            <Icon name="laptop" size={14} /><span>Portal Mahasiswa</span>
          </button>
        )}
      </div>
    </header>
  );
}
