import { addDays, MONTHS, pad } from './dates'
import { suggestPlan } from './suggest'

/** One stop on the way to a goal. A goal has a single list of them, and at most one is picked for a month at a time.
 *  month is "YYYY-MM" for the picked one and for those reached (the month it counts for), and '' while it just waits on the list.
 *  extra: reached without being the picked one. gain: how far reaching it moved the goal, taken back if it is unticked. */
export type Milestone = { month: string; title: string; reached_at: string | null; extra?: boolean; gain?: number }
export type Row = { title: string; picked: boolean; was?: string } // a line in the goal form; was is its title before editing
type HasMilestones = { milestones?: Milestone[]; month_focus: string; someday?: boolean }

const key = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`
const later = (a: string, b: string) => (a > b ? a : b)
export const thisMonth = () => key(new Date())
// A milestone picked in the last days of a month is for the next one, so nobody is asked about it days later.
export const startMonth = () => key(addDays(new Date(), 5))
export const addMonths = (m: string, n: number) => { const [y, mo] = m.split('-').map(Number); return key(new Date(y, mo - 1 + n, 1)) }
export const monthName = (m: string) => MONTHS[Number(m.slice(5)) - 1]

export const reachedOf = (ms: Milestone[]) => ms.filter((m) => m.reached_at).sort((a, b) => a.month.localeCompare(b.month) || a.reached_at!.localeCompare(b.reached_at!))
export const currentOf = (ms: Milestone[]) => ms.find((m) => !m.reached_at && m.month)
export const waitingOf = (ms: Milestone[]) => ms.filter((m) => !m.reached_at && !m.month)
export const isOver = (m?: Milestone) => !!m && m.month < thisMonth()

export function milestonesOf(g: HasMilestones): Milestone[] {
  const ms = g.milestones ?? []
  // A Someday goal's milestones have no month until it starts; month_focus says which one is first.
  if (g.someday) return withFirst(ms.map((m) => (m.reached_at ? m : { ...m, month: '' })), g.month_focus, '')
  // Only one is picked at a time. Goals saved before there was a list could have next month's planned too: that one waits on the list.
  const cur = [...ms].filter((m) => !m.reached_at && m.month).sort((a, b) => a.month.localeCompare(b.month))[0]
  return cur ? ms.map((m) => (m === cur || m.reached_at || !m.month ? m : { ...m, month: '' })) : withFirst(ms, ms.length ? '' : g.month_focus, startMonth())
}
const withFirst = (ms: Milestone[], title: string, month: string) => (title.trim() && !ms.some((m) => !m.reached_at && m.title === title) ? [{ month, title, reached_at: null }, ...ms] : ms)

/** The month a newly picked milestone is for: this one, or the next once this month's pick is reached. */
export function openMonth(ms: Milestone[]) {
  const last = reachedOf(ms).filter((m) => !m.extra).pop()
  const m = last ? later(addMonths(last.month, 1), startMonth()) : startMonth()
  const next = addMonths(thisMonth(), 1)
  return m > next ? next : m
}

/** Ticks one off. It counts for the current month, unless it was the pick for a month that has just ended. */
export function reach(ms: Milestone[], title: string, at = new Date().toISOString()) {
  const cur = currentOf(ms), hit = find(ms, title)
  return ms.map((m) => {
    if (m !== hit) return m
    const { extra: _, ...rest } = m
    return { ...rest, reached_at: at, month: m === cur && isOver(cur) ? cur.month : thisMonth(), ...(m === cur ? {} : { extra: true }) }
  })
}
const find = (ms: Milestone[], title: string) => ms.find((m) => !m.reached_at && m.title === title)

export const add = (ms: Milestone[], title: string): Milestone[] => [...ms, { month: '', title, reached_at: null }]

/** Makes one the current milestone, adding it if it's new. The one it replaces goes back to waiting on the list. */
export function pick(ms: Milestone[], title: string) {
  const cur = currentOf(ms)
  if (cur?.title === title && !isOver(cur)) return ms
  const month = cur && !isOver(cur) ? cur.month : openMonth(ms)
  const list = find(ms, title) ? ms : add(ms, title), hit = find(list, title)
  return list.map((m) => (m.reached_at ? m : { ...m, month: m === hit ? month : '' }))
}

/** The goal form's list, applied to what is saved. Reached ones aren't in the form, so they stay as they are. */
export function applyRows(ms: Milestone[], rows: Row[], someday = false) {
  const cur = currentOf(ms), seen = new Set<string>()
  const done = ms.filter((m) => m.reached_at)
  const list = rows.map((r) => ({ ...r, title: r.title.trim() })).filter((r) => r.title && !seen.has(r.title) && seen.add(r.title))
  const month = (r: Row) => {
    if (!r.picked || someday) return ''
    // Untouched, or reworded during its month: it keeps its month. A reworded one whose month ended starts afresh.
    if (cur && (!isOver(cur) || (r.was === cur.title && r.title === cur.title))) return cur.month
    return openMonth(ms)
  }
  return [...done, ...list.map((r) => ({ month: month(r), title: r.title, reached_at: null }))]
}

/** For a goal coming back from Someday or reopened: its month starts now, not when it was put away. */
export function restart(g: HasMilestones) {
  const ms = milestonesOf(g), first = currentOf(ms)?.title ?? g.month_focus.trim()
  return first && (!currentOf(ms) || isOver(currentOf(ms))) ? pick(ms, first) : ms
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
