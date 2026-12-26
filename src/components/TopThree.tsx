import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { TOP, useData, type Task } from '../lib/data'
import { useHoldCelebrations, useUi } from '../lib/ui'
import { burst } from '../lib/burst'
import { Check, More, Trash } from './Icons'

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
    <form className="col" style={{ gap: 10, padding: '10px 0' }} onSubmit={(e) => { e.preventDefault(); save() }}>
      <textarea className="field" rows={1} aria-label="Task text" value={text} maxLength={300} autoFocus
        onFocus={(e) => e.target.setSelectionRange(text.length, text.length)}
        onChange={(e) => setText(e.target.value.replace(/\n/g, ' '))}
        onKeyDown={(e) => {
          if (e.key === 'Escape') onClose()
          if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); save() }
        }} />
      <span className="row" style={{ gap: 8 }}>
        <button className="btno" disabled={busy || !text.trim()}>Save</button>
        <button type="button" className="btnl" onClick={onClose}>Cancel</button>
      </span>
    </form>
  )
}

export default function TopThree() {
  const d = useData()
  const { say } = useUi()
  const [adding, setAdding] = useState(false)
  const [draft, setDraft] = useState('')
  const [goalId, setGoalId] = useState<string | null>(null)
  const [editing, setEditing] = useState<string | null>(null) // id of the task being reworded
  const [bonusMode, setBonusMode] = useState(false)
  const [showLater, setShowLater] = useState(false)
  const list = d.todayTasks
  const done = list.filter((t) => t.done_at).length
  const allDone = list.length >= TOP && done === list.length
  const empty = Math.max(0, TOP - list.length)

  const openAdd = (bonus = false) => { setBonusMode(bonus); setGoalId(d.activeGoals[0]?.id ?? null); setDraft(''); setAdding(true) }
  const closeAdd = () => { setAdding(false); setBonusMode(false) }
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const label = draft.trim()
    if (!label) return
    closeAdd()
    const where = await d.addTask(label, { goal_id: goalId, source: bonusMode ? 'bonus' : 'manual' })
    if (where === 'later') say(goalId && empty === 0 ? 'Your Top 3 is full, so it\u2019s waiting on your Later shelf.' : 'Saved to your Later shelf, out of sight until you want it.')
    else if (where) say('Added to today.')
  }
  const stuck = () => {
    const t = list.find((x) => !x.done_at)
    say(t ? `Set a 5-minute timer and start \u201c${t.label}\u201d. Just the first line.` : 'Add one tiny task. Something you could finish in one sitting.')
  }
  const bonus = async () => { if (!(await d.fillOne('bonus'))) { openAdd(true); say('Add one bonus task below.') } }

  return (
    <section style={{ minWidth: 0 }}>
      <div className="row between"><h2 className="h">Today’s Top 3</h2><span className="sub">{Math.min(done, TOP)} of {TOP} done</span></div>
      {allDone && <p className="sub" style={{ margin: '4px 0 0' }}>You’re done for today. Tomorrow starts fresh with a new three.</p>}
      <div style={{ padding: '12px 0' }}>{allDone ? <button className="btnl" onClick={bonus}>On a roll? Bonus round</button> : <button className="btnl" onClick={stuck}>Stuck? Next smallest step</button>}</div>

      <ul className="plain">
        {list.map((t) => <li key={t.id}>{editing === t.id && !t.done_at ? <EditTask task={t} onClose={() => setEditing(null)} /> : <TaskRow task={t} onEdit={() => setEditing(t.id)} />}</li>)}
      </ul>
      {Array.from({ length: empty }, (_, i) => (
        <div key={`slot${i}`} className="slot"><span className="sub">Open slot</span>{d.activeCount > 0 && <button className="btnl" onClick={async () => { if (!(await d.fillOne())) say('No slices left. Add some to a goal, or write one below.') }}>Suggest one</button>}</div>
      ))}
      {!d.loading && d.goals.length === 0 && list.length === 0 && <div className="sub" style={{ paddingTop: 12 }}><Link to="/goals">Add a yearly goal</Link> and your Top 3 will fill itself each morning.</div>}

      <div className="add-task">
        {adding ? (
          <form onSubmit={submit} className="col" style={{ gap: 12, paddingTop: 8 }}>
            <label htmlFor="newtask" className="s strong">{bonusMode ? 'Add a bonus task' : empty > 0 ? 'Add a task for today' : 'Add one for later'}</label>
            <input id="newtask" className="field" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Something small you can finish" maxLength={300} autoFocus autoComplete="off" />
            {d.activeCount > 0 && (
              <div className="row wrap" style={{ gap: 8 }} role="group" aria-label="Which goal does it move forward?">
                {d.activeGoals.map((g) => <button key={g.id} type="button" className="chip goal" aria-pressed={goalId === g.id} style={{ background: d.colourOf(g.id).light }} onClick={() => setGoalId(g.id)}>{g.title}</button>)}
                <button type="button" className="chip goal" aria-pressed={!goalId} onClick={() => setGoalId(null)}>{bonusMode ? 'None of them' : 'None of them (save for Later)'}</button>
              </div>
            )}
            <div className="row"><button className="btno">Add</button><button type="button" className="btn-link" onClick={closeAdd}>Cancel</button></div>
          </form>
        ) : <button className="btn-link" onClick={() => openAdd()}>{empty > 0 ? '+ Add a task' : '+ Add one for later'}</button>}
      </div>

      {d.laterTasks.length > 0 && <>
        <button className="btn-link quiet" aria-expanded={showLater} onClick={() => setShowLater((x) => !x)}>{showLater ? 'Hide' : 'Show'} Later shelf ({d.laterTasks.length})</button>
        {showLater && <ul className="plain">{d.laterTasks.map((t) => (
          <li key={t.id} className="task">
            <span className="grow label">{t.label}</span>
            <button className="btnl" onClick={async () => { if (await d.moveToToday(t)) say('Moved to today.') }}>Do today</button>
            <button className="icon-btn" onClick={() => d.deleteTask(t)} aria-label={`Delete "${t.label}"`}><Trash size={17} /></button>
          </li>
        ))}</ul>}
      </>}
    </section>
  )
}

