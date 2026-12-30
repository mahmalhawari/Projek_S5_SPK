import React, { useState } from 'react';
import { CRITERIA_DEFINITIONS } from '../../domain/criteria.js';
import { formatCurrencyIDR } from '../../domain/scoring.js';
import { Icon } from '../common/Icons.jsx';
import { LaptopImage } from '../laptop/LaptopImage.jsx';
import { useLaptop } from '../../lib/laptopContext.jsx';

const STAGES = [
  { id: 'decision', label: '1. Matriks keputusan' },
  { id: 'normalized', label: '2. Normalisasi' },
  { id: 'weighted', label: '3. Kontribusi dan skor' }
];

function formatCriterionValue(criterion, value) {
  if (!Number.isFinite(value)) return '—';
  if (criterion.id === 'price') return formatCurrencyIDR(value);
  if (criterion.id === 'ram' || criterion.id === 'ssd') return `${value} GB`;
  if (criterion.id === 'batteryMah') return `${value.toLocaleString('id-ID')} mAh`;
  if (criterion.id === 'weight') return `${value} kg`;
  return `${Number(value).toFixed(2)}/5`;
}

export function MatrixView({ sawResult }) {
  const [activeTab, setActiveTab] = useState('normalized');
  const { laptops } = useLaptop();
  const laptopById = new Map(laptops.map(laptop => [String(laptop.id), laptop]));

  if (!sawResult || !sawResult.isValid) {
    return (
      <div className="panel" role="status">
        <p style={{ color: 'var(--color-danger)' }}>
          Matriks belum tersedia. Periksa data alternatif dan pastikan bobot berjumlah tepat 100%.
        </p>
      </div>
    );
  }

  const { decisionMatrix, normalizedMatrix, weightedMatrix, extremes, weightsDecimal } = sawResult;
  const rows = activeTab === 'decision'
    ? decisionMatrix
    : activeTab === 'normalized' ? normalizedMatrix : weightedMatrix;

  return (
    <div className="panel" aria-labelledby="matrix-view-title">
      <div className="panel-header">
        <div>
          <h2 id="matrix-view-title" className="panel-title">
            <Icon name="calculator" size={20} style={{ color: 'var(--color-cyan-400)' }} />
            <span>Tahapan Matriks Perhitungan SAW</span>
          </h2>
          <p style={{ fontSize: '0.85rem', color: 'var(--color-slate-400)', marginTop: '4px' }}>
            Nilai mentah, normalisasi, kontribusi berbobot, dan skor akhir dari alternatif yang sama.
          </p>
        </div>
      </div>

      <div role="group" aria-label="Tahap matriks SAW" style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '16px' }}>
        {STAGES.map(stage => (
          <button
            key={stage.id}
            type="button"
            className={`btn btn-sm ${activeTab === stage.id ? 'btn-primary' : 'btn-secondary'}`}
            aria-pressed={activeTab === stage.id}
            onClick={() => setActiveTab(stage.id)}
          >
            {stage.label}
          </button>
        ))}
      </div>

      <div className="panel" style={{ marginBottom: '16px', padding: '12px 16px' }}>
        {activeTab === 'decision' && <span>Matriks keputusan menampilkan nilai mentah. Rumus normalisasi: benefit <code>x / max(x)</code>; cost <code>min(x) / x</code>.</span>}
        {activeTab === 'normalized' && <span>Nilai normalisasi berada pada rentang 0–1. Bobot desimal dihitung dari bobot persen dibagi 100, tanpa normalisasi otomatis.</span>}
        {activeTab === 'weighted' && <span>Kontribusi tiap kriteria = bobot desimal × nilai normalisasi. Skor preferensi adalah jumlah seluruh kontribusi.</span>}
      </div>

      <div className="table-wrapper">
        <table className="data-table">
          <thead>
            <tr>
              <th>Alternatif</th>
              {CRITERIA_DEFINITIONS.map(criterion => (
                <th key={criterion.id}>
                  {activeTab === 'weighted' ? `Kontribusi ${criterion.code}` : `${criterion.code} · ${criterion.name}`}
                  <br /><span className={`badge ${criterion.type === 'cost' ? 'badge-cost' : 'badge-benefit'}`}>{criterion.type}</span>
                </th>
              ))}
              {activeTab === 'weighted' && <th>Total Vᵢ</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map(row => (
              <tr key={row.id}>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <LaptopImage imageUrl={laptopById.get(String(row.id))?.imageUrl} alt={`Gambar ${row.name}`} width={56} height={42} />
                    <span style={{ fontWeight: 600 }}>{row.name}</span>
                  </div>
                </td>
                {CRITERIA_DEFINITIONS.map(criterion => {
                  const value = row.values[criterion.id];
                  return (
                    <td key={criterion.id} className="numeric-data">
                      {activeTab === 'decision'
                        ? formatCriterionValue(criterion, value)
                        : Number.isFinite(value) ? value.toFixed(4) : '—'}
                    </td>
                  );
                })}
                {activeTab === 'weighted' && <td className="numeric-data"><strong>{row.totalScore.toFixed(4)}</strong></td>}
              </tr>
            ))}
          </tbody>
          {activeTab === 'decision' && (
            <tfoot>
              <tr>
                <th>Nilai acuan</th>
                {CRITERIA_DEFINITIONS.map(criterion => (
                  <td key={criterion.id} className="numeric-data">
                    {criterion.type === 'cost' ? 'Min: ' : 'Max: '}
                    {formatCriterionValue(criterion, extremes[criterion.id]?.targetValue)}
                  </td>
                ))}
              </tr>
            </tfoot>
          )}
          {activeTab === 'normalized' && (
            <tfoot>
              <tr>
                <th>Bobot desimal</th>
                {CRITERIA_DEFINITIONS.map(criterion => (
                  <td key={criterion.id} className="numeric-data">{weightsDecimal[criterion.id]?.toFixed(4)}</td>
                ))}
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}
