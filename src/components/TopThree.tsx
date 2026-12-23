import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { TOP, useData, type Task } from '../lib/data'
import { useHoldCelebrations, useUi } from '../lib/ui'
import { Check, Plus, Trash } from './Icons'

const SRC: Record<Task['source'], string> = { manual: '', suggested: 'Suggested', leftover: 'From yesterday', bonus: 'Bonus' }

function EditTask({ task, onClose }: { task: Task; onClose: () => void }) {
  const d = useData()
  useHoldCelebrations()
  const [text, setText] = useState(task.label)
  const [busy, setBusy] = useState(false)
  const save = async () => {
    if (busy || !text.trim()) return
    setBusy(true)
    if (await d.editTask(task, text)) onClose()
    else setBusy(false)
  }
  return (
    <form className="task col" style={{ alignItems: 'stretch', gap: 10 }} onSubmit={(e) => { e.preventDefault(); save() }}>
      <textarea className="field" rows={1} aria-label="Task text" value={text} maxLength={300} autoFocus
        onFocus={(e) => e.target.setSelectionRange(text.length, text.length)}
        onChange={(e) => setText(e.target.value.replace(/\n/g, ' '))}
        onKeyDown={(e) => {
          if (e.key === 'Escape') onClose()
          if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); save() }
        }} />
      <span className="row" style={{ gap: 8 }}>
        <button className="btno" disabled={busy || !text.trim()}>Save</button>
        <button type="button" className="btnl plain" onClick={onClose}>Cancel</button>
      </span>
    </form>
  )
}

