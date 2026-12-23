import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { supabase } from './supabase'
import { useAuth } from './auth'
import { useUi } from './ui'
import { buildBadges, earnedBy, isLevelUp, type Badge, type BadgeStats } from './badges'
import BadgeUnlock from '../components/BadgeUnlock'
import MilestoneReached from '../components/MilestoneReached'
import { add, applyRows, currentOf, milestonesOf, monthName, nextIdeas, openMonth, pick, reach, reachedOf, restart, waitingOf, type Milestone, type Row } from './milestones'
import { addDays, parseYmd, startOfWeek, today, took, ymd } from './dates'

export type Goal = { id: string; area: string; title: string; pct: number; month_focus: string; week_focus: string; milestones?: Milestone[]; steps: string[]; year: number; archived: boolean; someday: boolean; finished_at: string | null; created_at: string }
export type Task = { id: string; goal_id: string | null; label: string; mins: number; pts: number; day: string; done_at: string | null; created_at: string; status: 'today' | 'later'; source: 'manual' | 'suggested' | 'leftover' | 'bonus' }
export const TOP = 3
// Unfinished goals someone can work on at once. Extras wait on the Someday list; finished goals don't take a place.
export const MAX_ACTIVE = 5
// Each finished task moves its goal by 1%. Only the person can call a goal 100% done, so tasks stop at 99.
const TASK_GAIN = 1
const TASK_GAIN_MAX = 99
export type GoalGain = { week: number; tasks: number; today: number }
export type Activity = { id: string; kind: string; what: string; pts: number; meta: Record<string, unknown>; created_at: string }
export type Challenge = { id: string; name: string; description: string; days_target: number; started_on: string; completed_at: string | null; created_at: string }
export type RoomSession = { id: string; room_slug: string; room_name: string; intent: string; length_min: number; result: 'done' | 'part' | 'not'; created_at: string }

export const PENDING_KEY = 'ym.pendingRoomSession'
export type PendingRoom = { room_slug: string; room_name: string; intent: string; length_min: number; result: 'done' | 'part' | 'not' }

type Data = {
  loading: boolean
  goals: Goal[] // everything except the Someday list, finished goals included
  activeGoals: Goal[]
  achievedGoals: Goal[] // finished, newest first
  somedayGoals: Goal[]
  activeCount: number; goalsFull: boolean
  tasks: Task[]; todayTasks: Task[]; laterTasks: Task[]; activity: Activity[]; sessions: RoomSession[]
  challenge: Challenge | null; challengeDays: string[]
  points: number; streak: number; badges: Badge[]
  awardBadge: (key: string) => Promise<void> // for badges earned by a moment, not a total
  checkBadges: () => void
  week: { tasks: number; sessions: number; points: number }
  goalGains: Record<string, GoalGain>
  addTask: (label: string, opts?: { goal_id?: string | null; mins?: number; source?: Task['source'] }) => Promise<'today' | 'later' | null>
  swapTask: (t: Task) => Promise<void>
  notToday: (t: Task) => Promise<void>
  moveToToday: (t: Task) => Promise<boolean>
  fillOne: (source?: Task['source']) => Promise<boolean>
  toggleTask: (t: Task) => Promise<void>
  editTask: (t: Task, label: string) => Promise<boolean>
  deleteTask: (t: Task) => Promise<void> // offers an undo
  saveGoal: (g: Partial<Goal> & { title: string }, rows: Row[]) => Promise<'active' | 'someday' | null>
  finishGoal: (id: string, onNext?: () => void) => Promise<void> // onNext runs when they close the celebration
  reopenGoal: (id: string) => Promise<boolean>
  reachMilestone: (id: string, title: string, onChoose: () => void) => Promise<void> // onChoose runs when they want to pick the next one themselves
  unreachMilestone: (id: string, m: Milestone) => Promise<void>
  pickMilestone: (id: string, title: string) => Promise<boolean> // new ones are added to the list
  addMilestone: (id: string, title: string) => Promise<boolean>
  taskCount: (goalIds: string[]) => Promise<number | null> // every finished task, not just the recent ones in `tasks`
  parkGoal: (id: string) => Promise<boolean>
  startGoal: (id: string, parkId?: string) => Promise<boolean>
  deleteGoal: (id: string) => Promise<void>
  logWin: (opts?: { auto?: boolean }) => Promise<void>
  startChallenge: (days: number) => Promise<void>
  saveRoomSession: (p: PendingRoom, task?: Task) => Promise<void> // task: one the session finished, ticked off with it
  reload: () => Promise<void>
}

const Ctx = createContext<Data>(null as unknown as Data)
export const useData = () => useContext(Ctx)

const CHALLENGES: Record<number, [string, string]> = {
  3: ['3-Day Kickstart Challenge', 'Complete one focused micro-task or co-working block for 3 days in a row.'],
  7: ['7-Day Momentum Sprint', 'Show up for 7 days straight. One small win a day is enough.'],
  14: ['14-Day Habit Builder', 'Two weeks of tiny daily wins. This is where habits start to stick.'],
  30: ['30-Day Momentum Month', 'A full month of showing up. Make it your best month yet.'],
}