function TaskRow({ task: t, onEdit }: { task: Task; onEdit: () => void }) {
  const d = useData()
  const [menu, setMenu] = useState(false)
  const goal = d.goals.find((g) => g.id === t.goal_id), { light, deep } = d.colourOf(t.goal_id)
  const from = [goal?.title, t.done_at ? '' : SRC[t.source]].filter(Boolean).join(', ')
  const box = useRef<HTMLButtonElement>(null)
  const tick = () => { if (!t.done_at) burst(box.current!, deep); d.toggleTask(t) }
  return (
    <div className={`task ${t.done_at ? 'done' : ''}`} style={t.done_at ? { background: `${light}66` } : undefined}>
      <button ref={box} className="box" onClick={tick} aria-label={t.done_at ? `Mark "${t.label}" not done` : `Mark "${t.label}" done`}><i style={{ borderColor: deep, background: t.done_at ? light : undefined }}>{t.done_at && <Check size={13} />}</i></button>
      <span className="grow label" onClick={tick}>{t.label}{from && <small>{from}</small>}</span>
      <span className="pts">{t.done_at ? `Done +${t.pts}` : `+${t.pts}`}</span>
      <div className="menu">
        <button className="icon-btn" aria-label={`More for "${t.label}"`} aria-expanded={menu} onClick={() => setMenu(!menu)}><More /></button>
        {menu && <Menu onClose={() => setMenu(false)} items={t.done_at ? [['Undo', () => d.toggleTask(t)]] : [['Swap', () => d.swapTask(t)], ['Not today', () => d.notToday(t)], ['Edit', onEdit], ['Delete', () => d.deleteTask(t)]]} />}
      </div>
    </div>
  )
}

/** The three-dot menu. Opens upwards when there is no room below. */
function Menu({ items, onClose }: { items: [string, () => void][]; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null)
  const [up, setUp] = useState(false)
  const close = useRef(onClose)
  useEffect(() => { close.current = onClose })
  useEffect(() => {
    const bar = window.innerWidth <= 860 ? 70 : 0
    setUp(box.current!.getBoundingClientRect().bottom > window.innerHeight - bar)
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') close.current() }
    const press = (e: MouseEvent) => { if (!box.current?.parentElement?.contains(e.target as Node)) close.current() }
    document.addEventListener('keydown', key); document.addEventListener('click', press)
    return () => { document.removeEventListener('keydown', key); document.removeEventListener('click', press) }
  }, [])
  return <div ref={box} className={`pop ${up ? 'up' : ''}`}>{items.map(([label, run]) => <button key={label} onClick={() => { onClose(); run() }}>{label}</button>)}</div>
}
