import React, { useState, useEffect } from 'react';
import { useLaptop } from '../../lib/laptopContext.jsx';
import { Icon } from '../../components/common/Icons.jsx';
import { resolveApiAssetUrl } from '../../services/api.js';
import {
  calculateDisplayScore,
  calculateProcessorScore
} from '../../domain/criteria.js';
import { validateLaptopData } from '../../domain/validation.js';

function Field({ label, id, type = 'text', value, onChange, error, required = false, hint, min, step, placeholder }) {
  return (
    <div className="form-group">
      <label className="form-label" htmlFor={id}>
        {label}{required && <span style={{ color: 'var(--color-danger)', marginLeft: '4px' }}>*</span>}
      </label>
      <input
        id={id}
        type={type}
        className={`form-input ${error ? 'form-input-error' : ''}`}
        value={value ?? ''}
        onChange={event => onChange(event.target.value)}
        min={min}
        step={step}
        placeholder={placeholder}
        style={error ? { borderColor: 'var(--color-danger)' } : {}}
      />
      {error && <span style={{ fontSize: '0.78rem', color: 'var(--color-danger)', marginTop: '2px' }}>{error}</span>}
      {hint && !error && <span style={{ fontSize: '0.78rem', color: 'var(--color-slate-400)', marginTop: '2px' }}>{hint}</span>}
    </div>
  );
}

