import React from 'react';
import { useLaptop } from '../lib/laptopContext.jsx';
import { WeightEditor } from '../components/criteria/WeightEditor.jsx';
import { Icon } from '../components/common/Icons.jsx';

export function CriteriaWeights({ weights, onWeightChange, onResetWeights, onNavigate }) {
  const { isCustomWeights } = useLaptop();

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="page-header-info">
          <h1><Icon name="sliders" size={28} /><span>Kriteria & Bobot</span></h1>
          <p>
            Tujuh kriteria sesuai model SAW dari backend. Bobot dimasukkan dalam persen dan harus berjumlah tepat 100%.
            Perubahan di halaman portal mahasiswa bersifat simulasi sesi; bobot resmi hanya dapat diubah oleh Admin.
          </p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => onNavigate('ranking')}>
          <Icon name="trophy" size={16} /><span>Lihat Pemeringkatan</span>
        </button>
      </div>

      {isCustomWeights && (
        <div className="alert-box alert-info" role="status" style={{ marginBottom: '16px' }}>
          <Icon name="info" size={18} style={{ flexShrink: 0 }} />
          <div>
            <strong>Mode Simulasi Mahasiswa:</strong> Anda sedang menggunakan bobot kustom sementara. Klik <em>Reset Default</em> untuk kembali menggunakan bobot resmi dari server backend.
          </div>
        </div>
      )}

      <WeightEditor weights={weights} onWeightChange={onWeightChange} onResetWeights={onResetWeights} />
    </div>
  );
}
