import { useState } from 'react'
import { supabase } from './supabase'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleLogin(e) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) setError('Email ou mot de passe incorrect.')
    setLoading(false)
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0a1f13 0%, #14291e 50%, #1a3d28 100%)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontFamily: "'DM Sans', sans-serif", padding: 16,
    }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;700&family=Playfair+Display:wght@700;800&display=swap');`}</style>

      {/* Background texture */}
      <div style={{ position: 'fixed', inset: 0, backgroundImage: 'radial-gradient(circle at 20% 50%, #2d5a3d22 0%, transparent 50%), radial-gradient(circle at 80% 20%, #3d7a5222 0%, transparent 40%)', pointerEvents: 'none' }} />

      <div style={{ width: '100%', maxWidth: 420, position: 'relative' }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 40 }}>
          <div style={{ fontSize: 64, marginBottom: 12 }}>🐔</div>
          <h1 style={{ color: '#fff', fontFamily: "'Playfair Display', serif", fontSize: 32, fontWeight: 800, margin: 0, letterSpacing: -1 }}>AviFarm Pro</h1>
          <p style={{ color: '#6ee7a0', fontSize: 14, margin: '8px 0 0', fontWeight: 500 }}>Gestion d'élevage avicole</p>
        </div>

        {/* Card */}
        <div style={{ background: 'rgba(255,255,255,0.05)', backdropFilter: 'blur(20px)', borderRadius: 24, padding: 36, border: '1px solid rgba(110,231,160,0.15)', boxShadow: '0 32px 64px rgba(0,0,0,0.4)' }}>
          <h2 style={{ color: '#fff', fontSize: 20, fontWeight: 700, margin: '0 0 24px', textAlign: 'center' }}>Connexion à votre espace</h2>

          <form onSubmit={handleLogin}>
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', color: '#a7c4b0', fontSize: 12, fontWeight: 700, marginBottom: 6, letterSpacing: 0.5, textTransform: 'uppercase' }}>Adresse email</label>
              <input
                type="email" value={email} onChange={e => setEmail(e.target.value)} required
                placeholder="votre@email.com"
                style={{ width: '100%', padding: '12px 16px', borderRadius: 12, border: '1.5px solid rgba(110,231,160,0.2)', background: 'rgba(255,255,255,0.07)', color: '#fff', fontSize: 14, fontFamily: 'inherit', outline: 'none', boxSizing: 'border-box', transition: 'border 0.2s' }}
                onFocus={e => e.target.style.borderColor = '#6ee7a0'}
                onBlur={e => e.target.style.borderColor = 'rgba(110,231,160,0.2)'}
              />
            </div>

            <div style={{ marginBottom: 24 }}>
              <label style={{ display: 'block', color: '#a7c4b0', fontSize: 12, fontWeight: 700, marginBottom: 6, letterSpacing: 0.5, textTransform: 'uppercase' }}>Mot de passe</label>
              <input
                type="password" value={password} onChange={e => setPassword(e.target.value)} required
                placeholder="••••••••"
                style={{ width: '100%', padding: '12px 16px', borderRadius: 12, border: '1.5px solid rgba(110,231,160,0.2)', background: 'rgba(255,255,255,0.07)', color: '#fff', fontSize: 14, fontFamily: 'inherit', outline: 'none', boxSizing: 'border-box', transition: 'border 0.2s' }}
                onFocus={e => e.target.style.borderColor = '#6ee7a0'}
                onBlur={e => e.target.style.borderColor = 'rgba(110,231,160,0.2)'}
              />
            </div>

            {error && (
              <div style={{ background: 'rgba(220,38,38,0.15)', border: '1px solid rgba(220,38,38,0.4)', borderRadius: 10, padding: '10px 14px', marginBottom: 16, color: '#fca5a5', fontSize: 13, textAlign: 'center' }}>
                ⚠️ {error}
              </div>
            )}

            <button type="submit" disabled={loading} style={{ width: '100%', padding: '14px', borderRadius: 12, border: 'none', background: loading ? '#2d5a3d' : 'linear-gradient(135deg, #16a34a, #15803d)', color: '#fff', fontWeight: 700, fontSize: 15, cursor: loading ? 'not-allowed' : 'pointer', fontFamily: 'inherit', transition: 'all 0.2s', boxShadow: '0 4px 16px rgba(22,163,74,0.3)' }}>
              {loading ? '⏳ Connexion...' : '🔐 Se connecter'}
            </button>
          </form>

          <p style={{ color: '#64748b', fontSize: 12, textAlign: 'center', marginTop: 20, marginBottom: 0 }}>
            Contactez votre administrateur pour créer un compte.
          </p>
        </div>

        <p style={{ color: '#2d5a3d', fontSize: 11, textAlign: 'center', marginTop: 24 }}>
          AviFarm Pro © 2026 — Tous droits réservés
        </p>
      </div>
    </div>
  )
}
