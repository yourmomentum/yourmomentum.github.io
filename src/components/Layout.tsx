import { NavLink, Link, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { useData } from '../lib/data'
import { MONTHS, weekOfMonth } from '../lib/dates'
import { Bolt, Chart, Flame, Home, Medal, Target, Users } from './Icons'

const NAV = [['/', 'Focus', Home], ['/goals', 'Goals', Target], ['/rooms', 'Co-working', Users], ['/progress', 'Progress', Chart]] as const

export default function Layout() {
  const { user, displayName, isAnon } = useAuth()
  const data = useData()
  const onBadges = useLocation().pathname === '/badges'
  const now = new Date()
  const badgeCount = data.badges.filter((b) => b.on).length
  const active = (to: string) => ({ isActive }: { isActive: boolean }) => (isActive || (onBadges && to === '/progress') ? 'active' : '')
  return (
    <div className="app">
      <header className="topbar">
        <Link to="/" className="brand">
          <span className="logo">M</span>
          <div className="brand-name"><div>Your Momentum</div><div className="when">{MONTHS[now.getMonth()]} {now.getFullYear()}, week {weekOfMonth(now)}</div></div>
        </Link>
        <nav aria-label="Main" className="mainnav">
          {NAV.map(([to, label]) => <NavLink key={to} to={to} end={to === '/'} className={active(to)}>{label}</NavLink>)}
        </nav>
        <div className="row top-right">
          {user && (
            <div className="stats" aria-label="Your stats">
              <span title="Streak"><Flame />{data.streak}{data.streak === 1 ? ' day' : ' days'}</span>
              <span title="Points"><Bolt />{data.points.toLocaleString('en-GB')} pts</span>
              <Link to="/badges" className="hide-sm" title="Badges" aria-label={`${badgeCount} badges earned`}><Medal />{badgeCount}</Link>
            </div>
          )}
          {user
            ? (isAnon ? <Link className="pill" to="/account" aria-label="Save my account" title="Keep your progress on every device">Save<span className="hide-xs">&nbsp;my account</span></Link> : <Link className="pill" to="/account" title="Your account"><span className="cut">{displayName}</span></Link>)
            : <Link className="pill" to="/login">Log in</Link>}
        </div>
      </header>
      <Outlet />
      <nav aria-label="Main" className="bottomnav">
        {NAV.map(([to, label, Icon]) => <NavLink key={to} to={to} end={to === '/'} className={active(to)}><Icon size={22} />{label}</NavLink>)}
      </nav>
    </div>
  )
}
