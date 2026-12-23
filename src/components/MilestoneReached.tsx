import { useEffect, useState } from 'react'
import { addMonths, monthName, thisMonth, type Milestone } from '../lib/milestones'
import { Check } from './Icons'

const CC = ['#FFFFFF', '#FFD27A', '#FFE3C7', '#8AD3A9']
type Props = { milestone: Milestone; goal: string; count: number; month: string | null; idea: string; onAccept: () => Promise<void>; onChoose: () => void; onUndo: () => void; onClose: () => void }

/** Full-screen moment for a reached milestone, with the next one ready to accept. month is null when next month is already done too. */
export default function MilestoneReached({ milestone: m, goal, count, month, idea, onAccept, onChoose, onUndo, onClose }: Props) {
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [onClose])
  return (
    <div className="unlock reached" role="dialog" aria-modal="true" aria-label="Milestone reached">
      <div aria-hidden="true" style={{ position: 'fixed', inset: 0, overflow: 'hidden', pointerEvents: 'none' }}>
        {Array.from({ length: 36 }, (_, i) => <span key={i} className="conf" style={{ left: `${(i * 37) % 100}%`, top: `${(i * 23) % 30}%`, width: [7, 9, 12][i % 3], height: [8, 14][i % 2], borderRadius: 2, background: CC[i % 4], animationDelay: `${(i % 6) * 0.11}s` }} />)}
      </div>
      <div className="unlock-in" style={{ gap: 12 }}>
        <div className="popin reached-tick"><Check size={52} color="#C9531C" /></div>
        <div style={{ fontSize: 'var(--fs-md)', fontWeight: 700 }}>{monthName(m.month)} milestone reached · +50 pts</div>
        <h2 className="h" style={{ fontSize: 'var(--fs-page)', lineHeight: 1.12, overflowWrap: 'anywhere' }}>{m.title}</h2>
        <div style={{ fontSize: 'var(--fs-md)', fontWeight: 600, overflowWrap: 'anywhere' }}>{count === 1 ? 'Your first milestone' : `That’s ${count} milestones`} towards “{goal}”.</div>
        <div className="card reached-next">
          {month ? (<>
            <div className="eyebrow" style={{ color: '#A83F14' }}>Up next, for {monthName(month)}</div>
            <h3 className="h" style={{ fontSize: 'var(--fs-lg)', lineHeight: 1.2, overflowWrap: 'anywhere' }}>{idea || 'What’s the next small step?'}</h3>
            {month > thisMonth() && <div className="sub">Start now, or enjoy the rest of {monthName(thisMonth())}.</div>}
            {idea && <button className="btno" disabled={busy} autoFocus onClick={async () => { setBusy(true); await onAccept(); setBusy(false) }}>Sounds good</button>}
            <div className="row"><button className="btnl grow" onClick={onChoose}>{idea ? 'Change it' : 'Choose it'}</button><button className="btnl plain grow" onClick={onClose}>Decide later</button></div>
          </>) : (<>
            <h3 className="h" style={{ fontSize: 'var(--fs-lg)', lineHeight: 1.2 }}>You’re a month ahead.</h3>
            <div className="sub">Enjoy it. You can choose the next one from {monthName(addMonths(thisMonth(), 1))}.</div>
            <button className="btno" autoFocus onClick={onClose}>Keep the momentum</button>
          </>)}
        </div>
        <button className="btn-link" style={{ color: '#fff', minHeight: 44 }} onClick={onUndo}>Not yet? Undo</button>
      </div>
    </div>
  )
}