function computeStreak(days: Set<string>) {
  let d = new Date(); if (!days.has(ymd(d))) d = addDays(d, -1)
  let n = 0; while (days.has(ymd(d))) { n++; d = addDays(d, -1) }
  return n
}

export function DataProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const { celebrate, say, celebrating } = useUi()
  const [loading, setLoading] = useState(true)
  const [allGoals, setGoals] = useState<Goal[]>([])
  const goals = useMemo(() => allGoals.filter((g) => !g.someday), [allGoals])
  const somedayGoals = useMemo(() => allGoals.filter((g) => g.someday), [allGoals])
  const activeGoals = useMemo(() => goals.filter((g) => g.pct < 100), [goals])
  const achievedGoals = useMemo(() => goals.filter((g) => g.pct >= 100).sort((a, b) => (b.finished_at ?? '').localeCompare(a.finished_at ?? '')), [goals])
  const activeCount = activeGoals.length
  const goalsFull = activeCount >= MAX_ACTIVE
  const latest = useRef<Goal[]>([]) // for actions that run later, such as from a celebration
  useEffect(() => { latest.current = allGoals }, [allGoals])
  const goalPct = useRef<Record<string, number>>({}) // latest percentages, so quick ticks in a row all count
  useEffect(() => { goalPct.current = Object.fromEntries(allGoals.map((g) => [g.id, g.pct])) }, [allGoals])
  const [tasks, setTasks] = useState<Task[]>([])
  const [activity, setActivity] = useState<Activity[]>([])
  const [sessions, setSessions] = useState<RoomSession[]>([])
  const [challenge, setChallenge] = useState<Challenge | null>(null)
  const [challengeDays, setChallengeDays] = useState<string[]>([])
  const [badgeStats, setBadgeStats] = useState<BadgeStats | null>(null)
  const [earned, setEarned] = useState<Record<string, string>>({})
  const [badgeTick, setBadgeTick] = useState(0)

  const reload = useCallback(async () => {
    if (!user) return
    const yearStart = `${new Date().getFullYear() - 1}-12-01`
    const [g, t, a, s, c] = await Promise.all([
      supabase.from('goals').select('*').eq('archived', false).order('created_at'),
      supabase.from('tasks').select('*').or(`status.eq.later,day.gte.${ymd(addDays(new Date(), -60))}`).order('created_at'),
      supabase.from('activity').select('*').gte('created_at', yearStart).order('created_at', { ascending: false }).limit(5000),
      supabase.from('room_sessions').select('*').gte('created_at', yearStart).order('created_at', { ascending: false }),
      supabase.from('challenges').select('*').order('created_at', { ascending: false }).limit(1),
    ])
    setGoals((g.data as Goal[]) || [])
    setTasks((t.data as Task[]) || [])
    setActivity((a.data as Activity[]) || [])
    setSessions((s.data as RoomSession[]) || [])
    let ch = (c.data?.[0] as Challenge) || null
    if (!ch) {
      const [name, description] = CHALLENGES[3]
      const ins = await supabase.from('challenges').insert({ name, description, days_target: 3, started_on: today() }).select().single()
      ch = ins.data as Challenge
    }
    setChallenge(ch)
    if (ch) {
      const d = await supabase.from('challenge_days').select('day').eq('challenge_id', ch.id).order('day')
      setChallengeDays((d.data || []).map((x) => x.day as string))
    }
    setLoading(false)
  }, [user])

  const insertRoom = async (p: PendingRoom) => {
    await supabase.from('room_sessions').insert(p)
    const pts = p.result === 'done' ? 25 : p.result === 'part' ? 20 : 10
    await supabase.from('activity').insert({ kind: 'room', what: `Room session: "${p.intent || p.room_name}"`, pts, meta: { result: p.result, room: p.room_slug } })
  }

  // Flush a guest room session saved before login.
  useEffect(() => {
    if (!user) { setLoading(true); setBadgeStats(null); setEarned({}); return }
    const raw = localStorage.getItem(PENDING_KEY)
    const go = async () => {
      if (raw) {
        localStorage.removeItem(PENDING_KEY)
        try { await insertRoom(JSON.parse(raw)); say('Your guest session was saved to your Weekly Receipt.') } catch { /* ignore */ }
      }
      await reload()
    }
    go()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, reload])


  const todayStr = today()
  // Unfinished tasks of a Someday or finished goal wait with it, and come back if the goal does.
  const waiting = useMemo(() => { const ids = new Set([...somedayGoals, ...achievedGoals].map((g) => g.id)); return (t: Task) => !t.done_at && !!t.goal_id && ids.has(t.goal_id) }, [somedayGoals, achievedGoals])
  const todayTasks = useMemo(() => tasks.filter((t) => t.day === todayStr && t.status === 'today' && !waiting(t)), [tasks, todayStr, waiting])
  const latestToday = useRef<Task[]>([]) // for an undo that runs later
  useEffect(() => { latestToday.current = todayTasks }, [todayTasks])
  const laterTasks = useMemo(() => tasks.filter((t) => t.status === 'later' && !t.done_at && !waiting(t)), [tasks, waiting])

  // Next slices to suggest: unfinished slices, one goal at a time (round-robin), skipping anything already on today's list.
  const candidates = useCallback((onlyGoal?: string | null, exclude: Task[] = []) => {
    const busy = new Set([...tasks.filter((t) => t.status === 'today' && t.day === todayStr), ...exclude].map((t) => `${t.goal_id}|${t.label}`))
    const doneSet = new Set(tasks.filter((t) => t.done_at).map((t) => `${t.goal_id}|${t.label}`))
    const pools = activeGoals.filter((g) => !onlyGoal || g.id === onlyGoal)
      .map((g) => g.steps.filter(Boolean).filter((st) => !busy.has(`${g.id}|${st}`) && !doneSet.has(`${g.id}|${st}`)).map((label) => ({ goal_id: g.id, label })))
    const out: { goal_id: string; label: string }[] = []
    for (let i = 0; pools.some((p) => p.length > i); i++) pools.forEach((p) => { if (p[i]) out.push(p[i]) })
    return out
  }, [activeGoals, tasks, todayStr])
  const points = useMemo(() => activity.reduce((s, a) => s + a.pts, 0), [activity])
  const activeDays = useMemo(() => new Set(activity.map((a) => ymd(new Date(a.created_at)))), [activity])
  const streak = useMemo(() => computeStreak(activeDays), [activeDays])
  const week = useMemo(() => {
    const ws = startOfWeek().getTime()
    const inWeek = (iso: string) => new Date(iso).getTime() >= ws
    return {
      tasks: tasks.filter((t) => t.done_at && inWeek(t.done_at)).length,
      sessions: sessions.filter((s) => inWeek(s.created_at)).length,
      points: activity.filter((a) => inWeek(a.created_at)).reduce((s, a) => s + a.pts, 0),
    }
  }, [tasks, sessions, activity])

  // How far finished tasks moved each goal this week. The gain is stored on the activity row, so undoing a task takes it back.
  const goalGains = useMemo(() => {
    const ws = startOfWeek().getTime()
    const out: Record<string, GoalGain> = {}
    activity.forEach((a) => {
      const id = a.meta?.goal_id, gain = Number(a.meta?.gain) || 0
      if (a.kind !== 'task' || typeof id !== 'string' || gain <= 0 || new Date(a.created_at).getTime() < ws) return
      const g = (out[id] ??= { week: 0, tasks: 0, today: 0 })
      g.week += gain; g.tasks++
      if (ymd(new Date(a.created_at)) === todayStr) g.today += gain
    })
    return out
  }, [activity, todayStr])

  const badges = useMemo(() => buildBadges(badgeStats, earned), [badgeStats, earned])
  const userId = user?.id

  // Saves newly earned badges and celebrates them. Only rows that weren't there before come back, so nothing is celebrated twice.
  const award = useCallback(async (keys: string[]) => {
    if (!userId || !keys.length) return
    const { data } = await supabase.from('earned_badges').upsert(keys.map((key) => ({ key, user_id: userId })), { onConflict: 'user_id,key', ignoreDuplicates: true }).select('key, earned_at')
    if (!data?.length) return
    const fresh: Record<string, string> = Object.fromEntries(data.map((x) => [x.key as string, x.earned_at as string]))
    setEarned((e) => ({ ...e, ...fresh }))
    const won = buildBadges(null, fresh).filter((b) => b.on)
    if (won.length) celebrate({ tag: '', title: '', text: '', view: (close) => <BadgeUnlock badges={won} onClose={close} /> })
    // New levels of a badge they already have get a quiet line, not the full screen.
    const ups = [...new Set(Object.keys(fresh).filter(isLevelUp).map((k) => k.split('-')[0]))].filter((k) => !fresh[k])
    if (ups.length) {
      const b = buildBadges(null, { ...fresh, [ups[0]]: fresh[Object.keys(fresh)[0]] }).find((x) => x.key === ups[0])!
      say(ups.length === 1 ? `${b.name} is now level ${b.level}.` : `${ups.length} badges went up a level.`)
    }
  }, [userId, celebrate, say])
  const awardBadge: Data['awardBadge'] = async (key) => { if (!earned[key]) await award([key]) }
  const checkBadges = useCallback(() => setBadgeTick((n) => n + 1), [])

  // After anything changes, recount the totals and see whether they earn something new.
  // Waits for an open celebration to close: finishing a goal can be undone from there.
  useEffect(() => {
    if (!userId || loading || celebrating) return
    let live = true
    const timer = window.setTimeout(async () => {
      const [st, eb] = await Promise.all([
        supabase.rpc('badge_stats', { p_tz: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC' }),
        supabase.from('earned_badges').select('key, earned_at'),
      ])
      if (!live || st.error || eb.error || !st.data) return
      const have: Record<string, string> = Object.fromEntries((eb.data || []).map((x) => [x.key as string, x.earned_at as string]))
      setBadgeStats(st.data as BadgeStats); setEarned(have)
      await award(earnedBy(st.data as BadgeStats).filter((k) => !have[k]))
    }, 700)
    return () => { live = false; window.clearTimeout(timer) }
  }, [userId, loading, activity, sessions, allGoals, tasks, badgeTick, celebrating, award])

  const insertTask = async (row: Partial<Task>) => {
    const { data, error } = await supabase.from('tasks').insert({ mins: 20, day: today(), status: 'today', source: 'manual', ...row }).select().single()
    if (error || !data) return null
    setTasks((ts) => [...ts, data as Task]); return data as Task
  }
  const openSlots = () => { const open = todayTasks.filter((t) => !t.done_at).length; const allDone = todayTasks.length >= TOP && open === 0; return allDone ? 0 : Math.max(0, TOP - todayTasks.length) }

  const addTask: Data['addTask'] = async (label, opts) => {
    // No goal, or the list is full: it goes to the Later shelf, out of sight.
    const hasGoals = activeCount > 0
    const toLater = (hasGoals && !opts?.goal_id && opts?.source !== 'bonus') || (opts?.source !== 'bonus' && openSlots() === 0)
    const t = await insertTask({ label, goal_id: opts?.goal_id ?? null, mins: opts?.mins ?? 20, status: toLater ? 'later' : 'today', source: opts?.source ?? 'manual' })
    if (!t) { say('Could not add that. Try again?'); return null }
    return toLater ? 'later' : 'today'
  }

  const fillOne: Data['fillOne'] = async (source = 'suggested') => {
    const c = candidates()[0]
    if (!c) return false
    return !!(await insertTask({ ...c, source }))
  }

  // Each morning: offer yesterday's leftovers first, then one slice per goal, up to 3. Runs once a day per person.
  useEffect(() => {
    if (!user || loading) return
    const k = `ym.filled.${user.id}.${todayStr}`
    if (localStorage.getItem(k)) return
    const run = async () => {
      let slots = TOP - todayTasks.length
      if (slots <= 0) { localStorage.setItem(k, '1'); return }
      // Nothing to suggest yet (no goals or slices)? Try again once they add some.
      if (!goals.some((g) => g.steps.length) && !tasks.some((t) => t.status === 'today' && !t.done_at && t.day < todayStr && !waiting(t))) return
      localStorage.setItem(k, '1')
      const leftovers = tasks.filter((t) => t.status === 'today' && !t.done_at && t.day < todayStr && t.day >= ymd(addDays(new Date(), -7)) && !waiting(t))
        .sort((a, b) => (a.day < b.day ? 1 : -1))
      const moved: Task[] = []
      for (const t of leftovers.slice(0, Math.min(slots, 1))) {
        await supabase.from('tasks').update({ day: todayStr, source: 'leftover' }).eq('id', t.id)
        moved.push({ ...t, day: todayStr, source: 'leftover' }); slots--
      }
      if (moved.length) setTasks((ts) => ts.map((x) => moved.find((m) => m.id === x.id) || x))
      const picks = candidates(undefined, moved).slice(0, slots)
      if (!picks.length) return
      const { data } = await supabase.from('tasks').insert(picks.map((p) => ({ ...p, mins: 20, day: todayStr, status: 'today', source: 'suggested' }))).select()
      if (data) setTasks((ts) => [...ts, ...(data as Task[])])
    }
    run()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, loading, todayStr, goals.length])

  const swapTask: Data['swapTask'] = async (t) => {
    const next = candidates(t.goal_id)[0] || candidates()[0]
    if (!next) { say(t.goal_id ? 'No other slices left for this goal. Add more in Goals.' : 'No suggestions yet. Add slices to a goal first.'); return }
    if (t.source === 'manual') {
      // Something they wrote themselves isn't thrown away: it waits on the Later shelf.
      setTasks((ts) => ts.map((x) => (x.id === t.id ? { ...x, status: 'later' } : x)))
      await supabase.from('tasks').update({ status: 'later' }).eq('id', t.id)
      await insertTask({ ...next, source: 'suggested' })
    } else {
      setTasks((ts) => ts.map((x) => (x.id === t.id ? { ...x, ...next, source: 'suggested' } : x)))
      await supabase.from('tasks').update({ goal_id: next.goal_id, label: next.label, source: 'suggested' }).eq('id', t.id)
    }
  }

  const notToday: Data['notToday'] = async (t) => {
    const tomorrow = ymd(addDays(new Date(), 1))
    setTasks((ts) => ts.map((x) => (x.id === t.id ? { ...x, day: tomorrow } : x)))
    await supabase.from('tasks').update({ day: tomorrow }).eq('id', t.id)
    say('Moved to tomorrow. No guilt.')
    await awardBadge('reset')
  }

  const moveToToday: Data['moveToToday'] = async (t) => {
    if (openSlots() === 0) { say('Today’s Top 3 is full. Finish one first.'); return false }
    setTasks((ts) => ts.map((x) => (x.id === t.id ? { ...x, status: 'today', day: todayStr } : x)))
    await supabase.from('tasks').update({ status: 'today', day: todayStr }).eq('id', t.id)
    return true
  }

  const moveGoal = async (id: string, pct: number) => {
    goalPct.current[id] = pct
    setGoals((gs) => gs.map((g) => (g.id === id ? { ...g, pct } : g)))
    await supabase.from('goals').update({ pct }).eq('id', id)
  }
  // Removes a task's activity entry, along with the progress it gave its goal.
  const undoActivity = async (t: Task) => {
    const row = activity.find((a) => a.kind === 'task' && a.meta?.task_id === t.id)
    if (!row) return
    setActivity((a) => a.filter((x) => x.id !== row.id))
    await supabase.from('activity').delete().eq('id', row.id)
    const id = row.meta?.goal_id, gain = Number(row.meta?.gain) || 0
    const now = typeof id === 'string' ? goalPct.current[id] : undefined
    if (typeof id === 'string' && gain > 0 && now !== undefined && now < 100) await moveGoal(id, Math.max(0, now - gain))
  }

  const toggleTask: Data['toggleTask'] = async (t) => {
    const done = !t.done_at
    const done_at = done ? new Date().toISOString() : null
    setTasks((ts) => ts.map((x) => (x.id === t.id ? { ...x, done_at } : x)))
    await supabase.from('tasks').update({ done_at }).eq('id', t.id)
    if (done) {
      const now = t.goal_id ? goalPct.current[t.goal_id] : undefined
      const gain = now === undefined ? 0 : Math.max(0, Math.min(TASK_GAIN, TASK_GAIN_MAX - now))
      if (t.goal_id && now !== undefined && gain > 0) await moveGoal(t.goal_id, now + gain)
      const { data } = await supabase.from('activity').insert({ kind: 'task', what: t.label, pts: t.pts, meta: { task_id: t.id, ...(t.goal_id ? { goal_id: t.goal_id, gain } : {}) } }).select().single()
      if (data) setActivity((a) => [data as Activity, ...a])
      const after = todayTasks.map((x) => (x.id === t.id ? { ...x, done_at } : x))
      const left = after.filter((x) => !x.done_at).length
      if (after.length === TOP && left === 0) celebrate({ tag: `Top ${after.length} complete · +${after.reduce((s, x) => s + x.pts, 0)} pts`, title: 'All done. Today counts.', text: 'Your month just moved forward, and your streak is safe.', btn: 'Keep the momentum' })
      else say(t.source === 'bonus' ? `Bonus round done! +${t.pts} pts.` : `+${t.pts} pts${gain ? `, and your goal moved up ${gain}%` : ''}. Nice one!${left ? ` ${left} to go.` : ''}`)
      await logWin({ auto: true })
    } else {
      await undoActivity(t)
    }
  }

  // Suggested tasks are a goal's slices, matched by their text. A slice has to change with its task, or the old one would be suggested again.
  const sliceOf = (t: Task) => latest.current.find((g) => g.id === t.goal_id)?.steps.indexOf(t.label) ?? -1
  const saveSteps = async (goalId: string, change: (steps: string[]) => string[]) => {
    const goal = latest.current.find((g) => g.id === goalId)
    if (!goal) return
    const steps = change(goal.steps)
    latest.current = latest.current.map((g) => (g.id === goalId ? { ...g, steps } : g)) // so quick edits in a row all count
    setGoals((gs) => gs.map((g) => (g.id === goalId ? { ...g, steps } : g)))
    await supabase.from('goals').update({ steps }).eq('id', goalId)
  }

  const editTask: Data['editTask'] = async (t, text) => {
    const label = text.trim()
    if (!label || label === t.label) return true
    const isSlice = sliceOf(t) >= 0
    // Words that aren't one of the goal's slices are their own, so Swap keeps them on the Later shelf.
    const source = isSlice ? t.source : 'manual'
    const { error } = await supabase.from('tasks').update({ label, source }).eq('id', t.id)
    if (error) { say('Could not save that. Try again?'); return false }
    setTasks((ts) => ts.map((x) => (x.id === t.id ? { ...x, label, source } : x)))
    if (isSlice) await saveSteps(t.goal_id!, (steps) => [...new Set(steps.map((s) => (s === t.label ? label : s)))])
    return true
  }

  const deleteTask: Data['deleteTask'] = async (t) => {
    setTasks((ts) => ts.filter((x) => x.id !== t.id))
    const putBack = (row = t) => setTasks((ts) => (ts.some((x) => x.id === t.id) ? ts : [...ts, row].sort((a, b) => a.created_at.localeCompare(b.created_at))))
    const { error } = await supabase.from('tasks').delete().eq('id', t.id)
    if (error) { putBack(); say('Could not delete that. Try again?'); return }
    await undoActivity(t)
    const at = t.done_at ? -1 : sliceOf(t)
    if (at >= 0) await saveSteps(t.goal_id!, (steps) => steps.filter((s) => s !== t.label))
    say(at >= 0 ? 'Deleted, and taken off your goal\u2019s slices.' : 'Deleted.', t.done_at ? undefined : { label: 'Undo', run: async () => {
      // If its place was filled in the meantime, it waits on the Later shelf: today never goes over three.
      const full = t.status === 'today' && t.source !== 'bonus' && latestToday.current.length >= TOP
      const row: Task = full ? { ...t, status: 'later' } : t
      const back = await supabase.from('tasks').insert(row)
      if (back.error) { say('Could not bring that back. Try again?'); return }
      putBack(row)
      if (full) say('Your Top 3 is full, so it\u2019s waiting on your Later shelf.')
      if (at >= 0) await saveSteps(t.goal_id!, (steps) => (steps.includes(t.label) ? steps : [...steps.slice(0, at), t.label, ...steps.slice(at)]))
    } })
  }

  const saveGoal: Data['saveGoal'] = async (g, rows) => {
    // Only finishGoal takes a goal to 100.
    const body = { area: g.area || 'Life', title: g.title, pct: Math.min(g.pct ?? 0, TASK_GAIN_MAX), week_focus: g.week_focus ?? '', steps: g.steps ?? [] }
    if (g.id) {
      const old = latest.current.find((x) => x.id === g.id)
      const list = old ? listed(applyRows(milestonesOf(old), rows, old.someday), rows, old.someday) : {}
      const { data } = await supabase.from('goals').update({ ...body, ...list }).eq('id', g.id).select().single()
      if (data) setGoals((gs) => gs.map((x) => (x.id === g.id ? (data as Goal) : x)))
      return data ? (data.someday ? 'someday' : 'active') : null
    }
    const someday = !!g.someday || goalsFull
    const { data } = await supabase.from('goals').insert({ ...body, someday, ...listed(applyRows([], rows, someday), rows, someday) }).select().single()
    if (!data) return null
    setGoals((gs) => [...gs, data as Goal])
    return someday ? 'someday' : 'active'
  }

  // Milestones as saved: month_focus always repeats the title of the current one.
  const dated = (milestones: Milestone[]) => ({ milestones, month_focus: currentOf(milestones)?.title ?? '' })
  // A Someday goal's milestones have no month yet, so month_focus is what remembers the picked one.
  const listed = (ms: Milestone[], rows: Row[], someday: boolean) => (someday ? { milestones: ms, month_focus: rows.find((x) => x.picked)?.title.trim() ?? '' } : dated(ms))
  const saveMilestones = async (id: string, ms: Milestone[]) => {
    const body = dated(ms)
    const { error } = await supabase.from('goals').update(body).eq('id', id)
    if (error) { say('Could not save that milestone. Try again?'); return false }
    latest.current = latest.current.map((g) => (g.id === id ? { ...g, ...body } : g))
    setGoals((gs) => gs.map((g) => (g.id === id ? { ...g, ...body } : g)))
    return true
  }
  const pickMilestone: Data['pickMilestone'] = async (id, title) => {
    const g = latest.current.find((x) => x.id === id)
    return !!g && !!title.trim() && saveMilestones(id, pick(milestonesOf(g), title.trim()))
  }
  const addMilestone: Data['addMilestone'] = async (id, text) => {
    const g = latest.current.find((x) => x.id === id), title = text.trim()
    if (!g || !title) return false
    const ms = milestonesOf(g)
    if (ms.some((m) => m.title.toLowerCase() === title.toLowerCase())) { say('That one is already on your list.'); return false }
    return saveMilestones(id, add(ms, title))
  }
  const reaching = useRef(false)
  const reachMilestone: Data['reachMilestone'] = async (id, title, onChoose) => {
    const g = latest.current.find((x) => x.id === id)
    const before = g ? milestonesOf(g) : []
    const hit = before.find((m) => !m.reached_at && m.title === title)
    if (!g || !hit || reaching.current) return
    reaching.current = true
    try {
      const after = reach(before, title)
      if (!(await saveMilestones(id, after))) return
      const month = after[before.indexOf(hit)].month
      const { data } = await supabase.from('activity').insert({ kind: 'milestone', what: `Milestone reached: ${title}`, pts: 50, meta: { goal_id: id, month, title } }).select().single()
      const row = data as Activity | null
      if (row) setActivity((a) => [row, ...a])
      // Puts this one back as it was. Anything else changed on the list since stays.
      const undo = async () => {
        const now = latest.current.find((x) => x.id === id)
        if (now && (await saveMilestones(id, milestonesOf(now).map((m) => (m.reached_at && m.title === title ? hit : m))))) await dropMilestoneRow(id, title, row)
      }
      // Only this month's pick gets the full-screen moment. The others are ticked off quietly.
      if (hit !== currentOf(before)) { say(`Ticked off in ${monthName(month)}. +50 pts.`, { label: 'Undo', run: undo }); return }
      const idea = waitingOf(after)[0]?.title ?? nextIdeas(g.title, after)[0] ?? ''
      celebrate({ tag: '', title: '', text: '', view: (close) => (
        <MilestoneReached milestone={{ ...hit, month }} goal={g.title} count={reachedOf(after).length} month={openMonth(after)} idea={idea} onClose={close}
          onAccept={async () => { if (await pickMilestone(id, idea)) close() }}
          onChoose={() => { close(); onChoose() }} onUndo={() => { undo(); close() }} />
      ) })
    } finally { reaching.current = false }
  }
  const dropMilestoneRow = async (id: string, title: string, known?: Activity | null) => {
    const row = known ?? activity.find((a) => a.kind === 'milestone' && a.meta?.goal_id === id && a.what === `Milestone reached: ${title}`)
    if (!row) return
    setActivity((a) => a.filter((x) => x.id !== row.id))
    await supabase.from('activity').delete().eq('id', row.id)
  }
  // Unticked later: it goes back to waiting on the list, and its points go too.
  const unreachMilestone: Data['unreachMilestone'] = async (id, was) => {
    const g = latest.current.find((x) => x.id === id)
    if (!g) return
    const ms = milestonesOf(g).map((m) => (m.reached_at === was.reached_at && m.title === was.title ? { month: '', title: m.title, reached_at: null } : m))
    if (await saveMilestones(id, ms)) { await dropMilestoneRow(id, was.title); say('Back on your list.') }
  }

  const taskCount: Data['taskCount'] = async (ids) => {
    if (!ids.length) return 0
    const { count, error } = await supabase.from('tasks').select('id', { count: 'exact', head: true }).in('goal_id', ids).not('done_at', 'is', null)
    return error ? null : count ?? 0
  }

  const finishing = useRef(false)
  const finishGoal: Data['finishGoal'] = async (id, onNext) => {
    const g = activeGoals.find((x) => x.id === id)
    if (!g || finishing.current) return
    finishing.current = true
    try {
      const { data, error } = await supabase.from('goals').update({ pct: 100, finished_at: new Date().toISOString() }).eq('id', id).select().single()
      if (error || !data) { say('Could not mark that complete. Try again?'); return }
      const done = data as Goal
      const from = goalPct.current[id] ?? g.pct
      const [act, count] = await Promise.all([
        supabase.from('activity').insert({ kind: 'goal', what: `Goal complete: ${g.title}`, pts: 100, meta: { goal_id: id, from } }).select().single(),
        taskCount([id]),
      ])
      setGoals((gs) => gs.map((x) => (x.id === id ? done : x)))
      if (act.data) setActivity((a) => [act.data as Activity, ...a])
      celebrate({
        tag: 'Goal complete · +100 pts', title: 'You finished it.', text: `“${g.title}” is done. Take a moment. That was a year-sized thing.`, medal: 'gold',
        stats: [...(count ? [[count === 1 ? 'task done' : 'tasks done', count] as [string, number]] : []), ['from start to finish', took(new Date(done.created_at), new Date(done.finished_at!))]],
        btn: 'I did that', onBtn: onNext, undo: { label: 'Not finished yet? Undo', run: () => { unfinish(id, from) } },
      })
    } finally { finishing.current = false }
  }
  // Puts a finished goal back to where it was, and takes back its points.
  const unfinish = async (id: string, pct: number) => {
    const { error } = await supabase.from('goals').update({ pct, finished_at: null }).eq('id', id)
    if (error) { say('Could not reopen that goal. Try again?'); return false }
    setGoals((gs) => gs.map((g) => (g.id === id ? { ...g, pct, finished_at: null } : g)))
    setActivity((a) => a.filter((x) => !(x.kind === 'goal' && x.meta?.goal_id === id)))
    await supabase.from('activity').delete().eq('kind', 'goal').eq('meta->>goal_id', id)
    return true
  }
  const reopenGoal: Data['reopenGoal'] = async (id) => {
    if (goalsFull) { say(`You already have ${MAX_ACTIVE} active goals. Move one to Someday to reopen this.`); return false }
    const from = Number(activity.find((a) => a.kind === 'goal' && a.meta?.goal_id === id)?.meta?.from ?? TASK_GAIN_MAX)
    if (!(await unfinish(id, from))) return false
    const g = latest.current.find((x) => x.id === id)
    if (g) await saveMilestones(id, restart(g))
    await fitTasks(id)
    return true
  }

  const setSomeday = async (id: string, someday: boolean) => {
    const g = latest.current.find((x) => x.id === id)
    const body = { someday, ...(g && !someday ? dated(restart(g)) : {}) }
    const { error } = await supabase.from('goals').update(body).eq('id', id)
    if (error) { say('Could not move that goal. Try again?'); return false }
    setGoals((gs) => gs.map((g) => (g.id === id ? { ...g, ...body } : g)))
    return true
  }
  const parkGoal: Data['parkGoal'] = (id) => setSomeday(id, true)
  // Starts a Someday goal. With parkId, that goal swaps places with it.
  const startGoal: Data['startGoal'] = async (id, parkId) => {
    if (goalsFull && !parkId) return false
    if (parkId && !(await setSomeday(parkId, true))) return false
    if (!(await setSomeday(id, false))) return false
    await fitTasks(id, parkId)
    return true
  }
  // When a goal comes back, so do its tasks for today. Any that no longer fit in the Top 3 go to the Later shelf.
  const fitTasks = async (id: string, parkId?: string) => {
    const open = TOP - todayTasks.filter((t) => t.done_at || !parkId || t.goal_id !== parkId).length
    const extra = tasks.filter((t) => t.goal_id === id && !t.done_at && t.status === 'today' && t.day === todayStr).slice(Math.max(0, open)).map((t) => t.id)
    if (extra.length) {
      setTasks((ts) => ts.map((t) => (extra.includes(t.id) ? { ...t, status: 'later' } : t)))
      await supabase.from('tasks').update({ status: 'later' }).in('id', extra)
    }
  }

  const deleteGoal: Data['deleteGoal'] = async (id) => {
    setGoals((gs) => gs.filter((x) => x.id !== id))
    await supabase.from('goals').update({ archived: true }).eq('id', id)
  }

  // auto: called when a task or room session is finished, so the challenge fills itself quietly.
  const logWin: Data['logWin'] = async (opts) => {
    const auto = !!opts?.auto
    if (!challenge || (auto && challenge.completed_at)) return
    const d = today()
    if (challengeDays.includes(d)) { if (!auto) say('Already logged today. See you tomorrow!'); return }
    // A missed day resets the run.
    const last = challengeDays[challengeDays.length - 1]
    let days = challengeDays
    if (last && ymd(addDays(parseYmd(last), 1)) !== d) {
      await supabase.from('challenge_days').delete().eq('challenge_id', challenge.id)
      days = []
      say('New run started. Yesterday got away, today counts.')
    }
    await supabase.from('challenge_days').insert({ challenge_id: challenge.id, day: d })
    const nd = [...days, d]
    setChallengeDays(nd)
    await supabase.from('activity').insert({ kind: 'win', what: `${challenge.name}: day ${nd.length} logged`, pts: 20, meta: { challenge_id: challenge.id } })
    if (nd.length >= challenge.days_target) {
      const completed_at = new Date().toISOString()
      await supabase.from('challenges').update({ completed_at }).eq('id', challenge.id)
      await supabase.from('activity').insert({ kind: 'challenge', what: `${challenge.name} complete`, pts: 50, meta: { challenge_id: challenge.id } })
      setChallenge({ ...challenge, completed_at })
      const next = challenge.days_target < 7 ? 7 : challenge.days_target < 14 ? 14 : 30
      celebrate({
        tag: 'Challenge complete · +50 pts', title: `${challenge.days_target} days in a row. You did that.`, text: 'This is what momentum feels like.',
        stats: [['tasks done', activity.filter((a) => a.kind === 'task').length], ['room sessions', sessions.length], ['points', points + 70]],
        btn: `Start a ${next}-day sprint`, onBtn: () => { startChallenge(next) },
      })
    } else if (!auto) say(`Day ${nd.length} logged. +20 pts.`)
    reload()
  }

  const startChallenge: Data['startChallenge'] = async (n) => {
    const [name, description] = CHALLENGES[n] || [`${n}-Day Challenge`, `Show up ${n} days in a row.`]
    const { data } = await supabase.from('challenges').insert({ name, description, days_target: n, started_on: today() }).select().single()
    if (data) { setChallenge(data as Challenge); setChallengeDays([]); say(`${name} started. Day 1 is today.`) }
  }

  const saveRoomSession: Data['saveRoomSession'] = async (p, task) => {
    await insertRoom(p)
    // Ticking a task already logs the day, so only one of the two does it.
    if (task) await toggleTask(task)
    await reload()
    if (!task) await logWin({ auto: true })
  }

  return (
    <Ctx.Provider value={{ loading, goals, activeGoals, achievedGoals, finishGoal, reopenGoal, reachMilestone, unreachMilestone, pickMilestone, addMilestone, taskCount, somedayGoals, activeCount, goalsFull, tasks, todayTasks, laterTasks, swapTask, notToday, moveToToday, fillOne, activity, sessions, challenge, challengeDays, points, streak, badges, awardBadge, checkBadges, week, goalGains, addTask, toggleTask, editTask, deleteTask, saveGoal, parkGoal, startGoal, deleteGoal, logWin, startChallenge, saveRoomSession, reload }}>
      {children}
    </Ctx.Provider>
  )
}
