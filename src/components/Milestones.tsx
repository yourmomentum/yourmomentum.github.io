import { useState, type ReactNode } from 'react'
import { useData, type Goal } from '../lib/data'
import { addMonths, currentOf, isOver, milestonesOf, monthName, nextIdeas, openMonth, plannedOf, reachedOf, smallerIdeas, startMonth, thisMonth } from '../lib/milestones'
import { useHoldCelebrations, useUi } from '../lib/ui'
import { Check, Chevron } from './Icons'
import Modal from './Modal'

/** smaller: the month ended first, so pick something that fits. next: choose or change the one that comes next. */
export type Pick = 'smaller' | 'next'

/** A goal in the Monthly tab: one milestone, with this week's focus inside it. */
export function MilestoneCard({ goal: g, onPick, onList, children }: { goal: Goal; onPick: (p: Pick) => void; onList: () => void; children: ReactNode }) {
  const d = useData()
  const [busy, setBusy] = useState(false)
  const ms = milestonesOf(g), cur = currentOf(ms), done = reachedOf(ms), over = isOver(cur)
  const last = done[done.length - 1], open = openMonth(ms)
  const reached = async () => { setBusy(true); await d.reachMilestone(g.id, () => onPick('next')); setBusy(false) }
  const tasks = over ? d.tasks.filter((t) => t.goal_id === g.id && t.done_at && inMonth(t.done_at, cur!.month)).length : 0

  return (
    <article className="card col" style={{ gap: 14 }}>
      <div>
        <div className="row between" style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: '#6E6054' }}><span style={{ minWidth: 0, overflowWrap: 'anywhere' }}>{g.title}</span><span style={{ fontWeight: 800, color: '#B9481A' }}>{g.pct}%</span></div>
        <div className="bar" style={{ height: 7, marginTop: 8 }} role="progressbar" aria-valuenow={g.pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${g.title} progress`}><div style={{ width: `${Math.max(g.pct, 3)}%` }} /></div>
      </div>
      <div className="milestone-box">
        <div className="eyebrow">{over ? `How did ${monthName(cur!.month)} go?` : `${monthName(cur?.month ?? open ?? addMonths(thisMonth(), 2))} milestone`}</div>
        <h2 className="h">{cur?.title ?? (open ? 'Not chosen yet' : 'You’re ahead')}</h2>
        <p>{over ? (tasks ? `${tasks} ${tasks === 1 ? 'task' : 'tasks'} done in ${monthName(cur!.month)}. ${tasks === 1 ? 'It counts.' : 'They all count.'}` : 'If it was too big, a smaller step keeps you moving.')
          : cur ? <><b>This week:</b> {g.week_focus || 'not set yet. Tap Edit.'}</>
          : open ? 'One small step you could finish in a month.' : `Enjoy it. You can choose this one from ${monthName(addMonths(thisMonth(), 1))}.`}</p>
      </div>
      {over ? (<>
        <button className="btnl btn-done" disabled={busy} onClick={reached}><Check size={16} color="currentColor" />I reached it</button>
        <button className="btno" onClick={() => onPick('smaller')}>Make it smaller for {monthName(startMonth())}</button>
      </>) : (<>
        {children}
        {cur ? <button className="btnl btn-done" disabled={busy} aria-label={`Milestone reached: ${cur.title}`} onClick={reached}><Check size={16} color="currentColor" />Milestone reached</button>
          : open && <button className="btno" onClick={() => onPick('next')}>Choose a milestone</button>}
      </>)}
      {(cur || last) && (
        <button className="milestone-row" aria-haspopup="dialog" onClick={onList}>
          {last ? <><Check size={18} color="#1E7A4D" /><b>{monthName(last.month)}: {last.title}</b><span>{done.length} reached</span></> : <b>See what’s next</b>}
          <Chevron />
        </button>
      )}
    </article>
  )
}

const inMonth = (iso: string, m: string) => { const x = new Date(iso); return x.getFullYear() === Number(m.slice(0, 4)) && x.getMonth() + 1 === Number(m.slice(5)) }

/** Every milestone reached, the current one and the next. Nothing further ahead, on purpose. */
export function MilestoneList({ goal: g, onClose, onPick }: { goal: Goal; onClose: () => void; onPick: (p: Pick) => void }) {
  const ms = milestonesOf(g), cur = currentOf(ms), planned = plannedOf(ms)
  const nextMonth = isOver(cur) ? null : planned?.month ?? openMonth(ms) // after a month ends, sort that one out first
  const year = thisMonth().slice(0, 4)
  const name = (m: string) => monthName(m) + (m.slice(0, 4) === year ? '' : ` ${m.slice(0, 4)}`)
  return (
    <Modal label={`Milestones for ${g.title}`} onClose={onClose} head={<>
      <div className="sub" style={{ fontWeight: 700 }}>Milestones</div>
      <h2 className="h" style={{ fontSize: 'var(--fs-xl)', lineHeight: 1.15, overflowWrap: 'anywhere' }}>{g.title}</h2>
    </>}>
      <ol className="milestones">
        {reachedOf(ms).map((m) => <li key={m.month}><i className="done"><Check size={16} color="#1E7A4D" /></i><div><span>{name(m.month)}, reached</span><b>{m.title}</b></div></li>)}
        {cur && <li className="now"><i /><div><span>{name(cur.month)}{cur.month === thisMonth() ? ', this month' : ''}</span><b>{cur.title}</b></div></li>}
        {nextMonth && <li className="next"><i /><div><span>{name(nextMonth)}, up next</span><b>{planned?.title ?? 'Not chosen yet'}</b></div><button className="btnl plain" onClick={() => onPick('next')}>{planned ? 'Change' : 'Choose'}</button></li>}
      </ol>
      <div className="sub">That’s far enough ahead. We’ll suggest the one after when you get there.</div>
    </Modal>
  )
}

export function MilestonePicker({ goal: g, pick, onClose }: { goal: Goal; pick: Pick; onClose: () => void }) {
  const d = useData()
  const { say } = useUi()
  useHoldCelebrations()
  const ms = milestonesOf(g), cur = currentOf(ms)
  const smaller = pick === 'smaller' && !!cur
  const planned = cur ? plannedOf(ms) : undefined
  const month = smaller ? startMonth() : planned?.month ?? openMonth(ms) ?? startMonth()
  const [ideas] = useState(() => (smaller ? smallerIdeas(cur.title, g.week_focus, g.steps) : nextIdeas(g.title, ms)))
  const [choice, setChoice] = useState(ideas[0] ?? '')
  const [own, setOwn] = useState(planned && !smaller ? planned.title : '')
  const [typed, setTyped] = useState(false)
  const [busy, setBusy] = useState(false)
  const title = (own.trim() || choice).trim()
  const save = async () => {
    if (!title) { say('Write a small step first.'); return }
    setBusy(true)
    const ok = await d.nameMilestone(g.id, smaller ? 'current' : 'next', title)
    setBusy(false)
    if (ok) { say(smaller ? `Smaller and doable. ${monthName(month)} is a fresh start.` : `${monthName(month)}’s milestone is set.`); onClose() }
  }
  const outside = () => { if (typed && own.trim()) say('Your milestone is still here. Save it or close to leave.'); else onClose() }
  return (
    <Modal label={smaller ? 'Make it smaller' : `Choose ${monthName(month)}’s milestone`} onClose={onClose} onOutside={outside}
      head={<h2 className="h" style={{ fontSize: 'var(--fs-xl)', lineHeight: 1.15 }}>{smaller ? `What would fit in ${monthName(month)}?` : `${monthName(month)}’s milestone`}</h2>}>
      <div className="sub">{smaller ? <>{monthName(cur.month)} was “{cur.title}”. {ideas.length ? 'Pick a smaller step, or write your own.' : 'What’s a smaller step?'}</> : 'Keep it small enough to finish in one month.'}</div>
      {ideas.length > 0 && <div className="col" style={{ gap: 10 }}>
        {ideas.map((x) => { const on = !own.trim() && choice === x; return <button key={x} type="button" className={`idea ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => { setChoice(x); setOwn('') }}>{x}</button> })}
      </div>}
      <label htmlFor="ms-own" className="sub" style={{ marginBottom: -8 }}>{ideas.length ? 'Or your own' : 'Your milestone'}</label>
      <input id="ms-own" className="field" value={own} maxLength={200} placeholder={smaller ? 'e.g. The first half of it' : 'e.g. Finish the first chapter'} onChange={(e) => { setTyped(true); setOwn(e.target.value) }} onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing && !busy) save() }} />
      <button className="btno" disabled={busy} onClick={save}>Use this for {monthName(month)}</button>
    </Modal>
  )
}
