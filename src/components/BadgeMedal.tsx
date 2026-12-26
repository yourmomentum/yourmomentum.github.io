import type { Badge } from '../lib/badges'

/** A badge's artwork: filled with its family's colour once earned, just an outline until then. From level 2 it carries the number. */
export default function BadgeMedal({ badge: { family: f, icon, on, level }, size = 72 }: { badge: Badge; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" style={{ flex: 'none', display: 'block' }}>
      <path d={f.shape} fill={on ? f.colour.light : '#FFFFFF'} stroke={on ? 'none' : '#D5D5DD'} strokeWidth="2.5" />
      <path d={icon} transform="translate(28 28) scale(1.84)" fill="none" stroke={on ? '#17171F' : '#9A9AA6'} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
      {level > 1 && <><circle cx="82" cy="82" r="15" fill="#17171F" stroke="#FFFFFF" strokeWidth="3" /><text x="82" y="88" textAnchor="middle" fontSize="17" fontWeight="700" fill="#FFFFFF">{level}</text></>}
    </svg>
  )
}

export function BadgeBar({ badge: { family: f, pct } }: { badge: Badge }) {
  return <div className="badge-bar" aria-hidden="true"><span style={{ width: `${pct ?? 0}%`, background: f.colour.deep }} /></div>
}

/** One badge someone is working towards, with what's left. */
export function BadgeNext({ badge, size = 52 }: { badge: Badge; size?: number }) {
  return (
    <div className="row" style={{ gap: 14 }}>
      <BadgeMedal badge={badge} size={size} />
      <div className="grow col" style={{ gap: 5, minWidth: 0 }}>
        <b>{badge.name}{badge.on ? `, level ${badge.level + 1}` : ''}</b>
        <div className="sub">{badge.left}</div>
        <BadgeBar badge={badge} />
      </div>
    </div>
  )
}
