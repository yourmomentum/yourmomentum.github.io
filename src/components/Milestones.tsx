import { useState, type ReactNode } from 'react'
import { useData, type Goal } from '../lib/data'
import { currentOf, isOver, milestonesOf, monthName, nextIdeas, openMonth, reachedOf, smallerIdeas, thisMonth, waitingOf, type Milestone } from '../lib/milestones'
import { useHoldCelebrations, useUi } from '../lib/ui'
import { Check, Chevron } from './Icons'
import Modal from './Modal'
import { Figure, Flag, stepsText, StopBar, Trail } from './ProgressTrail'
import { useOnList } from './Slices'

/** smaller: the month ended first, so pick something that fits. next: choose the month's milestone, from the list or a new one. */
export type Pick = 'smaller' | 'next'

/** A goal in the Monthly tab: one milestone, with this week's focus inside it. */
export function MilestoneCard({ goal: g, onPick, onList, children }: { goal: Goal; onPick: (p: Pick) => void; onList: () => void; children: ReactNode }) {
  const d = useData()
  const isOn = useOnList()
  const { light, deep } = d.colourOf(g.id)
  const steps = g.steps.filter(Boolean)
  const nextStep = steps.find((s) => !isOn(g, s)) ?? (steps.length ? 'all your slices are on your list.' : 'tap Edit to add a small step.')
  const [busy, setBusy] = useState(false)
  const ms = milestonesOf(g), cur = currentOf(ms), done = reachedOf(ms), over = isOver(cur)
  const last = done[done.length - 1], open = openMonth(ms), left = waitingOf(ms).length
  const reached = async () => { if (!cur) return; setBusy(true); await d.reachMilestone(g.id, cur.title, () => onPick('next')); setBusy(false) }
  const tasks = over ? d.tasks.filter((t) => t.goal_id === g.id && t.done_at && inMonth(t.done_at, cur!.month)).length : 0

  return (
    <article className="card col">
      <div>
        <div className="row between"><h3 className="h" style={{ minWidth: 0, overflowWrap: 'anywhere' }}>{g.title}</h3>{(ms.length > 0 || g.pct > 0) && <b>{g.pct}%</b>}</div>
        <div className="sub" style={{ margin: '1px 0 8px' }}>{g.area}, {stepsText(d.goalSteps[g.id] ?? 0)}</div>
        <StopBar goal={g} colour={deep} />
      </div>
      <div className="milestone-box" style={{ background: light }}>
        <div className="s strong">{over ? `How did ${monthName(cur!.month)} go?` : `${monthName(cur?.month ?? open)} milestone`}</div>
        <h2 className="h">{cur?.title ?? 'Not chosen yet'}</h2>
        <p>{over ? (tasks ? `${tasks} ${tasks === 1 ? 'task' : 'tasks'} done in ${monthName(cur!.month)}. ${tasks === 1 ? 'It counts.' : 'They all count.'}` : 'If it was too big, a smaller step keeps you moving.')
          : cur ? <><b>This week:</b> {g.week_focus || 'not set yet. Tap Edit.'}</>
          : left ? 'Pick one from your list, whenever you’re ready.' : 'One small step you could finish in a month.'}</p>
        <p style={{ marginTop: 4 }}><b>Next:</b> {nextStep}</p>
      </div>
      {over ? (<>
        <button className="btn-done" style={{ borderColor: deep }} disabled={busy} onClick={reached}><Check size={16} color="currentColor" />I reached it</button>
        <button className="btno" onClick={() => onPick('smaller')}>Make it smaller for {monthName(open)}</button>
      </>) : (<>
        {children}
        {cur ? <button className="btn-done" style={{ borderColor: deep }} disabled={busy} aria-label={`Milestone reached: ${cur.title}`} onClick={reached}><Check size={16} color="currentColor" />Milestone reached</button>
          : <button className="btno" onClick={() => onPick('next')}>Choose a milestone</button>}
      </>)}
      <button className="milestone-row" aria-haspopup="dialog" onClick={onList}>
        {last ? <><Check size={17} /><b>{monthName(last.month)}: {last.title}</b><span>{done.length} of {ms.length}</span></> : <><b>Mini milestones</b><span>{left ? `${left} more` : 'Add some'}</span></>}
        <Chevron />
      </button>
    </article>
  )
}

const inMonth = (iso: string, m: string) => { const x = new Date(iso); return x.getFullYear() === Number(m.slice(0, 4)) && x.getMonth() + 1 === Number(m.slice(5)) }

