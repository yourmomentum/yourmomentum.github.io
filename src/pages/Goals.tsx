import { useEffect, useRef, useState } from 'react'
import { suggestPlan } from '../lib/suggest'
import { MAX_ACTIVE, useData, type Goal } from '../lib/data'
import { useHoldCelebrations, useUi } from '../lib/ui'
import { useBackdrop } from '../lib/backdrop'
import RequireLogin from '../components/RequireLogin'
import AchievedList from '../components/AchievedList'
import { Check } from '../components/Icons'
import SomedayList from '../components/SomedayList'
import WhatNext from '../components/WhatNext'
import { MilestoneCard, MilestoneList, MilestonePicker, type Pick } from '../components/Milestones'
import { currentOf, isOver, milestonesOf, monthName, openMonth, thisMonth } from '../lib/milestones'

const AREAS = ['Career', 'Health', 'Finance', 'Learning', 'Creative', 'Wellbeing', 'Spirituality', 'Relationships', 'Home', 'Life']
type View = 'Yearly' | 'Monthly' | 'Micro-tasks'

export default function Goals() { return <RequireLogin what="goals"><GoalsInner /></RequireLogin> }

function GoalsInner() {
  const d = useData()
  const { say } = useUi()
  const [view, setView] = useState<View>('Yearly')
  const [sliced, setSliced] = useState<Record<string, boolean>>({})
  const [editing, setEditing] = useState<Partial<Goal> | null>(null)
  const [next, setNext] = useState(false)
  const [listId, setListId] = useState<string | null>(null)
  const [picking, setPicking] = useState<{ id: string; pick: Pick } | null>(null)
  const listed = d.activeGoals.find((g) => g.id === listId)
  const picked = d.activeGoals.find((g) => g.id === picking?.id)
  const [finishing, setFinishing] = useState<string | null>(null)
  const finish = async (g: Goal) => { setFinishing(g.id); await d.finishGoal(g.id, () => setNext(true)); setFinishing(null) }

  const blank = (): Partial<Goal> => ({ area: 'Career', title: '', pct: 0, month_focus: '', week_focus: '', steps: ['', '', ''], someday: d.goalsFull })
  const edit = (g: Goal) => setEditing({ ...g, steps: [...g.steps, '', '', ''].slice(0, Math.max(3, g.steps.length + 1)) })
  const addedToday = (g: Goal, step: string) => [...d.todayTasks, ...d.laterTasks].some((t) => t.goal_id === g.id && t.label === step)

  return (
    <main className="page">
      <div className="page-head">
        <div><h1 className="h">Goals</h1><div className="sub" style={{ fontSize: 'var(--fs-md)' }}>{view === 'Monthly' ? 'One small milestone for each goal, each month.' : 'Zoom out for yearly clarity, or zoom in to 20-minute steps.'}</div>{d.activeCount > 0 && <div className="sub" style={{ fontWeight: 700, marginTop: 4 }}>{d.activeCount > MAX_ACTIVE ? `${d.activeCount} active goals` : `${d.activeCount} of ${MAX_ACTIVE} active goals`}</div>}</div>
        <div className="row wrap">
          <div className="seg">{(['Yearly', 'Monthly', 'Micro-tasks'] as View[]).map((v) => <button key={v} className={v === view ? 'on' : ''} onClick={() => setView(v)}>{v}</button>)}</div>
          <button className="btno round" onClick={() => setEditing(blank())}>+ Add goal</button>
        </div>
      </div>
      {!d.loading && d.goals.length === 0 && d.somedayGoals.length === 0 && (
        <div className="card empty" style={{ padding: 40 }}>
          <h2 className="h" style={{ fontSize: 'var(--fs-lg)', color: '#2A1D14' }}>What do you want to be true by the end of the year?</h2>
          <p>Add one to three goals. We'll help you turn each into a small milestone for this month and 20-minute slices.</p>
          <button className="btno" onClick={() => setEditing(blank())}>Add my first goal</button>
        </div>
      )}
      {!d.loading && d.activeCount === 0 && d.goals.length + d.somedayGoals.length > 0 && (
        <div className="card empty" style={{ padding: 32 }}>
          <h2 className="h" style={{ fontSize: 'var(--fs-lg)', color: '#2A1D14' }}>No active goals right now.</h2>
          <p>Enjoy the space, or start something new whenever you’re ready.</p>
        </div>
      )}
      <div className="grid-cards">
        {d.activeGoals.map((g) => {
          const steps = g.steps.filter(Boolean)
          const cur = currentOf(milestonesOf(g))
          const over = view === 'Yearly' && isOver(cur)
          const lvl = view === 'Yearly' ? [over ? `How did ${monthName(cur!.month)} go?` : milestoneLabel(cur?.month), cur?.title || 'Not set yet. Choose one under Monthly.'] : ['Next 20-minute slice', steps.find((s) => !addedToday(g, s)) || steps[0] || 'Add slices with Edit.']
          const open = sliced[g.id] || view === 'Micro-tasks'
          const slices = open && steps.length > 0 && (
            <div className="col" style={{ gap: 8 }}>
              {steps.map((s) => {
                const a = addedToday(g, s)
                return (
                  <div key={s} className="row between" style={{ borderTop: '1px solid #F3E6D9', paddingTop: 8 }}>
                    <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 600 }}>{s}</span>
                    <button className={`pill ${a ? 'on' : ''}`} disabled={a} onClick={async () => { const w = await d.addTask(s, { goal_id: g.id, mins: 20 }); if (w) say(w === 'today' ? 'Added to today\u2019s list.' : 'Your Top 3 is full, so it\u2019s on your Later shelf.') }}>{a ? 'Added' : 'Add to today'}</button>
                  </div>
                )
              })}
            </div>
          )
          const helper = (
            <div className="row" style={{ marginTop: 'auto' }}>
              {view !== 'Micro-tasks' && <button className="btnl grow" onClick={() => setSliced((x) => ({ ...x, [g.id]: !x[g.id] }))}>{sliced[g.id] ? 'Hide slices' : '20-min slice helper'}</button>}
              <button className="btnl plain" onClick={() => edit(g)}>Edit</button>
            </div>
          )
          if (view === 'Monthly') return <MilestoneCard key={g.id} goal={g} onPick={(pick) => setPicking({ id: g.id, pick })} onList={() => setListId(g.id)}>{slices}{helper}</MilestoneCard>
          return (
            <article key={g.id} className="card col" style={{ gap: 14 }}>
              <div className="row between"><span style={{ fontSize: 'var(--fs-sm)', fontWeight: 600, background: '#FBF4EC', border: '1px solid #F1E4D6', borderRadius: 99, padding: '4px 12px' }}>{g.area}</span><span style={{ fontSize: 'var(--fs-md)', fontWeight: 800, color: '#B9481A' }}>{g.pct}%</span></div>
              <h2 className="h" style={{ fontSize: 'var(--fs-lg)', lineHeight: 1.2 }}>{g.title}</h2>
              <div className="bar" role="progressbar" aria-valuenow={g.pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${g.title} progress`}><div style={{ width: `${Math.max(g.pct, 3)}%` }} /></div>
              <div className="soft-box" style={{ padding: 14 }}><div className="eyebrow" style={{ fontSize: 'var(--fs-xs)' }}>{lvl[0]}</div><div style={{ fontSize: 'var(--fs-md)', fontWeight: 700, marginTop: 4 }}>{lvl[1]}</div>{over && <button className="pill" style={{ marginTop: 10 }} onClick={() => setView('Monthly')}>Take a look</button>}</div>
              {slices}
              {helper}
              <button className="btnl btn-done" disabled={finishing === g.id} aria-label={`Mark "${g.title}" as complete`} onClick={() => finish(g)}><Check size={16} color="currentColor" />Mark as complete</button>
              <button className="btn-link quiet" style={{ alignSelf: 'flex-start', margin: '-6px 0' }} aria-label={`Move "${g.title}" to Someday`} onClick={async () => { if (await d.parkGoal(g.id)) say('Moved to Someday. Its progress is safe.') }}>Move to Someday</button>
            </article>
          )
        })}
      </div>
      <div className="goal-lists"><SomedayList onEdit={edit} /><AchievedList /></div>
      {listed && <MilestoneList goal={listed} onClose={() => setListId(null)} onPick={(pick) => { setListId(null); setPicking({ id: listed.id, pick }) }} />}
      {picking && picked && <MilestonePicker key={`${picking.id}-${picking.pick}`} goal={picked} pick={picking.pick} onClose={() => setPicking(null)} />}
      {next && <WhatNext onClose={() => setNext(false)} />}
      {editing && <GoalEditor goal={editing} onClose={() => setEditing(null)} />}
    </main>
  )
}

const milestoneLabel = (month = thisMonth()) => (month > thisMonth() ? 'Next month\u2019s milestone' : month < thisMonth() ? `${monthName(month)}\u2019s milestone` : 'This month\u2019s milestone')

function GoalEditor({ goal, onClose }: { goal: Partial<Goal>; onClose: () => void }) {
  const d = useData()
  const { say } = useUi()
  useHoldCelebrations()
  const [g, setG] = useState(goal)
  const [variant, setVariant] = useState(0)
  const [before, setBefore] = useState<Partial<Goal> | null>(null) // the plan as it was before "Suggest", for Undo
  const mine = useRef(new Set<string>()) // parts of the plan typed or picked by hand; suggestions never replace these
  const set = <K extends keyof Goal>(k: K, v: Goal[K]) => setG((x) => ({ ...x, [k]: v }))
  const mark = (part: string, v: string) => { if (v.trim()) mine.current.add(part); else mine.current.delete(part) }
  const edit = (k: 'area' | 'month_focus' | 'week_focus', v: string) => { mark(k, v); set(k, v) }
  const steps = g.steps || []
  const editStep = (i: number, v: string) => { mark(`step${i}`, v); set('steps', steps.map((x, j) => (j === i ? v : x))) }
  // Fills in a plan around whatever they wrote themselves.
  const fill = (p: Partial<Goal>) => {
    const kept = new Set(mine.current)
    setG((x) => {
      const old = x.steps || [], next = p.steps || []
      return {
        ...x,
        area: kept.has('area') ? x.area : p.area,
        month_focus: kept.has('month_focus') ? x.month_focus : p.month_focus,
        week_focus: kept.has('week_focus') ? x.week_focus : p.week_focus,
        steps: Array.from({ length: Math.max(old.length, next.length) }, (_, i) => (kept.has(`step${i}`) ? old[i] : next[i] ?? old[i])),
      }
    })
  }
  const suggest = (v: number) => {
    const t = (g.title || '').trim(); if (t.length < 3) return
    const p = suggestPlan(t, v)
    fill({ area: p.area, month_focus: p.month, week_focus: p.week, steps: p.steps })
  }
  // Suggest a plan as they type the goal (new goals only, until they edit the plan).
  useEffect(() => {
    if (goal.id) return
    const id = setTimeout(() => { if (mine.current.size === 0) { suggest(variant); setBefore(null) } }, 500)
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [g.title])
  const again = () => { const v = variant + 1; setVariant(v); setBefore(g); suggest(v); say('Here’s another idea. Anything you typed yourself stays.') }
  const undo = () => { if (before) fill(before); setBefore(null) }
  const backdrop = useBackdrop(() => { if (g === goal) onClose(); else say('Your changes are still here. Save or cancel to close.') })
  // The month this milestone is for. None when someone is already a month ahead, so there's nothing to write.
  const ms = goal.id && !goal.someday ? milestonesOf(goal as Goal) : []
  const month = currentOf(ms)?.month ?? openMonth(ms)
  const save = async () => {
    const title = (g.title || '').trim(); if (!title) { say('Give your goal a name first.'); return }
    const where = await d.saveGoal({ ...g, title, steps: steps.map((s) => s.trim()).filter(Boolean) })
    if (!where) { say('Could not save that goal. Try again?'); return }
    say(g.id ? 'Goal updated.' : where === 'someday' ? 'Saved to your Someday list.' : 'Goal added. Try the 20-min slice helper on it.'); onClose()
  }
  return (
    <div className="overlay" {...backdrop}>
      <div role="dialog" aria-modal="true" aria-label={g.id ? 'Edit goal' : 'Add a goal'} className="card modal">
        <h2 className="h" style={{ fontSize: 'var(--fs-xl)' }}>{g.id ? 'Edit goal' : 'Add a yearly goal'}</h2>
        <label htmlFor="gt" className="sub">What do you want to be true by the end of the year?</label>
        <input id="gt" className="field" value={g.title || ''} onChange={(e) => set('title', e.target.value)} placeholder="e.g. Save £5,000 for a sabbatical" maxLength={200} autoFocus />
        {!g.id && (<>
          <div className="eyebrow">When</div>
          <div className="row wrap" style={{ gap: 8 }}>
            <button type="button" className={`chip ${g.someday ? '' : 'on'}`} aria-pressed={!g.someday} disabled={d.goalsFull} onClick={() => set('someday', false)}>Start now</button>
            <button type="button" className={`chip ${g.someday ? 'on' : ''}`} aria-pressed={!!g.someday} onClick={() => set('someday', true)}>Someday</button>
          </div>
          {(d.goalsFull || g.someday) && <div className="sub" style={{ fontSize: 'var(--fs-sm)' }}>{d.goalsFull ? `You have ${d.activeCount} active goals, so this one will wait on your Someday list. You can swap it in whenever you like.` : 'It will wait on your Someday list until you start it.'}</div>}
        </>)}
        {(g.title || '').trim().length >= 3 && (
          <div className="row wrap between" style={{ background: '#FFF6EE', border: '1px solid #F6D2B6', borderRadius: 14, padding: '10px 14px', gap: 8 }}>
            <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: '#8F3712' }}>{g.id ? 'Want fresh ideas for this goal?' : 'We’ve suggested a plan below. Tweak anything.'}</span>
            <div className="row" style={{ gap: 12 }}>
              {before && <button type="button" className="btn-link" onClick={undo}>Undo</button>}
              <button type="button" className="pill" onClick={again}>✨ {g.id ? 'Suggest a plan' : 'Suggest again'}</button>
            </div>
          </div>
        )}
        <div className="eyebrow">Area</div>
        <div className="row wrap" style={{ gap: 8 }}>{AREAS.map((a) => <button key={a} type="button" className={`chip ${g.area === a ? 'on' : ''}`} onClick={() => edit('area', a)}>{a}</button>)}</div>
        {month && (<>
          <label htmlFor="gm" className="sub">{g.someday ? 'First milestone, small enough for one month' : milestoneLabel(month)}</label>
          <input id="gm" className="field" value={g.month_focus || ''} onChange={(e) => edit('month_focus', e.target.value)} placeholder="e.g. Reconcile December spending" maxLength={200} />
        </>)}
        <label htmlFor="gw" className="sub">This week's focus</label>
        <input id="gw" className="field" value={g.week_focus || ''} onChange={(e) => edit('week_focus', e.target.value)} placeholder="e.g. Review recurring subscriptions" maxLength={200} />
        <div className="sub">20-minute slices (small steps you could do today)</div>
        {steps.map((s, i) => <input key={i} aria-label={`Slice ${i + 1}`} className="field" value={s} onChange={(e) => editStep(i, e.target.value)} placeholder={['e.g. Export last month of transactions', 'e.g. Cancel one unused subscription', 'e.g. Set up a savings transfer'][i] || 'Another small step'} maxLength={200} />)}
        <button type="button" className="btn-link" style={{ alignSelf: 'flex-start' }} onClick={() => set('steps', [...steps, ''])}>+ Add another slice</button>
        {g.id && !g.someday && (<>
          <label htmlFor="gp" className="sub">Progress: <b>{g.pct}%</b></label>
          <div className="sub" style={{ fontSize: 'var(--fs-sm)' }}>Each finished task adds 1%. Slide it if you're further along. When it's done, use Mark as complete.</div>
          <input id="gp" type="range" min={0} max={99} step={1} value={g.pct || 0} onChange={(e) => set('pct', Number(e.target.value))} style={{ accentColor: '#C9531C' }} />
        </>)}
        <div className="row" style={{ marginTop: 6 }}>
          {g.id && <button className="btnl plain" onClick={async () => { await d.deleteGoal(g.id!); say('Goal removed.'); onClose() }}>Remove</button>}
          <button className="btnl" style={{ flex: 1 }} onClick={onClose}>Cancel</button>
          <button className="btno" style={{ flex: 2 }} onClick={save}>{g.id ? 'Save' : g.someday ? 'Save for Someday' : 'Add goal'}</button>
        </div>
      </div>
    </div>
  )
}
