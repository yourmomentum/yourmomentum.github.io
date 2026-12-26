import type { Goal } from '../lib/data'
import { reachedCount, route, stopCount } from '../lib/progress'
import { Check } from './Icons'

export const stepsText = (n: number) => `${n} ${n === 1 ? 'step' : 'steps'} this week`
const spoken = (g: Goal) => `${g.title}: ${g.pct}%, ${reachedCount(g)} of ${stopCount(g)} stops reached`

export const Flag = () => <svg width="13" height="16" viewBox="0 0 13 16" aria-hidden="true"><path d="M2 1v15" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /><path d="M2 1.5l10 3.5-10 3.5z" fill="currentColor" /></svg>

/** The percentage and stops, or a nudge when there is nothing to measure yet. */
export function Figure({ goal: g }: { goal: Goal }) {
  if (stopCount(g) === 1 && !g.pct) return <b className="s">No milestones yet</b>
  return <div className="row wrap" style={{ alignItems: 'baseline', gap: '2px 10px' }}><span className="pct">{g.pct}%</span><span className="s strong">{stopCount(g) === 1 ? 'Add a milestone to keep climbing' : `${reachedCount(g)} of ${stopCount(g)} stops`}</span></div>
}

/** A dot for every stop, ending at the flag. */
export function Trail({ goal: g }: { goal: Goal }) {
  const { stops, here, done } = route(g)
  const at = (t: number) => `calc(${t} * (100% - 24px))`
  return (
    <div className="trail" role="img" aria-label={spoken(g)}>
      <u /><u className="done" style={{ width: at(here) }} />
      {stops.map((t, i) => <i key={i} className={i < done ? 'on' : ''} style={{ left: at(t) }}>{i === stops.length - 1 ? <Flag /> : i < done && <Check size={12} />}</i>)}
    </div>
  )
}

/** The same stops as one bar, split into a segment for each. */
export function StopBar({ goal: g, colour }: { goal: Goal; colour: string }) {
  const { stops, here } = route(g)
  const ends = [...new Set([...(here > 0 ? [here] : []), ...stops])].sort((a, b) => a - b)
  return <div className="stopbar" role="img" aria-label={spoken(g)}>{ends.map((t, i) => <i key={i} style={{ flexGrow: t - (ends[i - 1] ?? 0), background: t <= here ? colour : undefined }} />)}</div>
}
