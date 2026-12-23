import { Link } from 'react-router-dom'
import { useLobby } from '../lib/realtime'

const FEATURES: [string, string][] = [
  ['Yearly goals, 20-minute steps', 'Zoom out for clarity, zoom in to one small thing you can finish today.'],
  ['Co-working rooms, text only', 'Share one line, focus together, check out honestly. No cameras, ever.'],
  ['Challenges and badges', 'Time-bound sprints, streaks and celebrations that make showing up feel good.'],
  ['Weekly receipts and a yearly Wrapped', 'See proof that you did more than you think.'],
]

export default function Welcome() {
  const { total } = useLobby()
  return (
    <main className="page">
      <section className="hero" style={{ padding: 'clamp(28px, 5vw, 56px)', display: 'flex', flexDirection: 'column', gap: 18 }}>
        <span aria-hidden="true" style={{ position: 'absolute', right: -80, top: -100, width: 340, height: 340, borderRadius: '50%', background: 'rgba(255,255,255,.08)' }} />
        <span style={{ alignSelf: 'flex-start', fontSize: 'var(--fs-xs)', fontWeight: 800, background: 'rgba(60,20,0,.22)', borderRadius: 99, padding: '6px 12px', position: 'relative' }}>Beat overwhelm. Build momentum.</span>
        <h1 className="h" style={{ fontSize: 'clamp(30px, 4.4vw, 46px)', lineHeight: 1.02, maxWidth: 760, position: 'relative' }}>Big goals, tiny wins, good company.</h1>
        <div style={{ fontSize: 'var(--fs-lg)', fontWeight: 500, maxWidth: 620, position: 'relative' }}>Your Momentum turns your year into this week's focus and today's Top 3, then gives you a room full of people working alongside you.</div>
        <div className="row wrap" style={{ gap: 12, position: 'relative' }}>
          <Link to="/login?mode=signup" className="btnw" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}>Start for free</Link>
          <Link to="/rooms" style={{ color: '#fff', fontWeight: 800, textDecoration: 'none', border: '1.5px solid rgba(255,255,255,.6)', borderRadius: 99, padding: '12px 22px', minHeight: 48, display: 'inline-flex', alignItems: 'center' }}>Join a room as a guest{total > 0 ? ` · ${total} working now` : ''}</Link>
        </div>
      </section>
      <div className="grid-cards" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
        {FEATURES.map(([t, d]) => <div key={t} className="card col" style={{ gap: 8 }}><h2 className="h" style={{ fontSize: 'var(--fs-lg)' }}>{t}</h2><div className="sub">{d}</div></div>)}
      </div>
      <div className="sub" style={{ textAlign: 'center' }}>Already have an account? <Link to="/login">Log in</Link></div>
    </main>
  )
}
