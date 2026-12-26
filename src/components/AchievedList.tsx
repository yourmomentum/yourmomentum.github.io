import { useEffect, useState } from 'react'
import { useData, type Goal } from '../lib/data'
import { MON3, MONTHS, took } from '../lib/dates'
import { BLUE, PINK, YELLOW } from '../lib/colours'
import { useUi } from '../lib/ui'
import { Chevron, GoalMedal } from './Icons'
import Modal from './Modal'

const SHOWN = 5

/** Finished goals, newest first. Kept to one slim row each so the current goals stay the focus. */
export default function AchievedList() {
  const d = useData()
  const [openId, setOpenId] = useState<string | null>(null)
  const [all, setAll] = useState(false)
  const list = d.achievedGoals
  if (d.loading || list.length === 0) return null
  const year = new Date().getFullYear()
  const thisYear = list.filter((g) => g.finished_at && new Date(g.finished_at).getFullYear() === year).length
  const short = (iso: string) => { const x = new Date(iso); return `${x.getDate()} ${MON3[x.getMonth()]}${x.getFullYear() === year ? '' : ` ${x.getFullYear()}`}` }
  const open = list.find((g) => g.id === openId)

  return (
    <section id="achieved" className="goal-list" aria-labelledby="achieved-h">
      <div className="goal-list-head"><h2 id="achieved-h" className="h">Goals achieved</h2><span>{thisYear ? `${thisYear} in ${year}` : `${list.length} so far`}</span></div>
      {(all ? list : list.slice(0, SHOWN)).map((g) => (
        <div key={g.id} className="goal-row">
          <button aria-haspopup="dialog" onClick={() => setOpenId(g.id)}><GoalMedal size={24} /><b>{g.title}</b>{g.finished_at && <span>{short(g.finished_at)}</span>}<Chevron size={16} /></button>
        </div>
      ))}
      {list.length > SHOWN && <button className="btn-link" onClick={() => setAll((x) => !x)}>{all ? 'Show fewer' : `Show all ${list.length}`}</button>}
      {open && <AchievedDetail goal={open} onClose={() => setOpenId(null)} />}
    </section>
  )
}

function AchievedDetail({ goal: g, onClose }: { goal: Goal; onClose: () => void }) {
  const { taskCount, reopenGoal, deleteGoal } = useData()
  const { say } = useUi()
  const [tasks, setTasks] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    let on = true
    taskCount([g.id]).then((n) => { if (on) setTasks(n) })
    return () => { on = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [g.id])
  const end = g.finished_at ? new Date(g.finished_at) : null

  return (
    <Modal label={`Achieved goal: ${g.title}`} onClose={onClose} head={<GoalMedal size={72} />}>
      <div>
        <div className="sub">{g.area}</div>
        <h2 className="h title">{g.title}</h2>
      </div>
      {end && <div className="fact" style={{ background: YELLOW.light }}><b>{end.getDate()} {MONTHS[end.getMonth()]} {end.getFullYear()}</b><span>date finished</span></div>}
      <div className="row" style={{ alignItems: 'stretch' }}>
        <div className="fact grow" style={{ background: BLUE.light }}><b>{tasks ?? '–'}</b><span>{tasks === 1 ? 'task' : 'tasks'} done</span></div>
        {end && <div className="fact grow" style={{ background: PINK.light }}><b>{took(new Date(g.created_at), end)}</b><span>from start to finish</span></div>}
      </div>
      <div className="row between">
        <button className="btn-link quiet" disabled={busy} onClick={async () => { setBusy(true); const ok = await reopenGoal(g.id); setBusy(false); if (ok) { say('Back with your active goals.'); onClose() } }}>Not finished? Reopen it</button>
        <button className="btn-link quiet" disabled={busy} onClick={async () => { await deleteGoal(g.id); say('Goal removed.'); onClose() }}>Remove</button>
      </div>
    </Modal>
  )
}
