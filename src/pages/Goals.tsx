import { useState } from 'react'
import { useData, type Goal } from '../lib/data'
import { useUi } from '../lib/ui'
import RequireLogin from '../components/RequireLogin'

const AREAS = ['Career', 'Health', 'Finance', 'Learning', 'Creative', 'Relationships', 'Home', 'Life']
type View = 'Yearly' | 'Monthly' | 'Micro-tasks'

export default function Goals() { return <RequireLogin what="goals"><GoalsInner /></RequireLogin> }

function GoalsInner() {
  const d = useData()
  const { say } = useUi()
  const [view, setView] = useState<View>('Yearly')
  const [sliced, setSliced] = useState<Record<string, boolean>>({})
  const [editing, setEditing] = useState<Partial<Goal> | null>(null)

  const addedToday = (g: Goal, step: string) => d.todayTasks.some((t) => t.goal_id === g.id && t.label === step)

  return (
    <main className="page">
      <div className="page-head">
        <div><h1 className="h">Goals</h1><div className="sub" style={{ fontSize: 15 }}>Zoom out for yearly clarity, or zoom in to 20-minute steps.</div></div>
        <div className="row wrap">
          <div className="seg">{(['Yearly', 'Monthly', 'Micro-tasks'] as View[]).map((v) => <button key={v} className={v === view ? 'on' : ''} onClick={() => setView(v)}>{v}</button>)}</div>
          <button className="btno round" onClick={() => setEditing({ area: 'Career', title: '', pct: 0, month_focus: '', week_focus: '', steps: ['', '', ''] })}>+ Add goal</button>
        </div>
      </div>
      {!d.loading && d.goals.length === 0 && (
        <div className="card empty" style={{ padding: 40 }}>
          <h2 className="h" style={{ fontSize: 22, color: '#2A1D14' }}>What do you want to be true by the end of the year?</h2>
          <p>Add one to three goals. We'll help you turn each into this month's focus and 20-minute slices.</p>
          <button className="btno" onClick={() => setEditing({ area: 'Career', title: '', pct: 0, month_focus: '', week_focus: '', steps: ['', '', ''] })}>Add my first goal</button>
        </div>
      )}
      <div className="grid-cards">
        {d.goals.map((g) => {
          const steps = g.steps.filter(Boolean)
          const lvl = view === 'Yearly' ? ['This month\u2019s focus', g.month_focus || 'Not set yet. Tap Edit.'] : view === 'Monthly' ? ['This week\u2019s focus', g.week_focus || 'Not set yet. Tap Edit.'] : ['Next 20-minute slice', steps.find((s) => !addedToday(g, s)) || steps[0] || 'Add slices with Edit.']
          const open = sliced[g.id] || view === 'Micro-tasks'
          return (
            <article key={g.id} className="card col" style={{ gap: 14 }}>
              <div className="row between"><span style={{ fontSize: 13, fontWeight: 600, background: '#FBF4EC', border: '1px solid #F1E4D6', borderRadius: 99, padding: '4px 12px' }}>{g.area}</span><span style={{ fontSize: 16, fontWeight: 800, color: '#B9481A' }}>{g.pct}%</span></div>
              <h2 className="h" style={{ fontSize: 22, lineHeight: 1.2 }}>{g.title}</h2>
              <div className="bar" role="progressbar" aria-valuenow={g.pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${g.title} progress`}><div style={{ width: `${Math.max(g.pct, 3)}%` }} /></div>
              <div className="soft-box" style={{ padding: 14 }}><div className="eyebrow" style={{ fontSize: 11 }}>{lvl[0]}</div><div style={{ fontSize: 15, fontWeight: 700, marginTop: 4 }}>{lvl[1]}</div></div>
              {open && steps.length > 0 && (
                <div className="col" style={{ gap: 8 }}>
                  {steps.map((s) => {
                    const a = addedToday(g, s)
                    return (
                      <div key={s} className="row between" style={{ borderTop: '1px solid #F3E6D9', paddingTop: 8 }}>
                        <span style={{ fontSize: 14, fontWeight: 600 }}>{s}</span>
                        <button className={`pill ${a ? 'on' : ''}`} disabled={a} onClick={async () => { await d.addTask(s, { goal_id: g.id, mins: 20 }); say('Added to today\u2019s list.') }}>{a ? 'Added' : 'Add to today'}</button>
                      </div>
                    )
                  })}
                </div>
              )}
              <div className="row" style={{ marginTop: 'auto' }}>
                {view !== 'Micro-tasks' && <button className="btnl grow" onClick={() => setSliced((x) => ({ ...x, [g.id]: !x[g.id] }))}>{sliced[g.id] ? 'Hide slices' : '20-min slice helper'}</button>}
                <button className="btnl plain" onClick={() => setEditing({ ...g, steps: [...g.steps, '', '', ''].slice(0, Math.max(3, g.steps.length + 1)) })}>Edit</button>
              </div>
            </article>
          )
        })}
      </div>
      {editing && <GoalEditor goal={editing} onClose={() => setEditing(null)} />}
    </main>
  )
}

function GoalEditor({ goal, onClose }: { goal: Partial<Goal>; onClose: () => void }) {
  const d = useData()
  const { say } = useUi()
  const [g, setG] = useState(goal)
  const set = <K extends keyof Goal>(k: K, v: Goal[K]) => setG((x) => ({ ...x, [k]: v }))
  const steps = g.steps || []
  const save = async () => {
    const title = (g.title || '').trim(); if (!title) { say('Give your goal a name first.'); return }
    await d.saveGoal({ ...g, title, steps: steps.map((s) => s.trim()).filter(Boolean) })
    say(g.id ? 'Goal updated.' : 'Goal added. Try the 20-min slice helper on it.'); onClose()
  }
  return (
    <div className="overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={g.id ? 'Edit goal' : 'Add a goal'} className="card modal">
        <h2 className="h" style={{ fontSize: 24 }}>{g.id ? 'Edit goal' : 'Add a yearly goal'}</h2>
        <label htmlFor="gt" className="sub">What do you want to be true by the end of the year?</label>
        <input id="gt" className="field" value={g.title || ''} onChange={(e) => set('title', e.target.value)} placeholder="e.g. Save £5,000 for a sabbatical" maxLength={200} autoFocus />
        <div className="eyebrow">Area</div>
        <div className="row wrap" style={{ gap: 8 }}>{AREAS.map((a) => <button key={a} type="button" className={`chip ${g.area === a ? 'on' : ''}`} onClick={() => set('area', a)}>{a}</button>)}</div>
        <label htmlFor="gm" className="sub">This month's focus</label>
        <input id="gm" className="field" value={g.month_focus || ''} onChange={(e) => set('month_focus', e.target.value)} placeholder="e.g. Reconcile December spending" maxLength={200} />
        <label htmlFor="gw" className="sub">This week's focus</label>
        <input id="gw" className="field" value={g.week_focus || ''} onChange={(e) => set('week_focus', e.target.value)} placeholder="e.g. Review recurring subscriptions" maxLength={200} />
        <div className="sub">20-minute slices (small steps you could do today)</div>
        {steps.map((s, i) => <input key={i} aria-label={`Slice ${i + 1}`} className="field" value={s} onChange={(e) => set('steps', steps.map((x, j) => (j === i ? e.target.value : x)))} placeholder={['e.g. Export last month of transactions', 'e.g. Cancel one unused subscription', 'e.g. Set up a savings transfer'][i] || 'Another small step'} maxLength={200} />)}
        <button type="button" className="btn-link" style={{ alignSelf: 'flex-start' }} onClick={() => set('steps', [...steps, ''])}>+ Add another slice</button>
        {g.id && (<>
          <label htmlFor="gp" className="sub">Progress: <b>{g.pct}%</b></label>
          <input id="gp" type="range" min={0} max={100} step={5} value={g.pct || 0} onChange={(e) => set('pct', Number(e.target.value))} style={{ accentColor: '#C9531C' }} />
        </>)}
        <div className="row" style={{ marginTop: 6 }}>
          {g.id && <button className="btnl plain" onClick={async () => { await d.deleteGoal(g.id!); say('Goal removed.'); onClose() }}>Remove</button>}
          <button className="btnl" style={{ flex: 1 }} onClick={onClose}>Cancel</button>
          <button className="btno" style={{ flex: 2 }} onClick={save}>{g.id ? 'Save' : 'Add goal'}</button>
        </div>
      </div>
    </div>
  )
}
