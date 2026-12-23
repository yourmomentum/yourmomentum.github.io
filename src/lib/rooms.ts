import { supabase, appUrl } from './supabase'

export type Room = { slug: string; name: string; description: string; focus: number; brk: number; startsAt: number | null } // startsAt: scheduled sessions only
export type Sched = { id: string; slug: string; title: string; description: string; starts_at: string; duration_min: number; visibility: 'public' | 'invite'; host_name: string; going: number; is_host: boolean; am_going: boolean }

/** Minutes of break after a round. Keep in step with room_break_min() in the database. */
export const breakFor = (focus: number) => (focus <= 10 ? 0 : focus <= 25 ? 5 : focus <= 50 ? 10 : 15)
/** "25 min + 5 min break", or "10 min, no break". */
export const lengthText = (focus: number) => `${focus} min${breakFor(focus) ? ` + ${breakFor(focus)} min break` : ', no break'}`
export const LENGTHS = [{ name: 'Tiny Win', focus: 10 }, { name: 'Quick Start', focus: 25 }, { name: 'Deep Work', focus: 50 }, { name: 'Long Haul', focus: 90 }]

// Rooms were renamed when they moved to a shared clock. Invite links sent before that still work.
const OLD_SLUGS: Record<string, string> = { 'morning-deep-work': 'deep-work', 'evening-wind-down': 'deep-work', 'founders-focus-hour': 'long-haul', 'quick-25s': 'quick-start' }
export const roomSlug = (slug: string) => OLD_SLUGS[slug] ?? slug

type RoomRow = { slug: string; name: string; description: string; default_len: number }
const toRoom = (r: RoomRow): Room => ({ slug: r.slug, name: r.name, description: r.description, focus: r.default_len, brk: breakFor(r.default_len), startsAt: null })
const ROOM_COLS = 'slug, name, description, default_len'

export async function loadRooms(): Promise<Room[]> {
  const { data } = await supabase.from('rooms').select(ROOM_COLS).order('sort')
  return ((data as RoomRow[]) || []).map(toRoom)
}

export async function loadRoom(slug: string): Promise<Room | null> {
  if (slug.startsWith('s-')) {
    const s = await loadSession(slug.slice(2))
    return s ? { slug, name: s.title, description: `Scheduled session hosted by ${s.host_name || 'a Momentum member'}.`, focus: s.duration_min, brk: breakFor(s.duration_min), startsAt: new Date(s.starts_at).getTime() } : null
  }
  const { data } = await supabase.from('rooms').select(ROOM_COLS).eq('slug', slug).maybeSingle()
  return data ? toRoom(data as RoomRow) : null
}

export async function loadSession(slug: string): Promise<Sched | null> {
  const { data } = await supabase.rpc('session_by_slug', { p_slug: slug })
  return (data?.[0] as Sched) || null
}

/** Doors open this long before a scheduled session starts. */
export const DOORS = 10 * 60000
export const sessionEnd = (s: Sched) => new Date(s.starts_at).getTime() + (s.duration_min + breakFor(s.duration_min)) * 60000
export const sessionLive = (s: Sched) => { const st = new Date(s.starts_at).getTime(), now = Date.now(); return now >= st - DOORS && now <= sessionEnd(s) }

export function downloadIcs(s: Sched) {
  const f = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
  const st = new Date(s.starts_at), en = new Date(st.getTime() + s.duration_min * 60000)
  const url = appUrl(`s/${s.slug}`)
  const esc = (t: string) => t.replace(/[\\,;]/g, (m) => `\\${m}`).replace(/\n/g, '\\n')
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Your Momentum//EN', 'BEGIN:VEVENT', `UID:${s.id}@yourmomentum`, `DTSTAMP:${f(new Date())}`, `DTSTART:${f(st)}`, `DTEND:${f(en)}`,
    `SUMMARY:${esc(s.title)} (Your Momentum co-working)`, `DESCRIPTION:${esc(`Text-only co-working room. Join here: ${url}`)}`, `URL:${url}`,
    'BEGIN:VALARM', 'TRIGGER:-PT10M', 'ACTION:DISPLAY', 'DESCRIPTION:Co-working starts in 10 minutes', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }))
  a.download = `${s.title.replace(/[^\w]+/g, '-').toLowerCase() || 'session'}.ics`
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
