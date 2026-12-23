// The badge collection. Totals come from the badge_stats database function; badges earned are kept in the earned_badges table.
export type BadgeStats = Record<'tasks' | 'top_days' | 'bonus' | 'slices' | 'points' | 'days' | 'longest_gap' | 'challenges' | 'long_challenges' | 'goal_pct' | 'goals_done' | 'strong_areas' | 'someday' | 'sessions' | 'room_mins' | 'honest' | 'hosted', number>
type FamilyId = 'wins' | 'showing' | 'goals' | 'together' | 'kind'
export type Family = { id: FamilyId; name: string; desc: string; shape: string; dark: string; light: string; pale: string }
// stat: the total that earns it. Without one, the app awards it at the moment it happens.
// targets: what each level takes, so there is always a next one. Quick badges have just the one. {n} in desc is the target.
// unit: set when it's worth showing progress towards it.
type Def = { key: string; family: FamilyId; name: string; desc: string; stat?: keyof BadgeStats; targets: number[]; unit?: string; icon: string }
export type Level = { desc: string; earnedAt: string | null; status: string }
// level: the highest one reached, 0 until it's earned. earnedAt: when that level was reached. pct, left: progress to the next level.
export type Badge = { key: string; family: Family; name: string; desc: string; icon: string; on: boolean; level: number; levels: Level[]; earnedAt: string | null; pct: number | null; status: string; left: string }

export const FAMILIES: Family[] = [
  { id: 'wins', name: 'Small wins', desc: 'One tick at a time.', dark: '#C24E18', light: '#E2752F', pale: '#FDEBDD', shape: 'M50 5a45 45 0 1 0 0 90 45 45 0 0 0 0-90z' },
  { id: 'showing', name: 'Showing up', desc: 'Every day counts, even with gaps between.', dark: '#A8332A', light: '#D9564A', pale: '#FBE4E0', shape: 'M50.0 8.0A11.3 11.3 0 0 1 71.0 13.6A11.3 11.3 0 0 1 86.4 29.0A11.3 11.3 0 0 1 92.0 50.0A11.3 11.3 0 0 1 86.4 71.0A11.3 11.3 0 0 1 71.0 86.4A11.3 11.3 0 0 1 50.0 92.0A11.3 11.3 0 0 1 29.0 86.4A11.3 11.3 0 0 1 13.6 71.0A11.3 11.3 0 0 1 8.0 50.0A11.3 11.3 0 0 1 13.6 29.0A11.3 11.3 0 0 1 29.0 13.6A11.3 11.3 0 0 1 50.0 8.0z' },
  { id: 'goals', name: 'Goals moving', desc: 'For the big things you’re working towards.', dark: '#6B2F4E', light: '#94507A', pale: '#F5E6EE', shape: 'M42.0 8.6Q50.0 4.0 58.0 8.6L81.9 22.4Q89.8 27.0 89.8 36.2L89.8 63.8Q89.8 73.0 81.9 77.6L58.0 91.4Q50.0 96.0 42.0 91.4L18.1 77.6Q10.2 73.0 10.2 63.8L10.2 36.2Q10.2 27.0 18.1 22.4z' },
  { id: 'together', name: 'Better together', desc: 'For time spent in co-working rooms.', dark: '#27607F', light: '#4585A6', pale: '#E2EFF5', shape: 'M30 7h40a23 23 0 0 1 23 23v40a23 23 0 0 1-23 23H30A23 23 0 0 1 7 70V30A23 23 0 0 1 30 7z' },
  { id: 'kind', name: 'Kind to yourself', desc: 'Because rest and honesty are part of it.', dark: '#1E6B45', light: '#3E9468', pale: '#DDF3E6', shape: 'M50.0 17.0A17.2 17.2 0 0 1 78.6 33.5A17.2 17.2 0 0 1 78.6 66.5A17.2 17.2 0 0 1 50.0 83.0A17.2 17.2 0 0 1 21.4 66.5A17.2 17.2 0 0 1 21.4 33.5A17.2 17.2 0 0 1 50.0 17.0z' },
]

