import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react'
import { MAX_ACTIVE, useData, type Goal } from '../lib/data'
import { currentOf, isOver, milestonesOf, monthName, thisMonth, type Milestone } from '../lib/milestones'
import { climb, reachedCount, route, stopCount } from '../lib/progress'
import { Chevron } from './Icons'
import { stepsText } from './ProgressTrail'

type Point = [number, number]
type Dot = { goal: Goal; k: number; x: number; y: number } // k: which stop it is; the last one is the flag
const TALL = [0.84, 1, 0.74, 0.92, 0.8]
const DONE = ['Tap a dot to see the milestone.', 'One done today. Keep climbing.', 'Two done today. Nearly there.', 'All three done. That\u2019s a full win for today.']
const TIP = 250

/** One goal's hill, and where its stops sit on the way up. */
function hill(goal: Goal, i: number, n: number, W: number, H: number, big: boolean) {
  const two = !big && n > 3 // on a phone, four or five goals stand in two rows so each hill stays wide
  const back = two && i % 2 === 1, one = W / n
  const cx = two ? W * (n === 5 ? (i + 1) / 6 : 0.17 + 0.22 * i) : one * (i + 0.5)
  const hw = two ? W * (back ? 0.27 : 0.23) : Math.min(one * 0.74, W * 0.42)
  const top = H - (two ? (back ? [205, 190][i >> 1] : [112, 98, 106][i >> 1]) : (big ? 205 : 140) * TALL[i])
  const lx = cx - hw, from = back ? 0.6 : 0.34 // the lower part of a hill is hidden by its neighbours or its name
  const curve = (a: number, b: number, c: number, d: number, t: number) => a * (1 - t) ** 3 + 3 * b * t * (1 - t) ** 2 + 3 * c * t * t * (1 - t) + d * t ** 3
  const at = (t: number): Point => { const u = from + (1 - from) * t; return [curve(lx, lx + hw * 0.5, cx - hw * 0.42, cx, u), curve(H, H - 6, top, top, u)] }
  const path = (to: number) => Array.from({ length: 21 }, (_, k) => { const [x, y] = at((to * k) / 20); return `${k ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}` }).join('')
  const { stops, here, done } = route(goal), last = stops.length - 1
  const dots: Dot[] = stops.map((t, k) => { const [x, y] = at(t); return k === last ? { goal, k, x: cx + (big ? 6 : 4), y: top - (big ? 24 : 16) } : { goal, k, x, y } })
  // Dots shrink before they touch.
  const gap = Math.min(...dots.slice(0, -1).map((d, k) => (k ? Math.hypot(d.x - dots[k - 1].x, d.y - dots[k - 1].y) : 99)))
  return {
    goal, back, cx, top, dots, done, here: at(here), moved: here > 0, trail: path(1), climbed: path(here), started: stops.length > 1 || goal.pct > 0,
    r: Math.max(3, Math.min(big ? 8 : two ? 5 : 6, gap / 2 - 1.5)),
    shape: `M${lx} ${H}C${lx + hw * 0.5} ${H - 6} ${cx - hw * 0.42} ${top} ${cx} ${top}C${cx + hw * 0.42} ${top} ${cx + hw * 0.5} ${H - 6} ${cx + hw} ${H}z`,
  }
}

function status(g: Goal, m?: Milestone) {
  if (!m) return stopCount(g) > 1 ? `The finish. ${reachedCount(g)} of ${stopCount(g)} stops reached` : 'The finish. Add a first milestone to start climbing'
  if (m.reached_at) return `Reached in ${monthName(m.month)}`
  if (m !== currentOf(milestonesOf(g)) && !m.month) return 'Still to come'
  return isOver(m) ? `Picked for ${monthName(m.month)}` : `${monthName(m.month || thisMonth())}\u2019s milestone`
}

