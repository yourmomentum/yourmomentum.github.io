import { useState, type FormEvent } from 'react'
import { Navigate, useSearchParams } from 'react-router-dom'
import { supabase, appUrl } from '../lib/supabase'
import { useAuth } from '../lib/auth'

export default function Login() {
  const { user } = useAuth()
  const [params] = useSearchParams()
  const next = params.get('next') || '/'
  const [mode, setMode] = useState<'login' | 'signup' | 'magic' | 'forgot'>(params.get('mode') === 'signup' ? 'signup' : 'login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState(localStorage.getItem('ym.guestName') || '')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  if (user) return <Navigate to={next} replace />

  const redirect = appUrl(`login?next=${encodeURIComponent(next)}`)
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setMsg(null)
    try {
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
      } else if (mode === 'forgot') {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: appUrl('reset-password') })
        if (error) throw error
        setMsg({ ok: true, text: 'If that email has an account, a reset link is on its way. Open it on this device.' })
      } else if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { display_name: name.trim() }, emailRedirectTo: redirect } })
        if (error) throw error
        if (!data.session) setMsg({ ok: true, text: 'Check your inbox to confirm your email, then you\u2019re in.' })
      } else {
        const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: redirect, data: { display_name: name.trim() } } })
        if (error) throw error
        setMsg({ ok: true, text: 'Magic link sent. Open it on this device to log in.' })
      }
    } catch (err) {
      setMsg({ ok: false, text: (err as Error).message || 'Something went wrong.' })
    } finally { setBusy(false) }
  }

  return (
    <main className="page" style={{ maxWidth: 520 }}>
      <form className="card col" style={{ gap: 14, padding: 32 }} onSubmit={submit}>
        <span className="logo" style={{ alignSelf: 'center' }}>M</span>
        <h1 className="h" style={{ fontSize: 30, textAlign: 'center' }}>{mode === 'signup' ? 'Start your momentum' : mode === 'forgot' ? 'Reset your password' : 'Welcome back'}</h1>
        <div className="sub" style={{ textAlign: 'center' }}>Log in to save your goals, sessions, streaks and badges. You can always join rooms as a guest.</div>
        <div className="seg" role="tablist" style={{ alignSelf: 'center' }}>
          <button type="button" className={mode === 'login' ? 'on' : ''} onClick={() => setMode('login')}>Log in</button>
          <button type="button" className={mode === 'signup' ? 'on' : ''} onClick={() => setMode('signup')}>Sign up</button>
          <button type="button" className={mode === 'magic' ? 'on' : ''} onClick={() => setMode('magic')}>Email link</button>
        </div>
        {(mode === 'signup' || mode === 'magic') && (<><label htmlFor="nm" className="sub">Your first name</label><input id="nm" className="field" value={name} onChange={(e) => setName(e.target.value)} autoComplete="given-name" placeholder="What should the room call you?" required={mode === 'signup'} maxLength={40} /></>)}
        <label htmlFor="em" className="sub">Email</label>
        <input id="em" className="field" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
        {(mode === 'login' || mode === 'signup') && (<><label htmlFor="pw" className="sub">Password</label><input id="pw" className="field" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} minLength={6} required /></>)}
        {msg && <div role="status" style={{ background: msg.ok ? '#DDF3E6' : '#FDE4DC', color: msg.ok ? '#155A39' : '#8F2A12', borderRadius: 14, padding: '12px 14px', fontSize: 14, fontWeight: 600 }}>{msg.text}</div>}
        <button className="btno" disabled={busy}>{busy ? 'One moment…' : mode === 'login' ? 'Log in' : mode === 'signup' ? 'Create my account' : mode === 'forgot' ? 'Send me a reset link' : 'Send me a link'}</button>
        {mode === 'login' && <button type="button" className="btn-link" style={{ alignSelf: 'center' }} onClick={() => { setMode('forgot'); setMsg(null) }}>Forgot your password?</button>}
        {mode === 'forgot' && <button type="button" className="btn-link" style={{ alignSelf: 'center' }} onClick={() => { setMode('login'); setMsg(null) }}>Back to log in</button>}
      </form>
    </main>
  )
}
