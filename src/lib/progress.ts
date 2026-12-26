import { currentOf, milestonesOf, reachedOf, waitingOf, type Milestone } from './milestones'

type Moving = { pct: number; milestones?: Milestone[]; month_focus: string; someday?: boolean }

// Only the person can call a goal 100% done, so milestones stop at 99.
export const MAX_PCT = 99

/** A goal's milestones in the order they are climbed: reached, this month's pick, then the rest. */
export function climb(g: Moving) {
  const ms = milestonesOf(g), cur = currentOf(ms)
  return [...reachedOf(ms), ...(cur ? [cur] : []), ...waitingOf(ms)]
}
export const reachedCount = (g: Moving) => reachedOf(milestonesOf(g)).length
/** The goal itself is the last stop. */
export const stopCount = (g: Moving) => milestonesOf(g).length + 1

/** What reaching the next milestone adds. The stops still ahead, the goal included, share what is left of the bar,
 *  so adding or removing milestones never moves it. */
export const nextGain = (g: Moving) => Math.max(0, Math.min(MAX_PCT - g.pct, Math.round((100 - g.pct) / (stopCount(g) - reachedCount(g)))))

/** Goals from before milestones moved the bar: ones already reached are counted now. It can only go up.
 *  Each keeps what it added as `gain`, so unticking one takes back exactly that. Null when there is nothing to do. */
export function catchUp(g: Moving): { pct: number; milestones: Milestone[] } | null {
  const ms = g.milestones ?? [], old = ms.filter((m) => m.reached_at && m.gain === undefined)
  if (g.pct >= 100 || !old.length) return null
  const pct = Math.max(g.pct, Math.min(MAX_PCT, Math.round((reachedCount(g) / stopCount(g)) * 100)))
  let left = pct - g.pct, n = old.length
  return { pct, milestones: ms.map((m) => { if (!old.includes(m)) return m; const gain = Math.round(left / n--); left -= gain; return { ...m, gain } }) }
}

/** Where each stop sits between 0 and 1, and where the person is now. Reached stops are always behind them and the rest ahead,
 *  with a little room kept between stops so they never pile up. */
export function route(g: Moving) {
  const done = reachedCount(g), ahead = stopCount(g) - done
  const room = Math.min(0.09, 0.8 / (done + ahead))
  const here = done + ahead === 1 ? g.pct / 100 : Math.max(done * room, Math.min(1 - ahead * room, g.pct / 100))
  const stops = Array.from({ length: done + ahead }, (_, i) => (i < done ? (here * (i + 1)) / done : here + ((1 - here) * (i + 1 - done)) / ahead))
  return { stops, here, done }
}