/** Top of the Focus page: each goal is a hill, with its milestones as stops on the way up to the flag. */
export default function Hills({ goals: all, onOpen }: { goals: Goal[]; onOpen: (g: Goal) => void }) {
  const { goalSteps, todayTasks, colourOf } = useData()
  const goals = all.slice(0, MAX_ACTIVE)
  const scene = useRef<HTMLElement>(null)
  const [W, setW] = useState(0)
  const [big, setBig] = useState(true)
  const [tip, setTip] = useState<{ id: string; k: number } | null>(null)
  useLayoutEffect(() => {
    const measure = () => { setW(scene.current!.clientWidth); setBig(window.innerWidth > 760) }
    measure()
    const seen = new ResizeObserver(measure)
    seen.observe(scene.current!)
    return () => seen.disconnect()
  }, [])
  // The label closes on Escape, or a press anywhere else.
  useEffect(() => {
    if (!tip) return
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setTip(null) }
    const press = (e: globalThis.MouseEvent) => { if (!scene.current?.contains(e.target as Node)) setTip(null) }
    document.addEventListener('keydown', key); document.addEventListener('click', press)
    return () => { document.removeEventListener('keydown', key); document.removeEventListener('click', press) }
  }, [tip])

  const n = goals.length, two = !big && n > 3
  const H = big ? 330 : (two ? 320 : 250) + (W < 310 ? 26 : 0)
  const hills = W ? goals.map((g, i) => hill(g, i, n, W, H, big)) : []
  const dots = hills.flatMap((h) => h.dots)
  const on = tip && dots.find((d) => d.goal.id === tip.id && d.k === tip.k)
  const steps = goals.reduce((a, g) => a + (goalSteps[g.id] ?? 0), 0)
  const done = Math.min(3, todayTasks.filter((t) => t.done_at).length)

  // Dots are small, so a press counts for the nearest one. Over a goal's name it has to be closer.
  const near = (e: MouseEvent) => {
    const el = e.target as HTMLElement
    if (!scene.current || el.closest('.tip')) return undefined
    const box = scene.current.getBoundingClientRect(), x = e.clientX - box.left, y = e.clientY - box.top
    const max = el.closest('.names') ? 14 : 30
    return dots.map((d) => ({ d, far: Math.hypot(d.x - x, d.y - y) })).filter((a) => a.far < max).sort((a, b) => a.far - b.far)[0]?.d
  }
  const press = (e: MouseEvent) => {
    if ((e.target as HTMLElement).closest('.tip')) return
    const d = near(e)
    if (d) { e.preventDefault(); e.stopPropagation() }
    setTip(d ? { id: d.goal.id, k: d.k } : null)
  }

  return (
    <div>
      <section ref={scene} className="scene" style={{ height: H }} aria-label="Your goals as hills" onClickCapture={press} onMouseMove={(e) => { scene.current!.style.cursor = near(e) ? 'pointer' : '' }}>
        <svg width={W} height={H} viewBox={`0 0 ${W || 1} ${H}`} aria-hidden="true">
          {[...hills].sort((a, b) => Number(b.back) - Number(a.back)).map((h) => {
            const { light, deep } = colourOf(h.goal.id), pole = big ? 34 : 24
            const picked = on && on.goal.id === h.goal.id ? on : null
            return (
              <g key={h.goal.id}>
                <path d={h.shape} fill={light} />
                <path d={`M${h.cx} ${h.top}v-${pole}`} stroke="#17171F" strokeWidth="2.5" strokeLinecap="round" />
                <path d={`M${h.cx} ${h.top - pole}l${big ? 20 : 14} ${big ? 7 : 5}-${big ? 20 : 14} ${big ? 7 : 5}z`} fill={deep} />
                {h.started && <>
                  <path d={h.trail} stroke="#17171F" strokeWidth="2" strokeDasharray="1 6" strokeLinecap="round" fill="none" />
                  {h.moved && <path d={h.climbed} stroke="#17171F" strokeWidth="3" strokeLinecap="round" fill="none" />}
                  {h.dots.slice(0, -1).map((d) => (
                    <g key={d.k}>
                      <circle cx={d.x} cy={d.y} r={h.r} fill={d.k < h.done ? '#17171F' : '#fff'} stroke="#17171F" strokeWidth="2" />
                      {d.k < h.done && h.r > 5 && <path d={`M${d.x - 3} ${d.y}l2.2 2.4 4-4.6`} stroke="#fff" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />}
                    </g>
                  ))}
                  <circle className="climber" r={h.r + 5} fill="none" stroke={deep} strokeWidth="3" style={{ transform: `translate(${h.here[0]}px, ${h.here[1]}px)` }} />
                </>}
                {picked && <><circle cx={picked.x} cy={picked.y} r={big ? 19 : 14} fill="none" stroke="#fff" strokeWidth="7" /><circle cx={picked.x} cy={picked.y} r={big ? 19 : 14} fill="none" stroke="#17171F" strokeWidth="3" /></>}
              </g>
            )
          })}
        </svg>
        {on && <Tip dot={on} W={W} big={big} colour={colourOf(on.goal.id).light} go={(k) => setTip({ id: on.goal.id, k })} />}
        <div className="scene-head" style={on && (!big || on.x < 460) ? { visibility: 'hidden' } : undefined}><h2>{steps} {steps === 1 ? 'step' : 'steps'} forward this week</h2><p className="s">{DONE[done]}</p></div>
        {big && <div className="names" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>{goals.map((g) => <button key={g.id} title={g.title} onClick={() => onOpen(g)}><b>{g.title}</b><span className="s">{g.pct || stopCount(g) > 1 ? `${g.pct}%, ` : ''}{stepsText(goalSteps[g.id] ?? 0)}</span></button>)}</div>}
      </section>
      {!big && (
        <ul className="plain">
          {goals.map((g) => (
            <li key={g.id}><button className="scene-row" onClick={() => onOpen(g)}>
              <i style={{ background: colourOf(g.id).light }} />
              <span className="grow">{g.title}<small>{stepsText(goalSteps[g.id] ?? 0)}</small></span>
              <b>{g.pct || stopCount(g) > 1 ? `${g.pct}%` : 'Add a milestone'}</b>
            </button></li>
          ))}
        </ul>
      )}
    </div>
  )
}

/** Names the stop that was pressed. On a phone it runs along the top, with arrows to step along the hill. */
function Tip({ dot: { goal, k, x }, W, big, colour, go }: { dot: Dot; W: number; big: boolean; colour: string; go: (k: number) => void }) {
  const list = climb(goal), m = list[k] as Milestone | undefined
  const place: CSSProperties = big ? { width: TIP, left: Math.max(10, Math.min(W - TIP - 10, x - TIP / 2)), top: 10 } : { left: 10, right: 10, top: 10 }
  return (
    <div className="tip" role="status" style={place}>
      {!big && <button className="tip-go" style={{ transform: 'scaleX(-1)' }} aria-label="Previous stop" disabled={k === 0} onClick={() => go(k - 1)}><Chevron size={16} /></button>}
      <div className="grow"><span className="s tip-goal"><i style={{ background: colour }} />{m ? goal.title : 'Goal'}</span><b>{m ? m.title : goal.title}</b><span className="s">{status(goal, m)}</span></div>
      {!big && <button className="tip-go" aria-label="Next stop" disabled={k >= list.length} onClick={() => go(k + 1)}><Chevron size={16} /></button>}
    </div>
  )
}
