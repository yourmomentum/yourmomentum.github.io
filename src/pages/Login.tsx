import { useState, type FormEvent } from 'react'
import { Navigate, useSearchParams } from 'react-router-dom'
import { supabase, appUrl } from '../lib/supabase'
import { useAuth } from '../lib/auth'

// Turn on once the Google provider is configured in Supabase.
const GOOGLE_ENABLED = false

export default function Login() {
  const { user, isAnon } = useAuth()
  const [params] = useSearchParams()
  const next = params.get('next') || '/'
  const [mode, setMode] = useState<'login' | 'signup' | 'magic' | 'forgot'>(params.get('mode') === 'signup' ? 'signup' : 'login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState(localStorage.getItem('ym.guestName') || '')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  if (user && !isAnon) return <Navigate to={next} replace />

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
      } else if (mode === 'signup' && isAnon) {
        // Keep everything they've done so far: turn the anonymous account into a real one.
        if (name.trim()) await supabase.from('profiles').update({ display_name: name.trim() }).eq('id', user!.id)
        const { error } = await supabase.auth.updateUser({ email, password, data: { display_name: name.trim() } }, { emailRedirectTo: redirect })
        if (error) throw error
        setMsg({ ok: true, text: 'Nearly there. Open the confirmation email we just sent, and your progress is saved to this account.' })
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
      <form className="card col" style={{ gap: 14, padding: 'clamp(18px, 6vw, 28px)' }} onSubmit={submit}>
        <span className="logo" style={{ alignSelf: 'center' }}>M</span>
        <h1 className="h" style={{ fontSize: 'var(--fs-page)', textAlign: 'center' }}>{mode === 'signup' ? (isAnon ? 'Save your progress' : 'Start your momentum') : mode === 'forgot' ? 'Reset your password' : 'Welcome back'}</h1>
        <div className="sub" style={{ textAlign: 'center' }}>{isAnon && mode === 'signup' ? 'Your goals, streaks and badges already save on this device. Add an email to keep them on every device.' : isAnon ? 'Logging in to an existing account switches to that account’s progress.' : 'Log in to save your goals, sessions, streaks and badges. You can always join rooms as a guest.'}</div>
        {GOOGLE_ENABLED && <><button type="button" className="btnl plain" style={{ gap: 10, background: '#fff', border: '1.5px solid #EAD9C8' }} disabled={busy} onClick={async () => {
          setBusy(true); setMsg(null)
          const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: redirect } })
          if (error) { setMsg({ ok: false, text: error.message }); setBusy(false) }
        }}>
          <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
          Continue with Google
        </button>
        <div className="row" style={{ gap: 10, color: '#8A7B6E', fontSize: 'var(--fs-xs)', fontWeight: 700 }}><span className="grow" style={{ height: 1, background: '#F1E4D6' }} />or use email<span className="grow" style={{ height: 1, background: '#F1E4D6' }} /></div></>}
        <div className="seg" role="tablist" style={{ alignSelf: 'center' }}>
          <button type="button" className={mode === 'login' ? 'on' : ''} onClick={() => setMode('login')}>Log in</button>
          <button type="button" className={mode === 'signup' ? 'on' : ''} onClick={() => setMode('signup')}>Sign up</button>
          <button type="button" className={mode === 'magic' ? 'on' : ''} onClick={() => setMode('magic')}>Email link</button>
        </div>
        {(mode === 'signup' || mode === 'magic') && (<><label htmlFor="nm" className="sub">Your first name</label><input id="nm" className="field" value={name} onChange={(e) => setName(e.target.value)} autoComplete="given-name" placeholder="What should the room call you?" required={mode === 'signup'} maxLength={40} /></>)}
        <label htmlFor="em" className="sub">Email</label>
        <input id="em" className="field" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
        {(mode === 'login' || mode === 'signup') && (<><label htmlFor="pw" className="sub">Password</label><input id="pw" className="field" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} minLength={6} required /></>)}
        {msg && <div role="status" style={{ background: msg.ok ? '#DDF3E6' : '#FDE4DC', color: msg.ok ? '#155A39' : '#8F2A12', borderRadius: 14, padding: '12px 14px', fontSize: 'var(--fs-sm)', fontWeight: 600 }}>{msg.text}</div>}
        <button className="btno" disabled={busy}>{busy ? 'One moment…' : mode === 'login' ? 'Log in' : mode === 'signup' ? (isAnon ? 'Save my account' : 'Create my account') : mode === 'forgot' ? 'Send me a reset link' : 'Send me a link'}</button>
        {mode === 'login' && <button type="button" className="btn-link" style={{ alignSelf: 'center' }} onClick={() => { setMode('forgot'); setMsg(null) }}>Forgot your password?</button>}
        {mode === 'forgot' && <button type="button" className="btn-link" style={{ alignSelf: 'center' }} onClick={() => { setMode('login'); setMsg(null) }}>Back to log in</button>}
      </form>
    </main>
  )
}