const DEFS: Def[] = [
  { key: 'first', family: 'wins', name: 'First Domino', desc: 'Complete your first micro-task', stat: 'tasks', targets: [1], unit: 'task', icon: 'M8 3h8a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM6 12h12M12 7.5v.01M10 15v.01M14 18v.01' },
  { key: 'top', family: 'wins', name: 'Top Three', desc: 'Finish all of your Top 3 on {n} days', stat: 'top_days', targets: [5, 20, 50], unit: 'day', icon: 'M4 6l1.5 1.5L8 5M4 12l1.5 1.5L8 11M4 18l1.5 1.5L8 17M12 6.5h8M12 12.5h8M12 18.5h8' },
  { key: 'ten', family: 'wins', name: 'Ten Down', desc: 'Complete {n} micro-tasks', stat: 'tasks', targets: [10, 100, 250], unit: 'task', icon: 'M12 2l9 5-9 5-9-5zM3 12l9 5 9-5M3 16.5l9 5 9-5' },
  { key: 'fifty', family: 'wins', name: 'Fifty Strong', desc: 'Complete {n} micro-tasks', stat: 'tasks', targets: [50, 500, 1000], unit: 'task', icon: 'M7 7v10M17 7v10M4 9.5v5M20 9.5v5M7 12h10' },
  { key: 'bonus', family: 'wins', name: 'Bonus Round', desc: 'Finish an extra task after your Top 3', stat: 'bonus', targets: [1], icon: 'M12 3l2 6.5L20.5 12 14 14.5 12 21l-2-6.5L3.5 12 10 9.5z' },
  { key: 'kick', family: 'showing', name: 'Kickstart Finisher', desc: 'Finish your first challenge', stat: 'challenges', targets: [1], icon: 'M6 21V4M6 4h11l-2.5 4L17 12H6' },
  { key: 'week', family: 'showing', name: 'Week in Motion', desc: 'Show up on 7 days, in any order', stat: 'days', targets: [7], unit: 'day', icon: 'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM3 10h18M8 3v4M16 3v4M9 15.5l2 2 4-4' },
  { key: 'maker', family: 'showing', name: 'Momentum Maker', desc: 'Reach {n} momentum points', stat: 'points', targets: [1000, 5000, 10000], unit: 'point', icon: 'M13 2L5 14h6l-1 8 8-12h-6z' },
  { key: 'thirty', family: 'showing', name: 'Thirty Bright Days', desc: 'Show up on {n} days, in any order', stat: 'days', targets: [30, 100, 200], unit: 'day', icon: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M5 5l1.7 1.7M17.3 17.3L19 19M5 19l1.7-1.7M17.3 6.7L19 5' },
  { key: 'fort', family: 'showing', name: 'Fortnight Finisher', desc: 'Finish a 14-day challenge', stat: 'long_challenges', targets: [1], icon: 'M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-3-1-6 1-9z' },
  { key: 'slice', family: 'goals', name: 'Slice Helper Pro', desc: 'Add 3 goal slices to your day', stat: 'slices', targets: [3], unit: 'slice', icon: 'M11 4a9 9 0 1 0 9 9h-9zM15 2.5A9 9 0 0 1 21.5 9H15z' },
  { key: 'half', family: 'goals', name: 'Halfway There', desc: 'Take any goal to 50%', stat: 'goal_pct', targets: [50], unit: '%', icon: 'M2 20l7-11 4 6 2.5-4L22 20zM9 9V3l4 1.7L9 6.4' },
  { key: 'round', family: 'goals', name: 'All-Rounder', desc: 'Finish 5 tasks in each of {n} goal categories', stat: 'strong_areas', targets: [3, 4, 5], unit: 'category', icon: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM15.5 8.5l-2 5-5 2 2-5z' },
  { key: 'goal', family: 'goals', name: 'Goal Getter', desc: 'Achieve your first goal', stat: 'goals_done', targets: [1], icon: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8 12l3 3 5.5-6' },
  { key: 'three', family: 'goals', name: 'Hat Trick', desc: 'Achieve {n} goals', stat: 'goals_done', targets: [3, 6, 12], unit: 'goal', icon: 'M7 4h10v5a5 5 0 0 1-10 0zM7 5H4c0 3 1 5 3.5 5M17 5h3c0 3-1 5-3.5 5M12 14v4M8 21h8M9.5 18h5' },
  { key: 'hello', family: 'together', name: 'First Hello', desc: 'Join your first co-working room', stat: 'sessions', targets: [1], icon: 'M4 4h16v12H11l-4 4v-4H4zM8.5 10h.01M12 10h.01M15.5 10h.01' },
  { key: 'room', family: 'together', name: 'Room Regular', desc: 'Complete {n} co-working sessions', stat: 'sessions', targets: [10, 50, 150], unit: 'session', icon: 'M9 4.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM2.5 20c.8-3.5 3.4-5 6.5-5s5.7 1.5 6.5 5M17 6.5a2.5 2.5 0 1 1 0 5M17.5 14.5c2.3.2 3.5 1.6 4 4.5' },
  { key: 'host', family: 'together', name: 'Open Door', desc: 'Schedule {n} sessions for others to join', stat: 'hosted', targets: [3, 10, 25], unit: 'session', icon: 'M3 11l9-7 9 7v9H3zM9.5 20v-6h5v6' },
  { key: 'deep', family: 'together', name: 'Deep Focus', desc: 'Spend {n} hours in rooms, all added up', stat: 'room_mins', targets: [300, 1500, 6000], unit: 'min', icon: 'M6 3h12M6 21h12M7 3c0 5 5 6 5 9s-5 4-5 9M17 3c0 5-5 6-5 9s5 4 5 9' },
  { key: 'fave', family: 'together', name: 'Part of the Furniture', desc: 'Complete {n} co-working sessions', stat: 'sessions', targets: [25, 100, 250], unit: 'session', icon: 'M5 9h11v7a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM16 11h2a2.5 2.5 0 0 1 0 5h-2M9 3v3M12.5 3v3' },
  { key: 'honest', family: 'kind', name: 'Honest Logger', desc: 'Check out with “partly” or “not this time” {n} times', stat: 'honest', targets: [5, 20, 50], unit: 'check-out', icon: 'M4 20l1-4.5L16 4.5l3.5 3.5L8.5 19zM13.5 7l3.5 3.5' },
  { key: 'some', family: 'kind', name: 'Saved for Someday', desc: 'Put a goal on your Someday list', stat: 'someday', targets: [1], icon: 'M6 3h12v18l-6-4.5L6 21z' },
  { key: 'back', family: 'kind', name: 'Welcome Back', desc: 'Return after a week or more away', stat: 'longest_gap', targets: [7], icon: 'M3 18h18M6 18a6 6 0 0 1 12 0M12 9V3.5M9 6l3-2.5L15 6M3.5 11.5L5 12.5M20.5 11.5L19 12.5' },
  { key: 'reset', family: 'kind', name: 'Gentle Reset', desc: 'Move a task to tomorrow instead of forcing it', targets: [1], icon: 'M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z' },
]

/** How a level is saved: 'ten' for the badge itself, then 'ten-2', 'ten-3'. */
const levelKey = (key: string, i: number) => (i ? `${key}-${i + 1}` : key)
export const isLevelUp = (key: string) => key.includes('-')

/** Keys of every level these totals have reached. */
export const earnedBy = (s: BadgeStats) => DEFS.flatMap((d) => (d.stat ? d.targets.flatMap((t, i) => (s[d.stat!] >= t ? [levelKey(d.key, i)] : [])) : []))

const PLURAL: Record<string, string> = { category: 'categories' }
const num = (n: number) => n.toLocaleString('en-GB')
const more = (n: number, unit: string) => `${num(n)} more ${n === 1 ? unit : PLURAL[unit] ?? `${unit}s`}`
const hours = (mins: number) => num(Math.round(mins / 6) / 10)
const progress = (now: number, target: number, unit: string) => unit === '%' ? `${now}% of ${target}%` : unit === 'min' ? `${hours(now)} of ${hours(target)} hours` : `${num(now)} of ${num(target)}${unit === 'day' ? ' days' : ''}`
const toGo = (rest: number, unit: string) => unit === '%' ? `${rest}% more on one goal` : unit === 'min' ? (rest < 60 ? more(rest, 'minute') : `${hours(rest)} more hours`) : more(rest, unit)

export function buildBadges(stats: BadgeStats | null, earned: Record<string, string>): Badge[] {
  return DEFS.map((d) => {
    const { key, name, icon, targets, unit } = d
    const family = FAMILIES.find((f) => f.id === d.family)!
    const total = (d.stat && stats?.[d.stat]) || 0
    const text = (i: number) => d.desc.replace('{n}', unit === 'min' ? hours(targets[i]) : num(targets[i]))
    const dates = targets.map((_, i) => earned[levelKey(key, i)] ?? null)
    const level = dates[0] ? dates.findLastIndex((x) => x) + 1 : 0
    const next = targets[level] // undefined once every level is reached
    const now = Math.min(next ?? 0, total)
    const waiting = d.family === 'kind' ? 'Whenever you need it' : 'Still to come'
    const levels = targets.map((_, i) => ({
      desc: text(i), earnedAt: dates[i],
      status: dates[i] ? `Earned ${shortDate(dates[i]!)}` : i < level ? 'Earned' : i === level && unit && now > 0 ? progress(now, next, unit) : i === level ? waiting : 'Later',
    }))
    const earnedAt = level ? dates[level - 1] : null
    return {
      key, family, name, icon, level, levels, earnedAt, on: level > 0,
      desc: text(Math.max(0, level - 1)),
      left: next === undefined ? '' : unit ? toGo(next - now, unit) : text(level),
      pct: unit && next !== undefined ? Math.round((now / next) * 100) : null,
      status: level > 1 ? `Level ${level} · ${shortDate(earnedAt!)}` : levels[0].status,
    }
  })
}

function shortDate(iso: string) {
  const d = new Date(iso)
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(d.getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' }) })
}

export const latestBadges = (bs: Badge[], n = 3) => bs.filter((b) => b.earnedAt).sort((a, b) => (a.earnedAt! < b.earnedAt! ? 1 : -1)).slice(0, n)
/** What to go for next: badges not earned yet with the most progress, then the next levels of the ones that are. */
export const closestBadges = (bs: Badge[], n = 3) => bs.filter((b) => b.pct !== null).sort((a, b) => Number(a.on) - Number(b.on) || b.pct! - a.pct!).slice(0, n)
