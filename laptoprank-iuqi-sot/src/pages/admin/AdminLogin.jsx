import React, { useState } from 'react';
import { useAuth } from '../../lib/authContext.jsx';
import { Icon } from '../../components/common/Icons.jsx';

export function AdminLogin({ onLoginSuccess, onBackToUser }) {
  const { login } = useAuth();
  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!email.trim())    return setError('Email tidak boleh kosong.');
    if (!password.trim()) return setError('Password tidak boleh kosong.');

    setLoading(true);
    const result = await login(email.trim(), password);
    setLoading(false);

    if (result.success) {
      onLoginSuccess?.();
    } else {
      setError(result.error || 'Email atau password salah. Silakan coba lagi.');
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--gradient-login)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '24px',
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* Dekoratif: orbs di background */}
      <div style={{
        position: 'absolute', top: '-120px', right: '-80px',
        width: '500px', height: '500px',
        background: 'radial-gradient(circle, rgba(59,130,246,0.12) 0%, transparent 70%)',
        borderRadius: '50%', pointerEvents: 'none',
      }} />
      <div style={{
        position: 'absolute', bottom: '-100px', left: '-60px',
        width: '400px', height: '400px',
        background: 'radial-gradient(circle, rgba(34,211,238,0.08) 0%, transparent 70%)',
        borderRadius: '50%', pointerEvents: 'none',
      }} />

      {/* Wrapper cahaya berjalan mengelilingi kartu */}
      <div style={{
        position: 'relative',
        width: '100%',
        maxWidth: '420px',
        borderRadius: '25px',
        padding: '1.5px',           /* ketebalan "cahaya" */
        background: 'transparent',
        animation: 'fadeInScale 0.4s cubic-bezier(0.34,1.56,0.64,1) both',
      }}>
        {/* Layer conic-gradient yang berputar */}
        <div style={{
          position: 'absolute',
          inset: '-2px',
          borderRadius: '26px',
          background: 'conic-gradient(from var(--angle, 0deg), transparent 0deg, transparent 60deg, #22D3EE 90deg, #3B82F6 120deg, #818CF8 150deg, transparent 200deg, transparent 360deg)',
          animation: 'borderSpin 3s linear infinite',
          zIndex: 0,
        }} />

        {/* Blur layer untuk efek glow halus */}
        <div style={{
          position: 'absolute',
          inset: '-4px',
          borderRadius: '28px',
          background: 'conic-gradient(from var(--angle, 0deg), transparent 0deg, transparent 55deg, rgba(34,211,238,0.3) 90deg, rgba(59,130,246,0.4) 120deg, rgba(129,140,248,0.2) 155deg, transparent 210deg, transparent 360deg)',
          filter: 'blur(8px)',
          animation: 'borderSpin 3s linear infinite',
          zIndex: 0,
        }} />

        {/* Kartu login — di atas layer animasi */}
        <div style={{
          position: 'relative',
          zIndex: 1,
          background: 'rgba(13,22,38,0.95)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          borderRadius: '24px',
          padding: '44px 40px',
          boxShadow: '0 24px 64px -12px rgba(0,0,0,0.6)',
        }}>
        {/* Garis atas berwarna */}
        <div style={{
          position: 'absolute', top: 0, left: '20%', right: '20%',
          height: '2px',
          background: 'linear-gradient(90deg, transparent, #3B82F6, #22D3EE, transparent)',
          borderRadius: '0 0 2px 2px',
        }} />

        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          {/* Logo dengan glow */}
          <div style={{
            width: '64px', height: '64px',
            margin: '0 auto 18px',
            background: 'linear-gradient(135deg, rgba(59,130,246,0.2), rgba(34,211,238,0.1))',
            borderRadius: '18px',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            border: '1px solid rgba(59,130,246,0.3)',
            boxShadow: '0 0 24px -4px rgba(59,130,246,0.3)',
          }}>
            <img src="/logo.svg" alt="LaptopRank IUQI"
              style={{ width: '40px', height: '40px' }} />
          </div>

          <h1 style={{
            fontSize: '1.5rem', fontWeight: 800,
            color: 'var(--color-white-50)',
            letterSpacing: '-0.02em',
            marginBottom: '6px',
          }}>
            Panel Pengelola
          </h1>
          <p style={{ fontSize: '0.84rem', color: 'var(--color-slate-400)' }}>
            LaptopRank IUQI · Sistem Pendukung Keputusan
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} noValidate>
          {/* Email */}
          <div style={{ marginBottom: '16px' }}>
            <label style={{
              display: 'block', marginBottom: '6px',
              fontSize: '0.82rem', fontWeight: 600,
              color: 'var(--color-slate-300)',
            }} htmlFor="admin-email">
              Email
            </label>
            <input
              id="admin-email"
              type="email"
              className="form-input"
              placeholder="admin@domain.com"
              value={email}
              onChange={e => { setEmail(e.target.value); setError(''); }}
              autoComplete="email"
              disabled={loading}
              required
              style={{
                background: 'rgba(11,18,32,0.7)',
                borderColor: error ? 'var(--color-danger)' : 'rgba(38,52,73,0.8)',
              }}
            />
          </div>

          {/* Password */}
          <div style={{ marginBottom: '28px' }}>
            <label style={{
              display: 'block', marginBottom: '6px',
              fontSize: '0.82rem', fontWeight: 600,
              color: 'var(--color-slate-300)',
            }} htmlFor="admin-password">
              Password
            </label>
            <div style={{ position: 'relative' }}>
              <input
                id="admin-password"
                type={showPass ? 'text' : 'password'}
                className="form-input"
                placeholder="Masukkan password"
                value={password}
                onChange={e => { setPassword(e.target.value); setError(''); }}
                autoComplete="current-password"
                disabled={loading}
                required
                style={{
                  paddingRight: '44px',
                  background: 'rgba(11,18,32,0.7)',
                  borderColor: error ? 'var(--color-danger)' : 'rgba(38,52,73,0.8)',
                }}
              />
              <button
                type="button"
                onClick={() => setShowPass(v => !v)}
                style={{
                  position: 'absolute', right: '12px', top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'transparent', border: 'none',
                  color: 'var(--color-slate-400)', cursor: 'pointer',
                  padding: '4px', borderRadius: 'var(--radius-sm)',
                  transition: 'color var(--transition-fast)',
                }}
                aria-label={showPass ? 'Sembunyikan password' : 'Tampilkan password'}
              >
                <Icon name={showPass ? 'close' : 'info'} size={16} />
              </button>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div style={{
              display: 'flex', alignItems: 'flex-start', gap: '8px',
              padding: '10px 14px',
              background: 'var(--color-danger-bg)',
              border: '1px solid var(--color-danger-border)',
              borderRadius: 'var(--radius-lg)',
              fontSize: '0.84rem', color: 'var(--color-danger)',
              marginBottom: '20px',
              animation: 'fadeIn 0.2s ease both',
            }} role="alert">
              <Icon name="alert" size={15} style={{ flexShrink: 0, marginTop: '1px' }} />
              <span>{error}</span>
            </div>
          )}

          {/* Tombol submit */}
          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%',
              padding: '12px',
              fontSize: '0.95rem',
              fontWeight: 700,
              borderRadius: 'var(--radius-lg)',
              border: 'none',
              cursor: loading ? 'not-allowed' : 'pointer',
              background: loading
                ? 'rgba(59,130,246,0.4)'
                : 'linear-gradient(135deg, #3B82F6 0%, #2563EB 100%)',
              color: '#fff',
              boxShadow: loading ? 'none' : '0 4px 16px -4px rgba(59,130,246,0.5)',
              transition: 'all var(--transition-fast)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
            }}
          >
            {loading ? (
              <>
                <span style={{
                  width: '16px', height: '16px',
                  border: '2px solid rgba(255,255,255,0.3)',
                  borderTopColor: '#fff',
                  borderRadius: '50%',
                  animation: 'spin 0.7s linear infinite',
                  display: 'inline-block',
                }} />
                <span>Memproses...</span>
              </>
            ) : (
              <>
                <Icon name="check" size={16} />
                <span>Masuk</span>
              </>
            )}
          </button>
        </form>

        {/* Kembali ke portal */}
        {onBackToUser && (
          <button
            type="button"
            onClick={onBackToUser}
            style={{
              width: '100%', marginTop: '14px',
              padding: '9px',
              background: 'transparent',
              border: '1px solid rgba(38,52,73,0.6)',
              borderRadius: 'var(--radius-lg)',
              color: 'var(--color-slate-400)',
              fontSize: '0.84rem', fontWeight: 500,
              cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
              transition: 'all var(--transition-fast)',
            }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--color-border)'; e.currentTarget.style.color = 'var(--color-slate-300)'; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = 'rgba(38,52,73,0.6)'; e.currentTarget.style.color = 'var(--color-slate-400)'; }}
          >
            <Icon name="arrowLeft" size={14} />
            <span>Kembali ke Portal Mahasiswa</span>
          </button>
        )}

        </div>{/* tutup kartu */}
      </div>{/* tutup wrapper cahaya */}

      {/* Keyframes animasi */}
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes borderSpin {
          from { --angle: 0deg; transform: rotate(0deg); }
          to   { --angle: 360deg; transform: rotate(360deg); }
        }
        @property --angle {
          syntax: '<angle>';
          initial-value: 0deg;
          inherits: false;
        }
      `}</style>
    </div>
  );
}
