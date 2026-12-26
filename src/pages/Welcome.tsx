import { Link } from 'react-router-dom'
import { BLUE, LILAC, MINT, PINK, type Colour } from '../lib/colours'
import { useLobby } from '../lib/realtime'

const FEATURES: [string, string, Colour][] = [
  ['Yearly goals, small steps', 'Zoom out for clarity, zoom in to one small thing you can finish today.', BLUE],
  ['Co-working rooms, text only', 'Share one line, focus together, check out honestly. No cameras, ever.', PINK],
  ['Challenges and badges', 'Time-bound sprints, streaks and celebrations that make showing up feel good.', MINT],
  ['Weekly receipts and a yearly Wrapped', 'See proof that you did more than you think.', LILAC],
]

export default function Welcome() {
  const { total } = useLobby()
  return (
    <main className="page wide">
      <section className="welcome">
        <span className="tag">Beat overwhelm. Build momentum.</span>
        <h1 className="h">Big goals, tiny wins, good company.</h1>
        <p>Your Momentum turns your year into this week's focus and today's Top 3, then gives you a room full of people working alongside you.</p>
        <div className="row wrap">
          <Link to="/login?mode=signup" className="btno">Start for free</Link>
          <Link to="/rooms" className="btnw">Join a room as a guest{total > 0 ? `, ${total} working now` : ''}</Link>
        </div>
      </section>
      <div className="grid-cards" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 230px), 1fr))' }}>
        {FEATURES.map(([t, d, c]) => <div key={t} className="room-card" style={{ background: c.light, gap: 6 }}><h2 className="h">{t}</h2><div className="s">{d}</div></div>)}
      </div>
      <div className="sub" style={{ textAlign: 'center' }}>Already have an account? <Link to="/login">Log in</Link></div>
    </main>
  )
}
