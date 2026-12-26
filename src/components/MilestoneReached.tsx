import { useState } from 'react'
import type { Goal } from '../lib/data'
import type { Colour } from '../lib/colours'
import { monthName, thisMonth, type Milestone } from '../lib/milestones'
import Confetti from './Confetti'
import Modal from './Modal'
import { Figure, Trail } from './ProgressTrail'

type Props = { milestone: Milestone; goal: Goal; colour: Colour; count: number; month: string; idea: string; onAccept: () => Promise<void>; onChoose: () => void; onUndo: () => void; onClose: () => void }

/** The moment a milestone is reached: how far the goal has moved, with the next one ready to accept. */
export default function MilestoneReached({ milestone: m, goal, colour, count, month, idea, onAccept, onChoose, onUndo, onClose }: Props) {
  const [busy, setBusy] = useState(false)
  return (<>
    <Modal label="Milestone reached" onClose={onClose} head={<>
      <div className="sub strong">{monthName(m.month)} milestone, +50 points</div>
      <h2 className="h" style={{ fontSize: 'var(--fs-page)', lineHeight: 1.2 }}>Milestone reached!</h2>
    </>}>
      <div style={{ overflowWrap: 'anywhere' }}><b>{m.title}</b><br />{count === 1 ? 'Your first milestone' : `That’s ${count} milestones`} towards “{goal.title}”.</div>
      <div className="panel col" style={{ gap: 10, background: colour.light }}><Figure goal={goal} /><Trail goal={goal} /></div>
      <div className="panel col" style={{ gap: 10 }}>
        <span className="sub strong">Up next, for {monthName(month)}</span>
        <h3 className="h" style={{ fontSize: 'var(--fs-lg)', overflowWrap: 'anywhere' }}>{idea || 'What’s the next small step?'}</h3>
        {month > thisMonth() && <div className="sub">Start now, or enjoy the rest of {monthName(thisMonth())}.</div>}
        <div className="row wrap" style={{ gap: 8 }}>
          {idea && <button className="btno" disabled={busy} onClick={async () => { setBusy(true); await onAccept(); setBusy(false) }}>Sounds good</button>}
          <button className="btnw" onClick={onChoose}>{idea ? 'Change it' : 'Choose it'}</button>
          <button className="btn-link" onClick={onClose}>Decide later</button>
        </div>
      </div>
      <button className="btn-link quiet" onClick={onUndo}>Not yet? Undo</button>
    </Modal>
    <Confetti />
  </>)
}