/** The goal's one list. Any of them can be ticked off now, whether or not it is the one picked for the month. */
export function MilestoneList({ goal: g, onClose, onChoose, onSmaller }: { goal: Goal; onClose: () => void; onChoose: () => void; onSmaller: () => void }) {
  const d = useData()
  const { say } = useUi()
  const { light, deep } = d.colourOf(g.id)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const ms = milestonesOf(g), cur = currentOf(ms), over = isOver(cur), open = cur && !over ? cur.month : openMonth(ms)
  const year = thisMonth().slice(0, 4)
  const name = (m: string) => monthName(m) + (m.slice(0, 4) === year ? '' : ` ${m.slice(0, 4)}`)
  const run = async (f: () => Promise<unknown>) => { setBusy(true); await f(); setBusy(false) }
  // The month's pick gets a full-screen moment, so the list steps aside for it.
  const tick = (m: Milestone) => run(async () => { if (m === cur) onClose(); await d.reachMilestone(g.id, m.title, onChoose) })
  const add = () => { if (text.trim()) run(async () => { if (await d.addMilestone(g.id, text)) setText('') }) }
  const outside = () => { if (text.trim()) say('Your milestone is still here. Add it or close to leave.'); else onClose() }
  return (
    <Modal label={`Mini milestones for ${g.title}`} onClose={onClose} onOutside={outside} head={<>
      <div className="sub">Mini milestones</div>
      <h2 className="h title">{g.title}</h2>
    </>}>
      <div className="panel col" style={{ gap: 10, background: light }}><Figure goal={g} /><Trail goal={g} /></div>
      <ul className="milestones">
        {[...(cur ? [cur] : []), ...waitingOf(ms)].map((m) => (
          <li key={m.title} className={m === cur ? 'now' : ''} style={m === cur ? { background: light } : undefined}>
            <button className="tick" disabled={busy} aria-label={`Tick off: ${m.title}`} onClick={() => tick(m)}><i style={{ borderColor: m === cur ? undefined : deep }} /></button>
            <div>{m === cur && <span>{over ? `How did ${monthName(m.month)} go?` : `${name(m.month)}’s milestone`}</span>}<b>{m.title}</b></div>
            {m === cur ? over && <button className="btnw" onClick={onSmaller}>Make it smaller</button>
              : !over && <button className="btnl" disabled={busy} aria-label={`Pick for ${monthName(open)}: ${m.title}`} onClick={() => run(() => d.pickMilestone(g.id, m.title))}>Pick for {monthName(open)}</button>}
          </li>
        ))}
        {reachedOf(ms).reverse().map((m) => (
          <li key={`${m.title}-${m.reached_at}`}>
            <button className="tick" disabled={busy} aria-label={`Untick: ${m.title}`} onClick={() => run(() => d.unreachMilestone(g.id, m))}><i style={{ borderColor: deep, background: light }}><Check size={13} /></i></button>
            <div><span>Reached in {name(m.month)}</span><b>{m.title}</b></div>
          </li>
        ))}
        <li><span className="tick" style={{ color: deep }}><Flag /></span><div><b>{g.title}</b><span>The last stop, when you mark the goal complete</span></div></li>
      </ul>
      <div className="row">
        <input aria-label="Add a mini milestone" className="field" value={text} maxLength={200} placeholder="Add a mini milestone" onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing && !busy) add() }} />
        <button className="btnl" disabled={busy || !text.trim()} onClick={add}>Add</button>
      </div>
      <div className="sub">Reached one early? Tick it off and it counts for {monthName(thisMonth())}. Adding more never moves you back. To reword or remove one, use Edit on the goal.</div>
    </Modal>
  )
}

export function MilestonePicker({ goal: g, pick, onClose }: { goal: Goal; pick: Pick; onClose: () => void }) {
  const d = useData()
  const { say } = useUi()
  useHoldCelebrations()
  const ms = milestonesOf(g), cur = currentOf(ms)
  const smaller = pick === 'smaller' && !!cur
  const month = cur && !isOver(cur) ? cur.month : openMonth(ms)
  const waiting = waitingOf(ms).map((m) => m.title)
  const [ideas] = useState(() => (smaller ? smallerIdeas(cur.title, g.week_focus, g.steps) : waiting.length ? waiting : nextIdeas(g.title, ms)))
  const [choice, setChoice] = useState(ideas[0] ?? '')
  const [own, setOwn] = useState('')
  const [typed, setTyped] = useState(false)
  const [busy, setBusy] = useState(false)
  const title = (own.trim() || choice).trim()
  const save = async () => {
    if (!title) { say('Write a small step first.'); return }
    setBusy(true)
    const ok = await d.pickMilestone(g.id, title)
    setBusy(false)
    if (ok) { say(smaller ? `Smaller and doable. ${monthName(month)} is a fresh start.` : `${monthName(month)}’s milestone is set.`); onClose() }
  }
  const outside = () => { if (typed && own.trim()) say('Your milestone is still here. Save it or close to leave.'); else onClose() }
  return (
    <Modal label={smaller ? 'Make it smaller' : `Choose ${monthName(month)}’s milestone`} onClose={onClose} onOutside={outside}
      head={<h2 className="h title">{smaller ? `What would fit in ${monthName(month)}?` : `${monthName(month)}’s milestone`}</h2>}>
      <div className="sub">{smaller ? <>{monthName(cur.month)} was “{cur.title}”. {ideas.length ? 'Pick a smaller step, or write your own.' : 'What’s a smaller step?'} The bigger one stays on your list.</> : waiting.length ? 'Pick one from your list, or add a new one.' : 'Keep it small enough to finish in one month.'}</div>
      {ideas.length > 0 && <div className="col" style={{ gap: 10 }}>
        {ideas.map((x) => { const on = !own.trim() && choice === x; return <button key={x} type="button" className={`idea ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => { setChoice(x); setOwn('') }}>{x}</button> })}
      </div>}
      <label htmlFor="ms-own" className="sub" style={{ marginBottom: -8 }}>{ideas.length ? 'Or your own' : 'Your milestone'}</label>
      <input id="ms-own" className="field" value={own} maxLength={200} placeholder={smaller ? 'e.g. The first half of it' : 'e.g. Finish the first chapter'} onChange={(e) => { setTyped(true); setOwn(e.target.value) }} onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing && !busy) save() }} />
      <button className="btno" disabled={busy} onClick={save}>Use this for {monthName(month)}</button>
    </Modal>
  )
}
