import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import type { Badge } from '../lib/badges'
import BadgeMedal from './BadgeMedal'

const CC = ['#FFFFFF', '#FFD9BD', '#94507A', '#F9B4A9', '#7FC3A0']

/** Full-screen moment when one or more badges are earned. Several at once share one screen. */
export default function BadgeUnlock({ badges, onClose }: { badges: Badge[]; onClose: () => void }) {
  const one = badges.length === 1 ? badges[0] : null
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [onClose])
  return (
    <div className="unlock" role="dialog" aria-modal="true" aria-label={one ? `Badge unlocked: ${one.name}` : `${badges.length} badges unlocked`}>
      <div aria-hidden="true" style={{ position: 'fixed', inset: 0, overflow: 'hidden', pointerEvents: 'none' }}>
        {Array.from({ length: 36 }, (_, i) => <span key={i} className="conf" style={{ left: `${(i * 37) % 100}%`, top: `${(i * 23) % 30}%`, width: [7, 9, 12][i % 3], height: [8, 14][i % 2], borderRadius: 2, background: CC[i % 5], animationDelay: `${(i % 6) * 0.11}s` }} />)}
      </div>
      <div className="unlock-in">
        {one
          ? <div className="popin"><BadgeMedal badge={one} size={168} /></div>
          : <div className="popin row wrap" style={{ justifyContent: 'center', gap: 14 }}>{badges.slice(0, 9).map((b) => <BadgeMedal key={b.key} badge={b} size={badges.length > 4 ? 84 : 116} />)}</div>}
        <div style={{ marginTop: 36, fontSize: 'var(--fs-md)', fontWeight: 700 }}>{one ? 'Badge unlocked' : 'Badges unlocked'}</div>
        <h2 className="h" style={{ fontSize: 'var(--fs-page)', lineHeight: 1.1, marginTop: 6 }}>{one ? one.name : `${badges.length} badges are yours`}</h2>
        <div style={{ marginTop: 12, fontSize: 'var(--fs-lg)', lineHeight: 1.5, fontWeight: 600 }}>{one ? `${one.desc}. This one\u2019s yours for good.` : `${badges.slice(0, 3).map((b) => b.name).join(', ')}${badges.length > 3 ? ` and ${badges.length - 3} more` : ''}. They\u2019re yours for good.`}</div>
        <button className="btnw" style={{ width: '100%', marginTop: 40, fontSize: 'var(--fs-md)' }} onClick={onClose} autoFocus>Love it</button>
        <Link to="/badges" onClick={onClose} style={{ color: '#fff', fontSize: 'var(--fs-md)', fontWeight: 700, padding: '14px 0' }}>See all badges</Link>
      </div>
    </div>
  )
}
