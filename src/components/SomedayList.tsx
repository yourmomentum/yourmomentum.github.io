import { useState } from 'react'
import { MAX_ACTIVE, useData, type Goal } from '../lib/data'
import { useUi } from '../lib/ui'

/** Goals saved for later. Starting one when the active list is full asks which goal should swap places with it. */
export default function SomedayList({ onEdit }: { onEdit: (g: Goal) => void }) {
  const d = useData()
  const { say } = useUi()
  const [swapping, setSwapping] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  if (d.loading || d.somedayGoals.length === 0) return null

  const room = MAX_ACTIVE - d.activeCount
  // Someone who had more than the limit before it existed needs to move some goals out, not swap one for one.
  const over = room < 0
  const start = async (g: Goal, park?: Goal) => {
    setBusy(true)
    const ok = await d.startGoal(g.id, park?.id)
    setBusy(false)
    if (!ok) return
    setSwapping(null)
    say(park ? 'Swapped. The other goal is safe on your Someday list.' : 'Started. It\u2019s with your active goals now.')
  }

  return (
    <section className="card col" style={{ gap: 14 }} aria-labelledby="someday-h">
      <div>
        <h2 id="someday-h" className="h" style={{ fontSize: 24 }}>Someday</h2>
        <div className="sub">{over ? `Saved for later. To start one, get down to ${MAX_ACTIVE - 1} active goals first.` : room === 0 ? 'Saved for later. Swap one in, or finish a goal to make room.' : `Saved for later. You have room to start ${room === 1 ? 'one' : room} when you\u2019re ready.`}</div>
      </div>
      {d.somedayGoals.map((g) => (
        <div key={g.id} className="soft-box col" style={{ gap: 12 }}>
          <div className="row wrap between">
            <div style={{ flex: '1 1 220px', minWidth: 0, overflowWrap: 'anywhere' }}>
              <div style={{ fontSize: 16, fontWeight: 700 }}>{g.title}</div>
              <div className="sub" style={{ fontSize: 13 }}>{g.area}{g.pct > 0 ? ` · ${g.pct}% so far` : ''}</div>
            </div>
            <div className="row">
              <button className="btnl plain" aria-label={`Edit "${g.title}"`} onClick={() => onEdit(g)}>Edit</button>
              <button className="btnl" disabled={busy || over} aria-label={`${room > 0 ? 'Start' : 'Swap in'} "${g.title}"`} aria-expanded={room === 0 ? swapping === g.id : undefined} onClick={() => (room > 0 ? start(g) : setSwapping(swapping === g.id ? null : g.id))}>{room > 0 ? 'Start now' : 'Swap in'}</button>
            </div>
          </div>
          {room === 0 && swapping === g.id && (
            <div className="col" style={{ gap: 10, borderTop: '1px solid #F3E6D9', paddingTop: 12 }}>
              <b style={{ fontSize: 14 }}>Which goal should wait instead?</b>
              <div className="row wrap" style={{ gap: 8 }}>
                {d.goals.filter((x) => x.pct < 100).map((x) => <button key={x.id} className="chip" style={{ textAlign: 'left', overflowWrap: 'anywhere', maxWidth: '100%' }} disabled={busy} onClick={() => start(g, x)}>{x.title}</button>)}
              </div>
              <button className="btn-link" style={{ alignSelf: 'flex-start', color: '#6E6054' }} onClick={() => setSwapping(null)}>Cancel</button>
            </div>
          )}
        </div>
      ))}
    </section>
  )
}