function SelectField({ label, id, value, onChange, options, error, required = false }) {
  return (
    <div className="form-group">
      <label className="form-label" htmlFor={id}>
        {label}{required && <span style={{ color: 'var(--color-danger)', marginLeft: '4px' }}>*</span>}
      </label>
      <select
        id={id}
        className={`form-select ${error ? 'form-input-error' : ''}`}
        value={value}
        onChange={event => onChange(event.target.value)}
        style={error ? { borderColor: 'var(--color-danger)' } : {}}
      >
        <option value="">-- Pilih --</option>
        {options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
      {error && <span style={{ fontSize: '0.78rem', color: 'var(--color-danger)', marginTop: '2px' }}>{error}</span>}
    </div>
  );
}

const SCORE_OPTIONS = [1, 2, 3, 4, 5].map(score => ({ value: String(score), label: String(score) }));

const EMPTY_FORM = {
  brand: '', model: '', sku: '', isDemo: false,
  price: '', priceSourceUrl: '', priceVerifiedAt: '',
  processorName: '', processorBenchmark: '',
  ram: '', ssd: '',
  batteryMah: '', batteryVoltage: '', batteryWh: '',
  weight: '',
  screenResolution: '', panelType: '', screenBrightness: '', colorCoverage: '',
  resolutionScore: '', panelScore: '', brightnessScore: '',
  sourceUrl: '', description: '', benchmarkSource: '', benchmarkVerifiedAt: ''
};

export function AdminLaptopForm({ laptopId, onBack }) {
  const { laptops, addLaptop, updateLaptop, uploadLaptopImage, removeLaptopImage } = useLaptop();
  const isEdit = !!laptopId;

  const [form, setForm]         = useState(EMPTY_FORM);
  const [errors, setErrors]     = useState({});
  const [saving, setSaving]     = useState(false);
  const [saved, setSaved]       = useState(false);
  const [storedImage, setStoredImage] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [removeStoredImage, setRemoveStoredImage] = useState(false);
  const [imageError, setImageError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [persistedLaptopId, setPersistedLaptopId] = useState(laptopId || null);

  // Isi form jika mode edit
  useEffect(() => {
    if (isEdit) {
      const found = laptops.find(l => l.id === laptopId);
      if (found) {
        setForm({
          ...EMPTY_FORM,
          ...found,
          price:              found.price ?? '',
          processorBenchmark: found.processorBenchmark ?? '',
          ram:                found.ram ?? '',
          ssd:                found.ssd ?? '',
          batteryMah:         found.batteryMah ?? '',
          batteryVoltage:     found.batteryVoltage ?? '',
          batteryWh:          found.batteryWh ?? '',
          weight:             found.weight ?? '',
          screenBrightness:   found.screenBrightness ?? '',
          resolutionScore:    found.resolutionScore ?? '',
          panelScore:         found.panelScore ?? '',
          brightnessScore:    found.brightnessScore ?? '',
        });
        setStoredImage(found.imageUrl ?? null);
      }
    }
  }, [laptopId, laptops, isEdit]);

  // Hitung skor otomatis
  const computedProcessorScore = form.processorBenchmark
    ? calculateProcessorScore(Number(form.processorBenchmark))
    : null;

  const computedDisplayScore = form.resolutionScore && form.panelScore && form.brightnessScore
    ? calculateDisplayScore(Number(form.resolutionScore), Number(form.panelScore), Number(form.brightnessScore))
    : null;
  const [imagePreviewUrl, setImagePreviewUrl] = useState('');

  useEffect(() => {
    if (!imageFile) {
      setImagePreviewUrl(!removeStoredImage ? resolveApiAssetUrl(storedImage) : '');
      return undefined;
    }
    const objectUrl = URL.createObjectURL(imageFile);
    setImagePreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [imageFile, removeStoredImage, storedImage]);

  function set(field, value) {
    setForm(prev => ({ ...prev, [field]: value }));
    setErrors(prev => { const e = { ...prev }; delete e[field]; return e; });
    setSaved(false);
    setSaveError('');
  }

  function handleImageSelection(event) {
    const file = event.target.files?.[0] || null;
    event.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setImageError('Pilih gambar berformat JPG, PNG, atau WebP.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setImageError('Ukuran gambar maksimal 5 MB.');
      return;
    }
    setImageFile(file);
    setRemoveStoredImage(false);
    setImageError('');
    setSaved(false);
  }

  function validate() {
    const e = {};
    if (!form.brand.trim())  e.brand  = 'Brand wajib diisi.';
    if (!form.model.trim())  e.model  = 'Nama model wajib diisi.';
    if (!form.price)         e.price  = 'Harga wajib diisi.';
    else if (Number(form.price) <= 0) e.price = 'Harga harus lebih dari 0.';

    if (!form.processorName.trim()) e.processorName = 'Nama prosesor wajib diisi.';
    if (!form.processorBenchmark)   e.processorBenchmark = 'Nilai benchmark PassMark wajib diisi.';
    else if (Number(form.processorBenchmark) <= 0) e.processorBenchmark = 'Benchmark harus lebih dari 0.';

    if (!form.ram)  e.ram  = 'RAM wajib diisi.';
    if (!form.ssd)  e.ssd  = 'SSD wajib diisi.';
    if (!form.batteryMah) e.batteryMah = 'Kapasitas baterai mAh wajib diisi.';
    if (!form.weight)     e.weight     = 'Berat laptop wajib diisi.';
    else if (Number(form.weight) <= 0) e.weight = 'Berat harus lebih dari 0.';

    if (!form.resolutionScore) e.resolutionScore = 'Skor resolusi wajib diisi.';
    if (!form.panelScore) e.panelScore = 'Skor panel wajib diisi.';
    if (!form.brightnessScore) e.brightnessScore = 'Skor kecerahan wajib diisi.';

    return e;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      setSaveError('Data belum bisa disimpan. Periksa kolom yang ditandai di formulir.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        priceVerifiedAt: form.priceVerifiedAt || null,
        benchmarkVerifiedAt: form.benchmarkVerifiedAt || null,
        verifiedAt: form.verifiedAt || null,
        price:              Number(form.price),
        processorBenchmark: Number(form.processorBenchmark),
        processorScore:     computedProcessorScore,
        ram:                Number(form.ram),
        ssd:                Number(form.ssd),
        batteryMah:         Number(form.batteryMah),
        batteryVoltage:     form.batteryVoltage ? Number(form.batteryVoltage) : null,
        batteryWh:          form.batteryWh ? Number(form.batteryWh) : null,
        weight:             Number(form.weight),
        screenBrightness:   form.screenBrightness ? Number(form.screenBrightness) : null,
        resolutionScore:    Number(form.resolutionScore),
        panelScore:         Number(form.panelScore),
        brightnessScore:    Number(form.brightnessScore),
        displayScore:       computedDisplayScore,
      };

      const result = persistedLaptopId
        ? await updateLaptop(persistedLaptopId, payload)
        : await addLaptop(payload);
      if (!result?.success) {
        setSaveError(result?.error || 'Data laptop gagal disimpan.');
        return;
      }
      const savedId = persistedLaptopId || result.laptop?.id;
      if (savedId) setPersistedLaptopId(savedId);
      if (imageFile) {
        if (!savedId) {
          setSaveError('Data laptop tersimpan, tetapi ID respons server tidak tersedia untuk mengunggah gambar.');
          return;
        }
        const imageResult = await uploadLaptopImage(savedId, imageFile);
        if (!imageResult?.success) {
          setSaveError(`Data tersimpan, tetapi gambar gagal diunggah: ${imageResult?.error || 'coba lagi.'}`);
          return;
        }
      } else if (savedId && removeStoredImage && storedImage) {
        const imageResult = await removeLaptopImage(savedId);
        if (!imageResult?.success) {
          setSaveError(`Data tersimpan, tetapi gambar gagal dihapus: ${imageResult?.error || 'coba lagi.'}`);
          return;
        }
      }
      setSaved(true);
      setTimeout(() => onBack(), 1200);
    } catch (error) {
      setSaveError(error?.message || 'Terjadi kesalahan saat menyimpan data laptop.');
    } finally {
      setSaving(false);
    }
  }

  // Preview validasi data
  const previewLaptop = {
    price: Number(form.price) || 0, processorScore: computedProcessorScore,
    ram: Number(form.ram) || 0, ssd: Number(form.ssd) || 0,
    batteryMah: Number(form.batteryMah) || 0, weight: Number(form.weight) || 0,
    displayScore: computedDisplayScore
  };
  const previewValidation = validateLaptopData(previewLaptop);

  return (
    <div className="page-container">
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '20px' }}>
        <button className="btn btn-ghost btn-sm" onClick={onBack}>
          <Icon name="arrowLeft" size={16} /><span>Kembali</span>
        </button>
        <h1 style={{ fontSize: '1.5rem', color: 'var(--color-white-50)' }}>
          {isEdit ? 'Edit Data Laptop' : 'Tambah Laptop Baru'}
        </h1>
      </div>

      {saved && (
        <div className="alert-box alert-success" style={{ marginBottom: '20px' }}>
          <Icon name="check" size={18} /><span>Data berhasil disimpan! Mengalihkan...</span>
        </div>
      )}
      {saveError && <div className="alert-box alert-danger" style={{ marginBottom: '20px' }} role="alert">{saveError}</div>}

      <form onSubmit={handleSubmit} noValidate>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(520px,1fr))', gap: '24px' }}>

          {/* Identitas */}
          <div className="panel">
            <div className="panel-header"><h2 className="panel-title">Identitas Laptop</h2></div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <Field label="Brand" id="brand" value={form.brand} onChange={v=>set('brand',v)} error={errors.brand} required placeholder="Contoh: Asus" />
              <Field label="Nama Model" id="model" value={form.model} onChange={v=>set('model',v)} error={errors.model} required placeholder="Contoh: VivoBook Go 14 E1404FA" />
              <Field label="SKU / Kode Varian" id="sku" value={form.sku} onChange={v=>set('sku',v)} placeholder="Contoh: E1404FA-NK521WS" />
              <div className="form-group">
                <label className="form-label" htmlFor="isDemo">Status Data</label>
                <select id="isDemo" className="form-select" value={form.isDemo ? 'true' : 'false'} onChange={e => set('isDemo', e.target.value === 'true')}>
                  <option value="false">Data Penelitian</option>
                  <option value="true">Data Demo (tidak ikut SAW)</option>
                </select>
              </div>
            </div>
            <div style={{ marginTop: '12px' }}>
              <Field label="Deskripsi Singkat" id="description" value={form.description} onChange={v=>set('description',v)} placeholder="Opsional — ringkasan spesifikasi dan keunggulan" />
            </div>
            <div style={{ marginTop: '16px' }}>
              <label className="form-label" htmlFor="laptopImage">Gambar Laptop</label>
              {imagePreviewUrl && (
                <img
                  src={imagePreviewUrl}
                  crossOrigin="anonymous"
                  alt={`Gambar ${form.brand} ${form.model}`.trim()}
                  style={{ display: 'block', width: '100%', maxWidth: '320px', height: '180px', objectFit: 'cover', borderRadius: '8px', marginBottom: '10px' }}
                />
              )}
              <input id="laptopImage" className="form-input" type="file" accept="image/jpeg,image/png,image/webp" onChange={handleImageSelection} />
              <div style={{ fontSize: '0.78rem', color: 'var(--color-slate-400)', marginTop: '4px' }}>JPG, PNG, atau WebP. Maksimal 5 MB.</div>
              {storedImage && !removeStoredImage && !imageFile && (
                <button type="button" className="btn btn-ghost btn-sm" style={{ marginTop: '8px' }} onClick={() => { setRemoveStoredImage(true); setImageError(''); }}>
                  Hapus gambar
                </button>
              )}
              {removeStoredImage && <div style={{ fontSize: '0.8rem', color: 'var(--color-warning)', marginTop: '6px' }}>Gambar akan dihapus saat data disimpan.</div>}
              {imageError && <div role="alert" style={{ fontSize: '0.8rem', color: 'var(--color-danger)', marginTop: '6px' }}>{imageError}</div>}
            </div>
          </div>

          {/* C1 Harga */}
          <div className="panel">
            <div className="panel-header">
              <h2 className="panel-title"><span className="badge badge-cost" style={{marginRight:'8px'}}>C1</span>Harga Laptop (Cost)</h2>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <Field label="Harga (IDR)" id="price" type="number" value={form.price} onChange={v=>set('price',v)}
                error={errors.price} required min="0" step="1000"
                hint="Rentang penelitian: Rp3.000.000–Rp6.000.000" placeholder="Contoh: 5299000" />
              <Field label="Tanggal Verifikasi Harga" id="priceVerifiedAt" type="date" value={form.priceVerifiedAt} onChange={v=>set('priceVerifiedAt',v)} />
            </div>
            <Field label="Tautan Sumber Harga" id="priceSourceUrl" value={form.priceSourceUrl} onChange={v=>set('priceSourceUrl',v)} placeholder="https://www.tokopedia.com/..." />
          </div>

          {/* C2 Prosesor */}
          <div className="panel">
            <div className="panel-header">
              <h2 className="panel-title"><span className="badge badge-benefit" style={{marginRight:'8px'}}>C2</span>Performa Prosesor (Benefit)</h2>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <Field label="Nama Prosesor" id="processorName" value={form.processorName} onChange={v=>set('processorName',v)}
                error={errors.processorName} required placeholder="Contoh: AMD Ryzen 5 7520U" />
              <Field label="Nilai Benchmark PassMark CPU Mark" id="processorBenchmark" type="number" value={form.processorBenchmark}
                onChange={v=>set('processorBenchmark',v)} error={errors.processorBenchmark} required min="0"
                hint="Lihat: cpubenchmark.net" placeholder="Contoh: 10226" />
            </div>
            {computedProcessorScore && (
              <div className="alert-box alert-info" style={{ marginTop: '12px' }}>
                <Icon name="calculator" size={16} />
                <span>Skor C2 otomatis: <strong>{computedProcessorScore}/5</strong> (dari benchmark {Number(form.processorBenchmark).toLocaleString('id-ID')})</span>
              </div>
            )}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginTop: '12px' }}>
              <Field label="Sumber Benchmark (URL)" id="benchmarkSource" value={form.benchmarkSource} onChange={v=>set('benchmarkSource',v)} placeholder="https://www.cpubenchmark.net/..." />
              <Field label="Tanggal Benchmark Diambil" id="benchmarkVerifiedAt" type="date" value={form.benchmarkVerifiedAt} onChange={v=>set('benchmarkVerifiedAt',v)} />
            </div>
          </div>

          {/* C3 & C4 */}
          <div className="panel">
            <div className="panel-header">
              <h2 className="panel-title">RAM & SSD</h2>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <Field label="RAM (GB) — C3" id="ram" type="number" value={form.ram} onChange={v=>set('ram',v)}
                error={errors.ram} required min="1" hint="Kapasitas terpasang (bukan upgrade)" placeholder="Contoh: 8" />
              <Field label="SSD (GB) — C4" id="ssd" type="number" value={form.ssd} onChange={v=>set('ssd',v)}
                error={errors.ssd} required min="1" hint="SSD bawaan pabrik saja (bukan HDD/eMMC)" placeholder="Contoh: 512" />
            </div>
          </div>

          {/* C5 Baterai */}
          <div className="panel">
            <div className="panel-header">
              <h2 className="panel-title"><span className="badge badge-benefit" style={{marginRight:'8px'}}>C5</span>Kapasitas Baterai (Benefit)</h2>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }}>
              <Field label="Kapasitas (mAh) *" id="batteryMah" type="number" value={form.batteryMah}
                onChange={v=>set('batteryMah',v)} error={errors.batteryMah} required min="1"
                hint="Nilai kriteria utama" placeholder="Contoh: 5000" />
              <Field label="Tegangan (V)" id="batteryVoltage" type="number" step="0.01" value={form.batteryVoltage}
                onChange={v=>set('batteryVoltage',v)} hint="Metadata pendukung" placeholder="Contoh: 7.74" />
              <Field label="Energi (Wh)" id="batteryWh" type="number" step="0.1" value={form.batteryWh}
                onChange={v=>set('batteryWh',v)} hint="Metadata pendukung" placeholder="Contoh: 39" />
            </div>
          </div>

          {/* C6 Berat */}
          <div className="panel">
            <div className="panel-header">
              <h2 className="panel-title"><span className="badge badge-cost" style={{marginRight:'8px'}}>C6</span>Berat Laptop (Cost)</h2>
            </div>
            <Field label="Berat Unit (kg) *" id="weight" type="number" step="0.01" value={form.weight}
              onChange={v=>set('weight',v)} error={errors.weight} required min="0.1"
              hint="Berat unit laptop saja — tidak termasuk adaptor atau kemasan" placeholder="Contoh: 1.38" />
          </div>

          {/* C7 Kualitas Layar */}
          <div className="panel">
            <div className="panel-header">
              <h2 className="panel-title"><span className="badge badge-benefit" style={{marginRight:'8px'}}>C7</span>Kualitas Layar (Benefit)</h2>
            </div>
            <p style={{ fontSize: '0.82rem', color: 'var(--color-slate-400)', marginBottom: '16px' }}>
              C7 = (Skor Resolusi + Skor Panel + Skor Kecerahan) / 3
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '16px', marginBottom: '12px' }}>
              <SelectField label="Skor Resolusi *" id="resolutionScore" value={String(form.resolutionScore)} onChange={value => set('resolutionScore', value)} options={SCORE_OPTIONS} error={errors.resolutionScore} required />
              <SelectField label="Skor Panel *" id="panelScore" value={String(form.panelScore)} onChange={value => set('panelScore', value)} options={SCORE_OPTIONS} error={errors.panelScore} required />
              <SelectField label="Skor Kecerahan *" id="brightnessScore" value={String(form.brightnessScore)} onChange={value => set('brightnessScore', value)} options={SCORE_OPTIONS} error={errors.brightnessScore} required />
            </div>
            {computedDisplayScore != null && (
              <div className="alert-box alert-info">
                <Icon name="calculator" size={16} />
                <span>C7 terhitung otomatis: <strong>{computedDisplayScore.toFixed(4)}</strong></span>
              </div>
            )}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginTop: '12px' }}>
              <Field label="Resolusi Layar" id="screenResolution" value={form.screenResolution} onChange={v=>set('screenResolution',v)} placeholder="Contoh: 1920×1080" />
              <Field label="Jenis Panel" id="panelType" value={form.panelType} onChange={v=>set('panelType',v)} placeholder="Contoh: IPS, OLED, TN" />
              <Field label="Kecerahan (nit)" id="screenBrightness" type="number" value={form.screenBrightness} onChange={v=>set('screenBrightness',v)} placeholder="Contoh: 250" />
              <Field label="Cakupan Warna" id="colorCoverage" value={form.colorCoverage} onChange={v=>set('colorCoverage',v)} placeholder="Contoh: 45% NTSC, 100% sRGB" />
            </div>
          </div>

          {/* Sumber & Validasi */}
          <div className="panel">
            <div className="panel-header"><h2 className="panel-title">Sumber Data & Status</h2></div>
            <Field label="Tautan Sumber Spesifikasi" id="sourceUrl" value={form.sourceUrl} onChange={v=>set('sourceUrl',v)} placeholder="https://www.asus.com/..." />

            {/* Preview status */}
            <div style={{ marginTop: '16px', padding: '14px', background: 'var(--color-muted-panel)', borderRadius: 'var(--radius-md)' }}>
              <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--color-slate-300)', marginBottom: '8px' }}>
                Pratinjau Status Kelayakan:
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '8px' }}>
                <span className={`badge ${previewValidation.isComplete ? 'badge-benefit' : 'badge-cost'}`}>
                  {previewValidation.isComplete ? '✓ Data Lengkap' : '✗ Data Belum Lengkap'}
                </span>
                <span className={`badge ${previewValidation.isEligible ? 'badge-benefit' : 'badge-cost'}`}>
                  {previewValidation.isEligible ? '✓ Layak Penelitian' : '✗ Tidak Layak Penelitian'}
                </span>
              </div>
              {previewValidation.issues.length > 0 && (
                <ul style={{ paddingLeft: '16px', fontSize: '0.78rem', color: 'var(--color-danger)', lineHeight: '1.6' }}>
                  {previewValidation.issues.map((iss, i) => <li key={i}>{iss}</li>)}
                </ul>
              )}
              {previewValidation.warnings.length > 0 && (
                <ul style={{ paddingLeft: '16px', fontSize: '0.78rem', color: 'var(--color-warning)', lineHeight: '1.6', marginTop: '4px' }}>
                  {previewValidation.warnings.map((w, i) => <li key={i}>{w}</li>)}
                </ul>
              )}
            </div>
          </div>

        </div>

        {/* Submit */}
        <div style={{ display: 'flex', gap: '12px', marginTop: '28px', justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-secondary" onClick={onBack}>Batal</button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            <Icon name="check" size={16} />
            <span>{saving ? 'Menyimpan...' : isEdit ? 'Simpan Perubahan' : 'Tambahkan Laptop'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
