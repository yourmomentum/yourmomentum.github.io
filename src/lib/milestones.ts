import { addDays, MONTHS, pad } from './dates'
import { suggestPlan } from './suggest'

/** One small step for one month. Only the current one and the next are ever planned; nothing is marked as missed. */
export type Milestone = { month: string; title: string; reached_at: string | null } // month is "YYYY-MM"
type HasMilestones = { milestones?: Milestone[]; month_focus: string }

const key = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`
const later = (a: string, b: string) => (a > b ? a : b)
export const thisMonth = () => key(new Date())
// A milestone set in the last days of a month is for the next one, so nobody is asked about it days later.
export const startMonth = () => key(addDays(new Date(), 5))
export const addMonths = (m: string, n: number) => { const [y, mo] = m.split('-').map(Number); return key(new Date(y, mo - 1 + n, 1)) }
export const monthName = (m: string) => MONTHS[Number(m.slice(5)) - 1]

export function milestonesOf(g: HasMilestones): Milestone[] {
  if (g.milestones?.length) return [...g.milestones].sort((a, b) => a.month.localeCompare(b.month))
  return g.month_focus.trim() ? [{ month: startMonth(), title: g.month_focus, reached_at: null }] : []
}
export const reachedOf = (ms: Milestone[]) => ms.filter((m) => m.reached_at)
export const currentOf = (ms: Milestone[]) => ms.find((m) => !m.reached_at)
export const plannedOf = (ms: Milestone[]) => ms.filter((m) => !m.reached_at)[1]
export const isOver = (m?: Milestone) => !!m && m.month < thisMonth()

/** The month a new milestone would be for, or null when this month and next are both taken. */
export function openMonth(ms: Milestone[]) {
  const last = ms[ms.length - 1]
  const m = last ? later(addMonths(last.month, 1), startMonth()) : startMonth()
  return m <= addMonths(thisMonth(), 1) ? m : null
}

/** Unfinished milestones, moved so the first is for `from` or later and each has a month of its own. */
function reschedule(ms: Milestone[], from: string) {
  let at = from
  return ms.map((m) => {
    if (m.reached_at) { at = later(at, addMonths(m.month, 1)); return m }
    const month = later(m.month, at)
    at = addMonths(month, 1)
    return { ...m, month }
  })
}

export function reach(ms: Milestone[], at = new Date().toISOString()) {
  const cur = currentOf(ms)
  return cur ? reschedule(ms.map((m) => (m === cur ? { ...m, reached_at: at } : m)), startMonth()) : ms
}

/** Puts a title on the current milestone. A month that has ended starts afresh; an empty title removes it. */
export function setCurrent(ms: Milestone[], title: string) {
  const cur = currentOf(ms), t = title.trim()
  if (!t) return ms.filter((m) => m !== cur)
  if (!cur) return plan(ms, t)
  if (cur.title === t) return ms
  const next = ms.map((m) => (m === cur ? { ...m, title: t } : m))
  return isOver(cur) ? reschedule(next, startMonth()) : next
}

/** Adds the next milestone, or renames it if it is already planned. */
export function plan(ms: Milestone[], title: string) {
  const next = currentOf(ms) ? plannedOf(ms) : undefined
  if (next) return ms.map((m) => (m === next ? { ...m, title } : m))
  const month = openMonth(ms)
  return month ? [...ms, { month, title, reached_at: null }] : ms
}

/** For a goal coming back from Someday or reopened: its month starts now, not when it was put away. */
export function restart(ms: Milestone[], title: string) {
  const next = title.trim() && !currentOf(ms) ? plan(ms, title.trim()) : ms.map((m) => (m === currentOf(ms) && title.trim() ? { ...m, title: title.trim() } : m))
  return isOver(currentOf(next)) ? reschedule(next, startMonth()) : next
}

/** Smaller versions of a milestone: about half the first amount in it, this week's focus, then a single slice. */
export function smallerIdeas(title: string, week: string, steps: string[]) {
  const ideas: string[] = []
  for (const m of title.matchAll(/([£$€]\s?)?(\d[\d,]*(?:\.\d+)?)/g)) {
    const n = parseFloat(m[2].replace(/,/g, ''))
    if (n < 2 || (!m[1] && /^(19|20)\d\d$/.test(m[2]))) continue
    const less = n * 0.6
    const unit = less >= 1000 ? 100 : less >= 100 ? 10 : 1
    const v = Math.max(1, Math.round(less / unit) * unit)
    const start = m.index + (m[1]?.length ?? 0)
    let rest = title.slice(start + m[2].length)
    if (v === 1) rest = rest.replace(/^(\s+\w*(?:ss|x|ch|sh))es\b/, '$1').replace(/^(\s+\w*[^s\W])s\b/, '$1')
    ideas.push(title.slice(0, start) + v.toLocaleString('en-GB') + rest)
    break
  }
  return [...new Set([...ideas, week.trim(), ...steps.map((s) => s.trim())])].filter((x) => x && x !== title).slice(0, 2)
}

/** Ideas for the next milestone that this goal hasn't used yet. */
export function nextIdeas(goal: string, ms: Milestone[]) {
  const used = new Set(ms.map((m) => m.title))
  return [...new Set([0, 1, 2].map((v) => suggestPlan(goal, v).month))].filter((x) => !used.has(x)).slice(0, 2)
}
