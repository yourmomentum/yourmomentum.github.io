import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { supabase, appUrl } from '../lib/supabase'
import { useUi } from '../lib/ui'

export default function Account() {
  const { user, isAnon, displayName, hasName, setName, signOut } = useAuth()
  const { say } = useUi()
  const nav = useNavigate()
  const [name, setNameDraft] = useState(hasName ? displayName : '')
  if (!user) return null
  const save = async () => { if (!name.trim()) return; await setName(name); say('Saved.') }
  return (
    <main className="page">
      <div className="card col sheet-page">
        <h1 className="h">Your account</h1>
        {isAnon
          ? <div className="sub">You're using Your Momentum without signing up. Everything saves on this device and in this browser.</div>
          : <div className="sub">{user.email}</div>}
        <label htmlFor="dn" className="sub">Your name (what rooms see)</label>
        <input id="dn" className="field" value={name} onChange={(e) => setNameDraft(e.target.value)} maxLength={40} placeholder="Your first name" />
        <button className="btno" onClick={save}>Save name</button>
        {isAnon ? (
          <div className="panel col" style={{ gap: 10 }}>
            <b>Keep your progress on every device</b>
            <span className="sub">Add an email and password and your goals, streaks and badges come with you to your phone, laptop and anywhere else. Nothing you've done so far is lost.</span>
            <Link className="btno" to="/login?mode=signup&next=/">Save my account</Link>
            <Link to="/login?next=/" className="btn-link" style={{ alignSelf: 'center' }}>I already have an account</Link>
          </div>
        ) : (<>
          <button className="btnl" onClick={async () => { await supabase.auth.resetPasswordForEmail(user.email!, { redirectTo: appUrl('reset-password') }); say('Reset link sent to your email.') }}>Change my password</button>
          <button className="btnl" onClick={async () => { await signOut(); nav('/') }}>Log out</button>
        </>)}
      </div>
    </main>
  )
}
