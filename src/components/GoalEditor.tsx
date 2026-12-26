import { useEffect, useRef, useState } from 'react'
import { suggestPlan } from '../lib/suggest'
import { useData, type Goal } from '../lib/data'
import { useHoldCelebrations, useUi } from '../lib/ui'
import { useBackdrop } from '../lib/backdrop'
import { currentOf, isOver, milestonesOf, monthName, openMonth, type Row } from '../lib/milestones'
import { Trash } from './Icons'

const AREAS = ['Career', 'Health', 'Finance', 'Learning', 'Creative', 'Wellbeing', 'Spirituality', 'Relationships', 'Home', 'Life']

export default function GoalEditor({ goal, onClose }: { goal: Partial<Goal>; onClose: () => void }) {
  const d = useData()
  const { say } = useUi()
  useHoldCelebrations()
  const [g, setG] = useState(goal)
  const [variant, setVariant] = useState(0)
  const [before, setBefore] = useState<Partial<Goal> | null>(null) // the plan as it was before "Suggest", for Undo
  const mine = useRef(new Set<string>()) // parts of the plan typed or picked by hand; suggestions never replace these
  const set = <K extends keyof Goal>(k: K, v: Goal[K]) => setG((x) => ({ ...x, [k]: v }))
  const mark = (part: string, v: string) => { if (v.trim()) mine.current.add(part); else mine.current.delete(part) }
  const edit = (k: 'area' | 'week_focus', v: string) => { mark(k, v); set(k, v) }
  const [rows, setRows] = useState<Row[]>(() => {
    const ms = goal.id ? milestonesOf(goal as Goal).filter((m) => !m.reached_at) : []
    return ms.length ? ms.map((m) => ({ title: m.title, was: m.title, picked: goal.someday ? m.title === goal.month_focus : !!m.month })) : [{ title: '', picked: true }]
  })
  const [touched, setTouched] = useState(false)
  const setRow = (i: number, v: string) => { setTouched(true); if (rows[i].picked) mark('month_focus', v); setRows((x) => x.map((r, j) => (j === i ? { ...r, title: v } : r))) }
  const pickRow = (i: number) => { setTouched(true); mark('month_focus', rows[i].title); setRows((x) => x.map((r, j) => ({ ...r, picked: j === i }))) }
  const dropRow = (i: number) => { setTouched(true); if (rows[i].picked) mine.current.delete('month_focus'); setRows((x) => x.filter((_, j) => j !== i)) }
  const steps = g.steps || []
  const colour = goal.id && !goal.someday ? d.colourOf(goal.id).light : undefined
  const editStep = (i: number, v: string) => { mark(`step${i}`, v); set('steps', steps.map((x, j) => (j === i ? v : x))) }
  // Fills in a plan around whatever they wrote themselves.
  const fill = (p: Partial<Goal>) => {
    const kept = new Set(mine.current)
    // A suggested milestone only ever goes on the picked line, or on a new one if none is picked.
    if (!kept.has('month_focus') && p.month_focus !== undefined) setRows((x) => (x.some((r) => r.picked) ? x.map((r) => (r.picked ? { ...r, title: p.month_focus! } : r)) : [{ title: p.month_focus!, picked: true }, ...x]))
    setG((x) => {
      const old = x.steps || [], next = p.steps || []
      return {
        ...x,
        area: kept.has('area') ? x.area : p.area,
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
  const again = () => { const v = variant + 1; setVariant(v); setBefore({ ...g, month_focus: rows.find((r) => r.picked)?.title ?? '' }); suggest(v); say('Here’s another idea. Anything you typed yourself stays.') }
  const undo = () => { if (before) fill(before); setBefore(null) }
  const backdrop = useBackdrop(() => { if (g === goal && !touched) onClose(); else say('Your changes are still here. Save or cancel to close.') })
  // The month the picked one is for.
  const ms = goal.id && !goal.someday ? milestonesOf(goal as Goal) : []
  const cur = currentOf(ms)
  const month = cur && !isOver(cur) ? cur.month : openMonth(ms)
  const save = async () => {
    const title = (g.title || '').trim(); if (!title) { say('Give your goal a name first.'); return }
    const where = await d.saveGoal({ ...g, title, steps: steps.map((s) => s.trim()).filter(Boolean) }, rows)
    if (!where) { say('Could not save that goal. Try again?'); return }
    say(g.id ? 'Goal updated.' : where === 'someday' ? 'Saved to your Someday list.' : 'Goal added. Try the slice helper on it.'); onClose()
  }
  return (
    <div className="overlay" {...backdrop}>
      <div role="dialog" aria-modal="true" aria-label={g.id ? 'Edit goal' : 'Add a goal'} className="card modal">
        <h2 className="h title">{g.id ? 'Edit goal' : 'Add a yearly goal'}</h2>
        <label htmlFor="gt" className="sub">What do you want to be true by the end of the year?</label>
        <input id="gt" className="field" value={g.title || ''} onChange={(e) => set('title', e.target.value)} placeholder="e.g. Save £5,000 for a sabbatical" maxLength={200} autoFocus />
        {!g.id && (<>
          <div className="eyebrow">When</div>
          <div className="row wrap" style={{ gap: 8 }}>
            <button type="button" className={`chip ${g.someday ? '' : 'on'}`} aria-pressed={!g.someday} disabled={d.goalsFull} onClick={() => set('someday', false)}>Start now</button>
            <button type="button" className={`chip ${g.someday ? 'on' : ''}`} aria-pressed={!!g.someday} onClick={() => set('someday', true)}>Someday</button>
          </div>
          {(d.goalsFull || g.someday) && <div className="sub">{d.goalsFull ? `You have ${d.activeCount} active goals, so this one will wait on your Someday list. You can swap it in whenever you like.` : 'It will wait on your Someday list until you start it.'}</div>}
        </>)}
        {(g.title || '').trim().length >= 3 && (
          <div className="soft-box row wrap between" style={{ gap: 8 }}>
            <span className="s strong">{g.id ? 'Want fresh ideas for this goal?' : 'We’ve suggested a plan below. Tweak anything.'}</span>
            <div className="row" style={{ gap: 12 }}>
              {before && <button type="button" className="btn-link" onClick={undo}>Undo</button>}
              <button type="button" className="btnw" onClick={again}>{g.id ? 'Suggest a plan' : 'Suggest again'}</button>
            </div>
          </div>
        )}
        <div className="eyebrow">Category</div>
        <div className="row wrap" style={{ gap: 8 }}>{AREAS.map((a) => <button key={a} type="button" className={`chip ${g.area === a ? 'on' : ''}`} style={g.area === a && colour ? { background: colour, color: 'var(--ink)' } : undefined} aria-pressed={g.area === a} onClick={() => edit('area', a)}>{a}</button>)}</div>
        <div className="col" style={{ gap: 8 }} role="group" aria-labelledby="gm-h">
          <div>
            <div id="gm-h" className="sub">Mini milestones <span style={{ fontWeight: 500 }}>(optional)</span></div>
            <div className="sub" style={{ fontSize: 'var(--fs-xs)' }}>{g.someday ? 'Stops along the way. Tap the circle by the one to start with.' : `Stops along the way. Tap the circle by the one for ${monthName(month)}.`}</div>
          </div>
          {rows.map((r, i) => (
            <div key={i} className="row" style={{ gap: 6 }}>
              <button type="button" className={`dot ${r.picked ? 'on' : ''}`} aria-pressed={r.picked} aria-label={g.someday ? `Start with milestone ${i + 1}` : `Milestone ${i + 1} for ${monthName(month)}`} onClick={() => pickRow(i)}><i /></button>
              <input aria-label={`Milestone ${i + 1}`} className="field" value={r.title} onChange={(e) => setRow(i, e.target.value)} placeholder={['e.g. Save the first £500', 'e.g. Reach £1,000', 'e.g. Reach £2,500'][i] || 'Another stop on the way'} maxLength={200} />
              {rows.length > 1 && <button type="button" className="icon-btn" aria-label={`Remove milestone ${i + 1}`} onClick={() => dropRow(i)}><Trash size={16} /></button>}
            </div>
          ))}
          <button type="button" className="btn-link" style={{ alignSelf: 'flex-start' }} onClick={() => setRows((x) => [...x, { title: '', picked: x.length === 0 }])}>+ Add a mini milestone</button>
        </div>
        <label htmlFor="gw" className="sub">This week's focus</label>
        <input id="gw" className="field" value={g.week_focus || ''} onChange={(e) => edit('week_focus', e.target.value)} placeholder="e.g. Review recurring subscriptions" maxLength={200} />
        <div className="sub">Slices: what’s the next small step?</div>
        {steps.map((s, i) => <input key={i} aria-label={`Slice ${i + 1}`} className="field" value={s} onChange={(e) => editStep(i, e.target.value)} placeholder={['e.g. Export last month of transactions', 'e.g. Cancel one unused subscription', 'e.g. Set up a savings transfer'][i] || 'Another small step'} maxLength={200} />)}
        <button type="button" className="btn-link" style={{ alignSelf: 'flex-start' }} onClick={() => set('steps', [...steps, ''])}>+ Add another slice</button>
        {g.id && <div className="sub">Progress moves by itself when you reach a milestone.</div>}
        <div className="row" style={{ marginTop: 6 }}>
          {g.id && <button className="btnl" onClick={async () => { await d.deleteGoal(g.id!); say('Goal removed.'); onClose() }}>Remove</button>}
          <button className="btnl" style={{ flex: 1 }} onClick={onClose}>Cancel</button>
          <button className="btno" style={{ flex: 2 }} onClick={save}>{g.id ? 'Save' : g.someday ? 'Save for Someday' : 'Add goal'}</button>
        </div>
      </div>
    </div>
  )
}