export default function TopThree() {
  const d = useData()
  const { say } = useUi()
  const [draft, setDraft] = useState('')
  const [asking, setAsking] = useState<string | null>(null) // task text waiting for "which goal?"
  const [editing, setEditing] = useState<string | null>(null) // id of the task being reworded
  const [bonusMode, setBonusMode] = useState(false)
  const [showLater, setShowLater] = useState(false)
  const list = d.todayTasks
  const done = list.filter((t) => t.done_at).length
  const allDone = list.length >= TOP && done === list.length
  const empty = Math.max(0, TOP - list.length)

  const finishAdd = async (label: string, goal_id: string | null) => {
    setAsking(null); setDraft('')
    const where = await d.addTask(label, { goal_id, source: bonusMode ? 'bonus' : 'manual' })
    setBonusMode(false)
    if (where === 'later') say(goal_id ? 'Your Top 3 is full, so it\u2019s waiting on your Later shelf.' : 'Saved to your Later shelf, out of sight until you want it.')
    else if (where) say('Added to today.')
  }
  const submit = (e: FormEvent) => {
    e.preventDefault(); const l = draft.trim(); if (!l) return
    if (d.activeCount === 0) finishAdd(l, null)
    else setAsking(l)
  }
  const stuck = () => {
    const t = list.find((x) => !x.done_at)
    say(t ? `Next smallest step: set a 5-minute timer and start "${t.label}". Just the first line.` : allDone ? 'All done today. Rest counts too.' : 'Add one tiny task. Something you could finish in 20 minutes.')
  }
  const bonus = async () => { if (!(await d.fillOne('bonus'))) { setBonusMode(true); say('Add one bonus task below.') } }

  const laterShelf = d.laterTasks.length > 0 && (

        <div className="col" style={{ gap: 8 }}>
          <button className="btn-link" style={{ alignSelf: 'flex-start', color: '#6E6054', fontSize: 'var(--fs-sm)' }} aria-expanded={showLater} onClick={() => setShowLater((x) => !x)}>{showLater ? '▾' : '▸'} Later shelf ({d.laterTasks.length})</button>
          {showLater && d.laterTasks.map((t) => (
            <div key={t.id} className="soft-box row" style={{ gap: 8, padding: '8px 12px' }}>
              <span className="grow" style={{ fontSize: 'var(--fs-sm)', fontWeight: 600 }}>{t.label}</span>
              <button className="pill sm" onClick={async () => { if (await d.moveToToday(t)) say('Moved to today.') }}>Do today</button>
              <button className="icon-btn" onClick={() => d.deleteTask(t)} aria-label={`Delete "${t.label}"`}><Trash size={16} /></button>
            </div>
          ))}
        </div>
      )

  if (allDone && !bonusMode) return (
    <section className="card col" style={{ gap: 14, minWidth: 0, background: 'linear-gradient(180deg, #F2FAF5 0%, #fff 70%)', borderColor: '#CDEBD9' }}>
      <div className="col" style={{ gap: 4 }}>
        <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 800, color: '#1E6B45', textTransform: 'uppercase', letterSpacing: '.08em' }}>Today's Top {TOP} · all done</span>
        <h2 className="h" style={{ fontSize: 'var(--fs-xl)', color: '#155A39' }}>You're done for today.</h2>
        <div className="sub" style={{ fontSize: 'var(--fs-md)' }}>Rest counts too. Tomorrow starts fresh with a new three.</div>
      </div>
      <div className="col" style={{ gap: 6 }}>
        {list.map((t) => (
          <div key={t.id} className="row" style={{ gap: 10, fontSize: 'var(--fs-sm)', color: '#4E6B5A' }}>
            <span aria-hidden="true" style={{ width: 20, height: 20, borderRadius: '50%', background: '#1E7A4D', color: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}><Check size={12} /></span>
            <span className="grow" style={{ textDecoration: 'line-through', textDecorationColor: '#9CC8AF' }}>{t.label}</span>
            <button className="btn-link" style={{ fontSize: 'var(--fs-xs)', color: '#6E6054', minHeight: 24 }} onClick={() => d.toggleTask(t)} aria-label={`Mark "${t.label}" not done`}>Undo</button>
          </div>
        ))}
      </div>
      <div className="row wrap" style={{ gap: 10 }}>
        <button className="pill" onClick={bonus}>On a roll? Bonus round</button>
      </div>
      {laterShelf}
    </section>
  )

  return (
    <section className="card col" style={{ gap: 12, minWidth: 0 }}>
      <div className="row wrap between">
        <div><h2 className="h" style={{ fontSize: 'var(--fs-xl)' }}>Today's Top 3</h2><div className="sub">Small, finishable wins that move your month forward ({Math.min(done, TOP)}/{TOP} done)</div></div>
        {!allDone && <button className="pill" onClick={stuck}>Stuck? Next smallest step</button>}
      </div>

      {list.map((t) => {
        if (editing === t.id && !t.done_at) return <EditTask key={t.id} task={t} onClose={() => setEditing(null)} />
        const goal = d.goals.find((g) => g.id === t.goal_id)
        return (
          <div key={t.id} className={`task ${t.done_at ? 'done' : ''}`} style={{ alignItems: 'flex-start' }}>
            <button className="box" style={{ marginTop: 0 }} onClick={() => d.toggleTask(t)} aria-label={t.done_at ? `Mark "${t.label}" not done` : `Mark "${t.label}" done`}><Check size={13} /></button>
            <span className="grow col" style={{ gap: 6, minWidth: 0 }}>
              <span className="label" style={{ cursor: 'pointer' }} onClick={() => d.toggleTask(t)}>{t.label}</span>
              <span className="row wrap" style={{ gap: 8 }}>
                {goal && <span className="goaltag">{goal.title}</span>}
                <span style={{ fontSize: 'var(--fs-xs)', color: '#8A7B6E', fontWeight: 600 }}>~{t.mins} min</span>
                {SRC[t.source] && !t.done_at && <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 800, color: '#8A7B6E', textTransform: 'uppercase', letterSpacing: '.06em' }}>{SRC[t.source]}</span>}
              </span>
              {!t.done_at && (
                <span className="row wrap task-actions">
                  <button className="btn-link" style={{ fontSize: 'var(--fs-sm)', minHeight: 32 }} onClick={() => d.swapTask(t)} aria-label={`Swap "${t.label}" for another slice`}>⇄ Swap</button>
                  <button className="btn-link" style={{ fontSize: 'var(--fs-sm)', minHeight: 32, color: '#6E6054' }} onClick={() => d.notToday(t)} aria-label={`Move "${t.label}" to tomorrow`}>Not today</button>
                  <button className="btn-link" style={{ fontSize: 'var(--fs-sm)', minHeight: 32, color: '#6E6054' }} onClick={() => setEditing(t.id)} aria-label={`Edit "${t.label}"`}>Edit</button>
                  <button className="btn-link" style={{ fontSize: 'var(--fs-sm)', minHeight: 32, color: '#6E6054' }} onClick={() => d.deleteTask(t)} aria-label={`Delete "${t.label}"`}>Delete</button>
                </span>
              )}
            </span>
            <span className="pts" style={{ marginTop: 3 }}>{t.done_at ? `Done +${t.pts}` : `+${t.pts} pts`}</span>
          </div>
        )
      })}

      {!allDone && Array.from({ length: empty }, (_, i) => (
        <div key={`slot${i}`} className="row wrap between" style={{ border: '1.5px dashed #EAD9C8', borderRadius: 18, padding: '12px 16px', minHeight: 56, gap: 8 }}>
          <span className="sub" style={{ fontWeight: 600 }}>Open slot</span>
          {d.activeCount > 0 && <button className="pill sm" onClick={async () => { if (!(await d.fillOne())) say('No slices left. Add some to a goal, or write one below.') }}>✨ Suggest one</button>}
        </div>
      ))}

      {!d.loading && d.goals.length === 0 && list.length === 0 && (
        <div className="sub" style={{ textAlign: 'center', padding: '4px 0' }}><Link to="/goals">Add a yearly goal</Link> and your Top 3 will fill itself each morning.</div>
      )}


      {asking ? (
        <div className="col" style={{ gap: 10, background: '#FFF6EE', border: '1px solid #F6D2B6', borderRadius: 18, padding: 16 }}>
          <b>Which goal does "{asking}" move forward?</b>
          <div className="row wrap" style={{ gap: 8 }}>
            {d.activeGoals.map((g) => <button key={g.id} className="chip" onClick={() => finishAdd(asking, g.id)}>{g.title}</button>)}
            <button className="chip" style={{ borderStyle: 'dashed' }} onClick={() => finishAdd(asking, null)}>None of them (save for Later)</button>
          </div>
          <button className="btn-link" style={{ alignSelf: 'flex-start', color: '#6E6054' }} onClick={() => setAsking(null)}>Cancel</button>
        </div>
      ) : (!allDone || bonusMode) && (
        <form onSubmit={submit} className="row" style={{ gap: 8 }}>
          <label htmlFor="newtask" style={{ position: 'absolute', left: -9999 }}>New micro-task</label>
          <input id="newtask" className="field grow" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={bonusMode ? 'One bonus task' : empty > 0 ? 'Add your own micro-task' : 'Add one for Later'} maxLength={300} autoFocus={bonusMode} />
          <button className="btno" aria-label="Add task"><Plus /></button>
        </form>
      )}

      {laterShelf}
    </section>
  )
}
