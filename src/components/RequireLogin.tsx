import type { ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../lib/auth'

export default function RequireLogin({ children, what }: { children: ReactNode; what: string }) {
  const { user, ready } = useAuth()
  const loc = useLocation()
  if (!ready) return null
  if (user) return <>{children}</>
  return (
    <main className="page" style={{ maxWidth: 560 }}>
      <div className="card col" style={{ gap: 14, padding: 34, textAlign: 'center', alignItems: 'center' }}>
        <span className="logo">M</span>
        <h1 className="h" style={{ fontSize: 'var(--fs-xl)' }}>Log in to see your {what}</h1>
        <div className="sub">Your goals, streaks and badges are saved to your account so they're there on your phone and your laptop.</div>
        <Link className="btno" style={{ width: '100%' }} to={`/login?mode=signup&next=${encodeURIComponent(loc.pathname)}`}>Create a free account</Link>
        <Link className="btnl" style={{ width: '100%' }} to={`/login?next=${encodeURIComponent(loc.pathname)}`}>I already have one</Link>
        <Link to="/rooms" style={{ fontSize: 'var(--fs-sm)', fontWeight: 700 }}>Or join a co-working room as a guest</Link>
      </div>
    </main>
  )
}
