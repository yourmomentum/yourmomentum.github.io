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
    <main className="page wide">
      <div className="page-head">
        <div>
          <Link to="/progress" className="btn-link">← Progress</Link>
          <h1 className="h">Your badges</h1>
          <div className="sub lead">{badges.every((b) => b.on) ? 'You have the full set. Levels are there when you want more.' : 'Once you earn one, it’s yours for good.'}</div>
        </div>
        <div className="row" style={{ alignItems: 'baseline', gap: 8 }}><span className="pct">{badges.filter((b) => b.on).length}</span><span className="strong">of {badges.length} earned</span></div>
      </div>
      {closest.length > 0 && (
        <section className="panel col" style={{ gap: 18 }}>
          <h2 className="h">Closest to earning</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: 24 }}>{closest.map((b) => <BadgeNext key={b.key} badge={b} size={56} />)}</div>
        </section>
      )}
      {FAMILIES.map((f) => (
        <section key={f.id} className="col" style={{ gap: 14 }}>
          <div><h2 className="h">{f.name}</h2><span className="sub">{f.desc}</span></div>
          <div className="badge-grid">
            {badges.filter((b) => b.family.id === f.id).map((b) => (
              <button key={b.key} type="button" className="badge-tile" onClick={() => setOpen(b)}>
                <BadgeMedal badge={b} />
                <b style={{ paddingTop: 6 }}>{b.name}</b>
                <span className="sub">{b.desc}</span>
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
        <div className="sub">{badge.family.name}</div>
        <h2 className="h title">{badge.name}</h2>
        {badge.levels.length === 1 ? (<>
          <div>{badge.desc}</div>
          <b>{badge.status}</b>
          {!badge.on && !!badge.pct && <BadgeBar badge={badge} />}
        </>) : (
          <ol className="badge-levels">
            {badge.levels.map((l, i) => (
              <li key={i} className={i > badge.level ? 'later' : ''}>
                <div className="row between" style={{ gap: 10 }}><b>Level {i + 1}</b><span>{l.status}</span></div>
                <div className="sub">{l.desc}</div>
                {i === badge.level && !!badge.pct && <BadgeBar badge={badge} />}
              </li>
            ))}
          </ol>
        )}
        <button className="btno" style={{ width: '100%', marginTop: 10 }} onClick={onClose} autoFocus>Close</button>
      </div>
    </div>
  )
}
