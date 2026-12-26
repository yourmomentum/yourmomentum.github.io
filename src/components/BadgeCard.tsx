import { Link } from 'react-router-dom'
import { closestBadges, latestBadges, type Badge } from '../lib/badges'
import BadgeMedal, { BadgeNext } from './BadgeMedal'

/** The Progress page's badges: just the latest and the closest, so the full set never gets in the way. */
export default function BadgeCard({ badges }: { badges: Badge[] }) {
  const latest = latestBadges(badges), closest = closestBadges(badges)
  return (
    <section className="col" style={{ gap: 18, minWidth: 0 }}>
      <div className="row between"><h2 className="h">Badges</h2><span className="sub">{badges.filter((b) => b.on).length} of {badges.length} earned</span></div>
      {latest.length > 0 && (
        <div className="col" style={{ gap: 12 }}>
          <h3 className="sub strong">Latest</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
            {latest.map((b) => <div key={b.key} className="col s strong" style={{ alignItems: 'center', textAlign: 'center', gap: 8 }}><BadgeMedal badge={b} size={68} />{b.name}</div>)}
          </div>
        </div>
      )}
      {closest.length > 0 && <div className="col" style={{ gap: 16 }}><h3 className="sub strong">Closest to earning</h3>{closest.map((b) => <BadgeNext key={b.key} badge={b} />)}</div>}
      <Link to="/badges" className="btnl">See all badges</Link>
    </section>
  )
}
