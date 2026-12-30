import React, { useEffect, useState } from 'react';
import { resolveApiAssetUrl } from '../../services/api.js';
import { Icon } from '../common/Icons.jsx';

export function LaptopImage({ imageUrl, alt, height = 180, width = '100%', className = '' }) {
  const [failed, setFailed] = useState(false);
  const source = resolveApiAssetUrl(imageUrl);

  useEffect(() => setFailed(false), [source]);

  return (
    <div
      className={className}
      style={{
        height,
        width,
        overflow: 'hidden',
        display: 'grid',
        placeItems: 'center',
        borderRadius: 'var(--radius-md)',
        border: '1px solid var(--color-border)',
        background: 'var(--color-muted-panel)',
        color: 'var(--color-slate-400)',
        flexShrink: 0
      }}
    >
      {source && !failed ? (
        <img src={source} alt={alt} crossOrigin="anonymous" onError={() => setFailed(true)} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
      ) : (
        <div role="img" aria-label={`Gambar ${alt} belum ditambahkan`} style={{ display: 'grid', justifyItems: 'center', gap: '6px' }}>
          <Icon name="laptop" size={32} />
          <span style={{ fontSize: '0.75rem' }}>Gambar belum tersedia</span>
        </div>
      )}
    </div>
  );
}
