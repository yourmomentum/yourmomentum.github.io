import { Link } from 'react-router-dom'
import { closestBadges, latestBadges, type Badge } from '../lib/badges'
import BadgeMedal, { BadgeNext } from './BadgeMedal'

/** The Progress page's badges: just the latest and the closest, so the full set never gets in the way. */
export default function BadgeCard({ badges }: { badges: Badge[] }) {
  const latest = latestBadges(badges), closest = closestBadges(badges)
  const small = { margin: 0, fontSize: 'var(--fs-md)', fontWeight: 700, color: '#6E6054' }
  return (
    <section className="card col" style={{ gap: 20 }}>
      <div className="row between"><h2 className="h" style={{ fontSize: 'var(--fs-lg)' }}>Badges</h2><span style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: '#6E6054' }}>{badges.filter((b) => b.on).length} of {badges.length} earned</span></div>
      {latest.length > 0 && (
        <div className="col" style={{ gap: 10 }}>
          <h3 style={small}>Latest</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 10 }}>
            {latest.map((b) => <div key={b.key} className="col" style={{ alignItems: 'center', textAlign: 'center', gap: 8 }}><BadgeMedal badge={b} size={68} /><span style={{ fontSize: 'var(--fs-sm)', fontWeight: 800, lineHeight: 1.3 }}>{b.name}</span></div>)}
          </div>
        </div>
      )}
      {closest.length > 0 && <div className="col" style={{ gap: 16 }}><h3 style={small}>Closest to earning</h3>{closest.map((b) => <BadgeNext key={b.key} badge={b} />)}</div>}
      <Link to="/badges" className="btnl round">See all badges</Link>
    </section>
  )
}
