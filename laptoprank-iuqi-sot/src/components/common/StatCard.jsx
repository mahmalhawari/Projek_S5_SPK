import React from 'react';
import { Icon } from './Icons.jsx';

const ACCENT = {
  blue:  { color: 'var(--color-blue-400)',  glow: 'var(--shadow-glow-blue)', gradient: 'linear-gradient(135deg,rgba(59,130,246,0.15),rgba(59,130,246,0.03))' },
  cyan:  { color: 'var(--color-cyan-400)',  glow: 'var(--shadow-glow-cyan)', gradient: 'linear-gradient(135deg,rgba(34,211,238,0.12),rgba(34,211,238,0.02))' },
  gold:  { color: 'var(--color-gold)',      glow: 'var(--shadow-glow-gold)', gradient: 'linear-gradient(135deg,rgba(245,158,11,0.12),rgba(245,158,11,0.02))' },
  green: { color: 'var(--color-success)',   glow: '0 0 20px -3px rgba(52,211,153,0.25)', gradient: 'linear-gradient(135deg,rgba(52,211,153,0.10),rgba(52,211,153,0.02))' },
};

export function StatCard({ label, value, description, icon, accentColor = 'blue' }) {
  const a = ACCENT[accentColor] ?? ACCENT.blue;

  return (
    <div className="stat-card" style={{ background: `${a.gradient}, var(--color-panel)` }}>
      {/* Accent stripe atas */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0,
        height: '3px',
        background: a.color,
        borderRadius: 'var(--radius-xl) var(--radius-xl) 0 0',
        opacity: 0.7,
      }} />

      <div className="stat-card-header">
        <span>{label}</span>
        {icon && (
          <div style={{
            width: '32px', height: '32px',
            borderRadius: 'var(--radius-md)',
            background: `rgba(255,255,255,0.05)`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Icon name={icon} size={17} style={{ color: a.color }} />
          </div>
        )}
      </div>

      <div className="stat-card-value" style={{ color: 'var(--color-white-50)' }}>
        {value}
      </div>

      {description && (
        <div className="stat-card-desc">{description}</div>
      )}
    </div>
  );
}
