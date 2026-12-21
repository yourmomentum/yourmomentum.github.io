import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { supabase, appUrl } from '../lib/supabase'
import { useUi } from '../lib/ui'

export default function Account() {
  const { user, profile, refreshProfile, signOut } = useAuth()
  const { say } = useUi()
  const nav = useNavigate()
  const [name, setName] = useState(profile?.display_name || '')
  if (!user) return <Navigate to="/login?next=/account" replace />
  const save = async () => {
    const n = name.trim(); if (!n) return
    await supabase.from('profiles').update({ display_name: n }).eq('id', user.id)
    await refreshProfile(); say('Saved.')
  }
  return (
    <main className="page" style={{ maxWidth: 560 }}>
      <div className="card col" style={{ gap: 14, padding: 30 }}>
        <h1 className="h" style={{ fontSize: 30 }}>Your account</h1>
        <div className="sub">{user.email}</div>
        <label htmlFor="dn" className="sub">Display name (what rooms see)</label>
        <input id="dn" className="field" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} />
        <button className="btno" onClick={save}>Save</button>
        <button className="btnl" onClick={async () => { await supabase.auth.resetPasswordForEmail(user.email!, { redirectTo: appUrl('reset-password') }); say('Reset link sent to your email.') }}>Change my password</button>
        <button className="btnl plain" onClick={async () => { await signOut(); nav('/') }}>Log out</button>
      </div>
    </main>
  )
}
