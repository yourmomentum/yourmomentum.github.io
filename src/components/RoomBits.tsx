import type { ReactNode } from 'react'
import { colorFor, initial } from '../lib/realtime'
import { minsLeft, type Phase } from '../lib/rounds'
import { fmtTime } from '../lib/dates'

/** One bar for the whole round: focus, then the break. */
export function RoundBar({ focus, brk, done = 0 }: { focus: number; brk: number; done?: number }) {
  const pct = (n: number, of: number) => `${Math.max(0, Math.min(1, n / of)) * 100}%`
  return (
    <div className="round-bar">
      <div className="round-track" aria-hidden="true">
        <span style={{ flexGrow: focus }}><i style={{ width: pct(done, focus) }} /></span>
        {brk > 0 && <span className="brk" style={{ flexGrow: brk }}><i style={{ width: pct(done - focus, brk) }} /></span>}
      </div>
      <div className="round-key"><span>{focus} min focus</span><span className="brk">{brk ? `${brk} min break` : 'No break'}</span></div>
    </div>
  )
}

export function PhasePill({ phase, now }: { phase: Phase; now: number }) {
  if (phase.kind === 'focus') return <span className="phase focus">{minsLeft(phase, now)} min left</span>
  if (phase.kind === 'break') return <span className="phase break">On a break</span>
  if (phase.kind === 'soon') return <span className="phase break">Starts {fmtTime(new Date(phase.endsAt))}</span>
  return <span className="phase">{phase.kind === 'over' ? 'Finished' : 'Quiet'}</span>
}

export const Avatar = ({ name, me = false }: { name: string; me?: boolean }) => { const look = me ? { background: 'var(--ink)', color: '#fff' } : { background: colorFor(name) }; return <span className="avatar" style={look}>{me ? 'You' : initial(name)}</span> }

export const Faces = ({ names }: { names: string[] }) => <span className="faces" aria-hidden="true">{names.slice(0, 4).map((n, i) => <Avatar key={i} name={n} />)}</span>

/** The shared clock with everyone sat around it. */
export function RoomStage({ kind, label, secs, total, foot, others, colour, done = false }: { done?: boolean; colour: string; kind: 'focus' | 'break'; label: string; secs: number; total: number; foot: ReactNode; others: { key: string; name: string }[] }) {
  const mm = Math.floor(secs / 60), ss = secs % 60, r = 84, c = 2 * Math.PI * r
  const seats = [{ key: 'me', name: 'You' }, ...others.slice(0, others.length > 5 ? 4 : 5)]
  const more = others.length > 5 ? others.length - 4 : 0
  const seat = (p: { key: string; name: string }) => <div key={p.key} className="seat"><Avatar name={p.name} me={p.key === 'me'} />{p.key !== 'me' && <span>{p.name}</span>}</div>
  return (
    <div className={`room-stage ${kind}`} style={{ background: colour }}>
      <div className="seats">{seats.filter((_, i) => i % 2 === 0).map(seat)}</div>
      <div className="timer-ring" role={done ? undefined : 'timer'} aria-label={done ? undefined : `${label}: ${mm} minutes ${ss} seconds left`}>
        <svg viewBox="0 0 186 186" aria-hidden="true"><circle cx="93" cy="93" r={r} /><circle className="left" cx="93" cy="93" r={r} strokeDasharray={`${c * Math.max(0, Math.min(1, done ? 1 : secs / total))} ${c}`} /></svg>
        <div className="s strong">{label}</div>
        <div className="time">{done ? 'Done' : `${mm}:${String(ss).padStart(2, '0')}`}</div>
        <div className="foot">{foot}</div>
      </div>
      <div className="seats">{seats.filter((_, i) => i % 2 === 1).map(seat)}{more > 0 && <div className="seat"><span className="avatar" style={{ background: '#fff' }}>+{more}</span></div>}</div>
    </div>
  )
}
