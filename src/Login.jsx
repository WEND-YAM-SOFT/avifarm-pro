import { useState, useEffect } from 'react'
import { supabase } from './supabase'

const inputStyle = {
  width: '100%', padding: '12px 16px', borderRadius: 12,
  border: '1.5px solid rgba(110,231,160,0.2)',
  background: 'rgba(255,255,255,0.07)', color: '#fff',
  fontSize: 14, fontFamily: 'inherit', outline: 'none',
  boxSizing: 'border-box', transition: 'border 0.2s',
}

export default function Login() {
  // 'login' | 'forgot' | 'reset'
  const [mode, setMode]         = useState('login')
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading]   = useState(false)
  const [error, setError]       = useState('')
  const [success, setSuccess]   = useState('')
  const [showPwd, setShowPwd]   = useState(false)

  // Detect password reset link from Supabase email
  useEffect(() => {
    const hash = window.location.hash
    if (hash.includes('type=recovery')) {
      setMode('reset')
    }
  }, [])

  async function handleLogin(e) {
    e.preventDefault()
    setLoading(true); setError(''); setSuccess('')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) setError('Email ou mot de passe incorrect.')
    setLoading(false)
  }

  async function handleForgot(e) {
    e.preventDefault()
    if (!email) { setError('Entrez votre adresse email.'); return }
    setLoading(true); setError(''); setSuccess('')
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin,
    })
    if (error) setError('Erreur lors de l\'envoi. Vérifiez l\'email.')
    else setSuccess('✅ Email envoyé ! Vérifiez votre boîte mail et cliquez le lien.')
    setLoading(false)
  }

  async function handleReset(e) {
    e.preventDefault()
    setError(''); setSuccess('')
    if (newPassword.length < 8) { setError('Le mot de passe doit contenir au moins 8 caractères.'); return }
    if (newPassword !== confirmPassword) { setError('Les mots de passe ne correspondent pas.'); return }
    setLoading(true)
    const { error } = await supabase.auth.updateUser({ password: newPassword })
    if (error) setError('Erreur lors du changement. Réessayez.')
    else { setSuccess('✅ Mot de passe changé avec succès !'); setTimeout(() => { window.location.hash = ''; setMode('login') }, 2000) }
    setLoading(false)
  }

  const bgInput = { ...inputStyle }

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #0a1f13 0%, #14291e 50%, #1a3d28 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'DM Sans', sans-serif", padding: 16 }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;700&family=Playfair+Display:wght@700;800&display=swap');
        @keyframes fadeIn { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }
        input::placeholder { color: rgba(255,255,255,0.25); }
      `}</style>

      <div style={{ position: 'fixed', inset: 0, backgroundImage: 'radial-gradient(circle at 20% 50%, #2d5a3d22 0%, transparent 50%), radial-gradient(circle at 80% 20%, #3d7a5222 0%, transparent 40%)', pointerEvents: 'none' }} />

      <div style={{ width: '100%', maxWidth: 420, position: 'relative', animation: 'fadeIn 0.4s ease' }}>

        {/* LOGO */}
        <div style={{ textAlign: 'center', marginBottom: 36 }}>
          <div style={{ fontSize: 60, marginBottom: 10 }}>🐔</div>
          <h1 style={{ color: '#fff', fontFamily: "'Playfair Display', serif", fontSize: 30, fontWeight: 800, margin: 0, letterSpacing: -1 }}>AviFarm Pro</h1>
          <p style={{ color: '#6ee7a0', fontSize: 13, margin: '6px 0 0', fontWeight: 500 }}>Gestion d'élevage avicole</p>
        </div>

        {/* CARD */}
        <div style={{ background: 'rgba(255,255,255,0.05)', backdropFilter: 'blur(20px)', borderRadius: 24, padding: 32, border: '1px solid rgba(110,231,160,0.15)', boxShadow: '0 32px 64px rgba(0,0,0,0.4)' }}>

          {/* ── CONNEXION ── */}
          {mode === 'login' && (
            <>
              <h2 style={{ color: '#fff', fontSize: 18, fontWeight: 700, margin: '0 0 22px', textAlign: 'center' }}>🔐 Connexion à votre espace</h2>
              <form onSubmit={handleLogin}>
                <div style={{ marginBottom: 14 }}>
                  <label style={{ display: 'block', color: '#a7c4b0', fontSize: 11, fontWeight: 700, marginBottom: 5, letterSpacing: 0.5, textTransform: 'uppercase' }}>Adresse email</label>
                  <input type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="votre@email.com" style={bgInput}
                    onFocus={e => e.target.style.borderColor = '#6ee7a0'} onBlur={e => e.target.style.borderColor = 'rgba(110,231,160,0.2)'} />
                </div>
                <div style={{ marginBottom: 8 }}>
                  <label style={{ display: 'block', color: '#a7c4b0', fontSize: 11, fontWeight: 700, marginBottom: 5, letterSpacing: 0.5, textTransform: 'uppercase' }}>Mot de passe</label>
                  <div style={{ position: 'relative' }}>
                    <input type={showPwd ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} required placeholder="••••••••" style={{ ...bgInput, paddingRight: 48 }}
                      onFocus={e => e.target.style.borderColor = '#6ee7a0'} onBlur={e => e.target.style.borderColor = 'rgba(110,231,160,0.2)'} />
                    <button type="button" onClick={() => setShowPwd(v => !v)} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#6ee7a0', cursor: 'pointer', fontSize: 16, padding: 4 }}>
                      {showPwd ? '🙈' : '👁'}
                    </button>
                  </div>
                </div>

                {/* Mot de passe oublié */}
                <div style={{ textAlign: 'right', marginBottom: 20 }}>
                  <button type="button" onClick={() => { setMode('forgot'); setError(''); setSuccess('') }} style={{ background: 'none', border: 'none', color: '#6ee7a0', fontSize: 12, cursor: 'pointer', fontWeight: 600, padding: 0 }}>
                    Mot de passe oublié ?
                  </button>
                </div>

                {error && <div style={{ background: 'rgba(220,38,38,0.15)', border: '1px solid rgba(220,38,38,0.4)', borderRadius: 10, padding: '10px 14px', marginBottom: 14, color: '#fca5a5', fontSize: 13, textAlign: 'center' }}>⚠️ {error}</div>}

                <button type="submit" disabled={loading} style={{ width: '100%', padding: '13px', borderRadius: 12, border: 'none', background: loading ? '#2d5a3d' : 'linear-gradient(135deg, #16a34a, #15803d)', color: '#fff', fontWeight: 700, fontSize: 15, cursor: loading ? 'not-allowed' : 'pointer', fontFamily: 'inherit', boxShadow: '0 4px 16px rgba(22,163,74,0.3)' }}>
                  {loading ? '⏳ Connexion...' : '🔐 Se connecter'}
                </button>
              </form>
              <p style={{ color: '#475569', fontSize: 12, textAlign: 'center', marginTop: 18, marginBottom: 0 }}>Contactez votre administrateur pour créer un compte.</p>
            </>
          )}

          {/* ── MOT DE PASSE OUBLIÉ ── */}
          {mode === 'forgot' && (
            <>
              <h2 style={{ color: '#fff', fontSize: 18, fontWeight: 700, margin: '0 0 8px', textAlign: 'center' }}>🔑 Mot de passe oublié</h2>
              <p style={{ color: '#7fb899', fontSize: 13, textAlign: 'center', marginBottom: 22 }}>Entrez votre email et nous vous enverrons un lien de réinitialisation.</p>
              <form onSubmit={handleForgot}>
                <div style={{ marginBottom: 20 }}>
                  <label style={{ display: 'block', color: '#a7c4b0', fontSize: 11, fontWeight: 700, marginBottom: 5, letterSpacing: 0.5, textTransform: 'uppercase' }}>Adresse email</label>
                  <input type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="votre@email.com" style={bgInput}
                    onFocus={e => e.target.style.borderColor = '#6ee7a0'} onBlur={e => e.target.style.borderColor = 'rgba(110,231,160,0.2)'} />
                </div>

                {error && <div style={{ background: 'rgba(220,38,38,0.15)', border: '1px solid rgba(220,38,38,0.4)', borderRadius: 10, padding: '10px 14px', marginBottom: 14, color: '#fca5a5', fontSize: 13, textAlign: 'center' }}>⚠️ {error}</div>}
                {success && <div style={{ background: 'rgba(22,163,74,0.15)', border: '1px solid rgba(22,163,74,0.4)', borderRadius: 10, padding: '10px 14px', marginBottom: 14, color: '#6ee7a0', fontSize: 13, textAlign: 'center' }}>{success}</div>}

                <button type="submit" disabled={loading} style={{ width: '100%', padding: '13px', borderRadius: 12, border: 'none', background: loading ? '#2d5a3d' : 'linear-gradient(135deg, #16a34a, #15803d)', color: '#fff', fontWeight: 700, fontSize: 15, cursor: loading ? 'not-allowed' : 'pointer', fontFamily: 'inherit', boxShadow: '0 4px 16px rgba(22,163,74,0.3)', marginBottom: 12 }}>
                  {loading ? '⏳ Envoi...' : '📧 Envoyer le lien'}
                </button>
                <button type="button" onClick={() => { setMode('login'); setError(''); setSuccess('') }} style={{ width: '100%', padding: '11px', borderRadius: 12, border: '1px solid rgba(110,231,160,0.2)', background: 'transparent', color: '#a7c4b0', fontWeight: 600, fontSize: 14, cursor: 'pointer', fontFamily: 'inherit' }}>
                  ← Retour à la connexion
                </button>
              </form>
            </>
          )}

          {/* ── RESET MOT DE PASSE (depuis lien email) ── */}
          {mode === 'reset' && (
            <>
              <h2 style={{ color: '#fff', fontSize: 18, fontWeight: 700, margin: '0 0 8px', textAlign: 'center' }}>🔒 Nouveau mot de passe</h2>
              <p style={{ color: '#7fb899', fontSize: 13, textAlign: 'center', marginBottom: 22 }}>Choisissez un mot de passe sécurisé d'au moins 8 caractères.</p>
              <form onSubmit={handleReset}>
                <div style={{ marginBottom: 14 }}>
                  <label style={{ display: 'block', color: '#a7c4b0', fontSize: 11, fontWeight: 700, marginBottom: 5, letterSpacing: 0.5, textTransform: 'uppercase' }}>Nouveau mot de passe</label>
                  <div style={{ position: 'relative' }}>
                    <input type={showPwd ? 'text' : 'password'} value={newPassword} onChange={e => setNewPassword(e.target.value)} required placeholder="••••••••" style={{ ...bgInput, paddingRight: 48 }}
                      onFocus={e => e.target.style.borderColor = '#6ee7a0'} onBlur={e => e.target.style.borderColor = 'rgba(110,231,160,0.2)'} />
                    <button type="button" onClick={() => setShowPwd(v => !v)} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#6ee7a0', cursor: 'pointer', fontSize: 16, padding: 4 }}>
                      {showPwd ? '🙈' : '👁'}
                    </button>
                  </div>
                  {/* Force indicator */}
                  {newPassword && (
                    <div style={{ marginTop: 6 }}>
                      <div style={{ background: '#1e3a2a', borderRadius: 99, height: 4, overflow: 'hidden' }}>
                        <div style={{ height: '100%', borderRadius: 99, transition: 'width 0.3s, background 0.3s', width: newPassword.length < 6 ? '25%' : newPassword.length < 8 ? '50%' : newPassword.length < 12 ? '75%' : '100%', background: newPassword.length < 6 ? '#dc2626' : newPassword.length < 8 ? '#d97706' : newPassword.length < 12 ? '#16a34a' : '#6ee7a0' }} />
                      </div>
                      <span style={{ fontSize: 10, color: newPassword.length < 8 ? '#fca5a5' : '#6ee7a0', fontWeight: 600 }}>
                        {newPassword.length < 6 ? 'Trop court' : newPassword.length < 8 ? 'Faible' : newPassword.length < 12 ? 'Correct' : 'Fort ✓'}
                      </span>
                    </div>
                  )}
                </div>
                <div style={{ marginBottom: 20 }}>
                  <label style={{ display: 'block', color: '#a7c4b0', fontSize: 11, fontWeight: 700, marginBottom: 5, letterSpacing: 0.5, textTransform: 'uppercase' }}>Confirmer le mot de passe</label>
                  <input type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} required placeholder="••••••••" style={{ ...bgInput, borderColor: confirmPassword && confirmPassword !== newPassword ? 'rgba(220,38,38,0.6)' : 'rgba(110,231,160,0.2)' }}
                    onFocus={e => e.target.style.borderColor = '#6ee7a0'} onBlur={e => e.target.style.borderColor = confirmPassword && confirmPassword !== newPassword ? 'rgba(220,38,38,0.6)' : 'rgba(110,231,160,0.2)'} />
                  {confirmPassword && confirmPassword !== newPassword && <span style={{ fontSize: 11, color: '#fca5a5', fontWeight: 600 }}>Les mots de passe ne correspondent pas</span>}
                </div>

                {error && <div style={{ background: 'rgba(220,38,38,0.15)', border: '1px solid rgba(220,38,38,0.4)', borderRadius: 10, padding: '10px 14px', marginBottom: 14, color: '#fca5a5', fontSize: 13, textAlign: 'center' }}>⚠️ {error}</div>}
                {success && <div style={{ background: 'rgba(22,163,74,0.15)', border: '1px solid rgba(22,163,74,0.4)', borderRadius: 10, padding: '10px 14px', marginBottom: 14, color: '#6ee7a0', fontSize: 13, textAlign: 'center' }}>{success}</div>}

                <button type="submit" disabled={loading} style={{ width: '100%', padding: '13px', borderRadius: 12, border: 'none', background: loading ? '#2d5a3d' : 'linear-gradient(135deg, #16a34a, #15803d)', color: '#fff', fontWeight: 700, fontSize: 15, cursor: loading ? 'not-allowed' : 'pointer', fontFamily: 'inherit', boxShadow: '0 4px 16px rgba(22,163,74,0.3)' }}>
                  {loading ? '⏳ Enregistrement...' : '✅ Enregistrer le nouveau mot de passe'}
                </button>
              </form>
            </>
          )}
        </div>

        <p style={{ color: '#1e4530', fontSize: 11, textAlign: 'center', marginTop: 20 }}>AviFarm Pro © 2026 — Tous droits réservés</p>
      </div>
    </div>
  )
}
