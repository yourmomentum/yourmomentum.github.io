import type { Badge } from '../lib/badges'

/** A badge's artwork: filled once earned, a pale outline until then. From level 2 it carries the number. */
export default function BadgeMedal({ badge: { family: f, icon, on, level }, size = 72 }: { badge: Badge; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" style={{ flex: 'none', display: 'block' }}>
      <path d={f.shape} fill={on ? f.dark : f.pale} />
      <path d={f.shape} transform="translate(9 9) scale(.82)" fill={on ? f.light : '#FFFFFF'} stroke={on ? 'rgba(255,255,255,.45)' : f.pale} strokeWidth="2" />
      <path d={icon} transform="translate(28 28) scale(1.84)" fill="none" stroke={on ? '#FFFFFF' : f.dark} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      {level > 1 && <><circle cx="82" cy="82" r="15" fill={f.dark} stroke="#FFFFFF" strokeWidth="3" /><text x="82" y="88.5" textAnchor="middle" fontSize="18" fontWeight="800" fill="#FFFFFF">{level}</text></>}
    </svg>
  )
}

export function BadgeBar({ badge: { family: f, pct } }: { badge: Badge }) {
  return <div className="badge-bar" style={{ background: f.pale }} aria-hidden="true"><span style={{ width: `${pct ?? 0}%`, background: f.light }} /></div>
}

/** One badge someone is working towards, with what's left. */
export function BadgeNext({ badge, size = 52 }: { badge: Badge; size?: number }) {
  return (
    <div className="row" style={{ gap: 14 }}>
      <BadgeMedal badge={badge} size={size} />
      <div className="grow col" style={{ gap: 6, minWidth: 0 }}>
        <div style={{ fontSize: 'var(--fs-md)', fontWeight: 800 }}>{badge.name}{badge.on ? ` · level ${badge.level + 1}` : ''}</div>
        <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 600, color: '#6E6054' }}>{badge.left}</div>
        <BadgeBar badge={badge} />
      </div>
    </div>
  )
}
