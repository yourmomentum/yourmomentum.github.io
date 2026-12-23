import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import RequireLogin from '../components/RequireLogin'
import BadgeMedal, { BadgeBar, BadgeNext } from '../components/BadgeMedal'
import { closestBadges, FAMILIES, type Badge } from '../lib/badges'
import { useData } from '../lib/data'

export default function Badges() { return <RequireLogin what="badges"><BadgesInner /></RequireLogin> }

function BadgesInner() {
  const { badges } = useData()
  const [open, setOpen] = useState<Badge | null>(null)
  useEffect(() => { window.scrollTo(0, 0) }, [])
  const closest = closestBadges(badges)
  return (
    <main className="page" style={{ gap: 26 }}>
      <div className="page-head">
        <div>
          <Link to="/progress" className="btn-link" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}>← Progress</Link>
          <h1 className="h">Your badges</h1>
          <div className="sub" style={{ fontSize: 'var(--fs-md)' }}>{badges.every((b) => b.on) ? 'You have the full set. Levels are there when you want more.' : 'Once you earn one, it’s yours for good.'}</div>
        </div>
        <div className="row" style={{ alignItems: 'baseline', gap: 8 }}><span style={{ fontSize: 'var(--fs-page)', fontWeight: 800, lineHeight: 1, color: '#C9531C' }}>{badges.filter((b) => b.on).length}</span><span style={{ fontSize: 'var(--fs-md)', fontWeight: 700, color: '#6E6054' }}>of {badges.length} earned</span></div>
      </div>
      {closest.length > 0 && (
        <section className="card col" style={{ gap: 18 }}>
          <h2 className="h" style={{ fontSize: 'var(--fs-lg)' }}>Closest to earning</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: 24 }}>{closest.map((b) => <BadgeNext key={b.key} badge={b} size={56} />)}</div>
        </section>
      )}
      {FAMILIES.map((f) => (
        <section key={f.id} className="col" style={{ gap: 14 }}>
          <div className="row wrap" style={{ alignItems: 'baseline', gap: '4px 12px' }}><h2 className="h" style={{ fontSize: 'var(--fs-lg)', color: f.dark }}>{f.name}</h2><span className="sub">{f.desc}</span></div>
          <div className="badge-grid">
            {badges.filter((b) => b.family.id === f.id).map((b) => (
              <button key={b.key} type="button" className={`badge-tile ${b.on ? 'on' : ''}`} onClick={() => setOpen(b)}>
                <BadgeMedal badge={b} />
                <span style={{ fontSize: 'var(--fs-md)', fontWeight: 800, marginTop: 8 }}>{b.name}</span>
                <span className="sub" style={{ fontSize: 'var(--fs-sm)' }}>{b.desc}</span>
                <span className="foot">{b.status}{!b.on && !!b.pct && <BadgeBar badge={b} />}</span>
              </button>
            ))}
          </div>
        </section>
      ))}
      {open && <Details badge={open} onClose={() => setOpen(null)} />}
    </main>
  )
}

function Details({ badge, onClose }: { badge: Badge; onClose: () => void }) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [onClose])
  return (
    <div className="overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={badge.name} className="card modal" style={{ maxWidth: 380, alignItems: 'center', textAlign: 'center', gap: 10, padding: '32px 26px 26px' }}>
        <BadgeMedal badge={badge} size={124} />
        <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: '#6E6054' }}>{badge.family.name}</div>
        <h2 className="h" style={{ fontSize: 'var(--fs-xl)' }}>{badge.name}</h2>
        {badge.levels.length === 1 ? (<>
          <div className="sub" style={{ fontSize: 'var(--fs-md)' }}>{badge.desc}</div>
          <div style={{ fontSize: 'var(--fs-md)', fontWeight: 800, color: '#B9481A' }}>{badge.status}</div>
          {!badge.on && !!badge.pct && <BadgeBar badge={badge} />}
        </>) : (
          <ol className="badge-levels">
            {badge.levels.map((l, i) => (
              <li key={i} className={i < badge.level ? 'done' : i === badge.level ? 'next' : ''}>
                <div className="row between" style={{ gap: 10 }}><b>Level {i + 1}</b><span>{l.status}</span></div>
                <div className="sub" style={{ fontSize: 'var(--fs-sm)' }}>{l.desc}</div>
                {i === badge.level && !!badge.pct && <BadgeBar badge={badge} />}
              </li>
            ))}
          </ol>
        )}
        <button className="btno round" style={{ width: '100%', marginTop: 10 }} onClick={onClose} autoFocus>Close</button>
      </div>
    </div>
  )
}
