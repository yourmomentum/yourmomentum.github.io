import { useState } from 'react'
import { MAX_ACTIVE, useData, type Goal } from '../lib/data'
import { useUi } from '../lib/ui'
import { Chevron } from './Icons'
import Modal from './Modal'

/** Goals saved for later, one slim row each. Details and actions are in the pop-up. */
export default function SomedayList({ onEdit }: { onEdit: (g: Goal) => void }) {
  const d = useData()
  const { say } = useUi()
  const [openId, setOpenId] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  if (d.loading || d.somedayGoals.length === 0) return null
  const room = MAX_ACTIVE - d.activeCount
  const start = async (g: Goal) => { setBusy(true); if (await d.startGoal(g.id)) say('Started. It\u2019s with your active goals now.'); setBusy(false) }
  const open = d.somedayGoals.find((g) => g.id === openId)

  return (
    <section className="goal-list" aria-labelledby="someday-h">
      <div className="goal-list-head"><h2 id="someday-h" className="h">Someday</h2><span>{room > 0 ? `Room to start ${room}` : 'Saved for later'}</span></div>
      {d.somedayGoals.map((g) => (
        <div key={g.id} className="goal-row">
          <button aria-haspopup="dialog" onClick={() => setOpenId(g.id)}><b>{g.title}</b><span>{g.area}</span><Chevron size={16} /></button>
          {room > 0 && <button className="btnl" disabled={busy} aria-label={`Start "${g.title}"`} onClick={() => start(g)}>Start now</button>}
        </div>
      ))}
      {open && <SomedayDetail goal={open} room={room} onClose={() => setOpenId(null)} onEdit={() => { setOpenId(null); onEdit(open) }} />}
    </section>
  )
}

/** Starting a goal when the active list is full asks which goal should swap places with it. */
function SomedayDetail({ goal: g, room, onClose, onEdit }: { goal: Goal; room: number; onClose: () => void; onEdit: () => void }) {
  const d = useData()
  const { say } = useUi()
  const [swapping, setSwapping] = useState(false)
  const [busy, setBusy] = useState(false)
  // Someone who had more than the limit before it existed needs to move some goals out, not swap one for one.
  const over = room < 0
  const start = async (park?: Goal) => {
    setBusy(true)
    const ok = await d.startGoal(g.id, park?.id)
    setBusy(false)
    if (!ok) return
    say(park ? 'Swapped. The other goal is safe on your Someday list.' : 'Started. It\u2019s with your active goals now.')
    onClose()
  }
  const status = over ? `To start this one, get down to ${MAX_ACTIVE - 1} active goals first.`
    : room === 0 ? `You have ${MAX_ACTIVE} active goals. Swap this one in, or finish a goal to make room.`
    : `You have room for ${room} more active ${room === 1 ? 'goal' : 'goals'}.`

  return (
    <Modal label={`Someday goal: ${g.title}`} onClose={onClose} head={<>
      <div className="sub">{g.area}, Someday</div>
      <h2 className="h title">{g.title}</h2>
    </>}>
      {g.month_focus && <div className="soft-box"><div className="sub">First milestone</div><b>{g.month_focus}</b></div>}
      <div className="sub">{g.pct > 0 ? `${g.pct}% done so far.` : 'Not started yet.'} {status}</div>
      {swapping && room === 0 ? (
        <div className="col" style={{ gap: 10 }}>
          <b>Which goal should wait instead?</b>
          <div className="row wrap" style={{ gap: 8 }}>
            {d.activeGoals.map((x) => <button key={x.id} className="chip goal" style={{ background: d.colourOf(x.id).light }} disabled={busy} onClick={() => start(x)}>{x.title}</button>)}
          </div>
          <button className="btn-link quiet" style={{ alignSelf: 'flex-start' }} onClick={() => setSwapping(false)}>Cancel</button>
        </div>
      ) : (
        <div className="row">
          <button className="btnl" onClick={onEdit}>Edit</button>
          <button className="btno grow" disabled={busy || over} onClick={() => (room > 0 ? start() : setSwapping(true))}>{room > 0 ? 'Start now' : 'Swap in'}</button>
        </div>
      )}
    </Modal>
  )
}
