import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { useUi } from '../lib/ui'

export default function ResetPassword() {
  const { user, ready } = useAuth()
  const { say } = useUi()
  const nav = useNavigate()
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [waited, setWaited] = useState(false)
  // The reset link signs the person in briefly; give it a moment to finish.
  useEffect(() => { const t = setTimeout(() => setWaited(true), 2500); return () => clearTimeout(t) }, [])

  const submit = async (e: FormEvent) => {
    e.preventDefault(); setErr('')
    if (pw.length < 6) { setErr('Use at least 6 characters.'); return }
    if (pw !== pw2) { setErr('Those two passwords don\u2019t match.'); return }
    setBusy(true)
    const { error } = await supabase.auth.updateUser({ password: pw })
    setBusy(false)
    if (error) { setErr(error.message); return }
    say('Password updated. You\u2019re logged in.'); nav('/')
  }

  return (
    <main className="page" style={{ maxWidth: 520 }}>
      <div className="card col" style={{ gap: 14, padding: 'clamp(18px, 6vw, 28px)' }}>
        <span className="logo" style={{ alignSelf: 'center' }}>M</span>
        <h1 className="h" style={{ fontSize: 'var(--fs-page)', textAlign: 'center' }}>Choose a new password</h1>
        {!ready || (!user && !waited) ? <div className="sub" style={{ textAlign: 'center' }}>Checking your reset link…</div>
          : !user ? (<>
            <div className="sub" style={{ textAlign: 'center' }}>This reset link has expired or was opened on a different device. Request a fresh one and open it here.</div>
            <Link className="btno" to="/login">Back to log in</Link>
          </>) : (
            <form className="col" style={{ gap: 12 }} onSubmit={submit}>
              <label htmlFor="np" className="sub">New password</label>
              <input id="np" className="field" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} minLength={6} required autoFocus />
              <label htmlFor="np2" className="sub">Type it again</label>
              <input id="np2" className="field" type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} minLength={6} required />
              {err && <div role="alert" style={{ background: '#FDE4DC', color: '#8F2A12', borderRadius: 14, padding: '12px 14px', fontSize: 'var(--fs-sm)', fontWeight: 600 }}>{err}</div>}
              <button className="btno" disabled={busy}>{busy ? 'Saving…' : 'Save new password'}</button>
            </form>
          )}
      </div>
    </main>
  )
}
