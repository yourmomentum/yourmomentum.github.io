import { supabase } from './supabase'
import { DOORS, type Room } from './rooms'

/* A room runs in rounds: focus, then a break. The database keeps the clock, so everyone in a room sees the same time. */
export type Clock = { slug: string; focus: number; brk: number; start: number | null } // start is in the future while people wait for a round
export type Phase = { kind: 'quiet' | 'soon' | 'focus' | 'break' | 'over'; endsAt: number }
type Row = { slug: string; focus_min: number; break_min: number; round_start: string | null; server_now: string }
const MIN = 60000

// Phones and laptops are often a little off, so times are read against the server's clock.
let offset = 0
export const serverNow = () => Date.now() + offset
const read = (row: Row, sentAt: number): Clock => {
  const back = Date.now()
  offset = new Date(row.server_now).getTime() - (sentAt + back) / 2
  return { slug: row.slug, focus: row.focus_min, brk: row.break_min, start: row.round_start ? new Date(row.round_start).getTime() : null }
}

/** Only this tab knows its id, so nobody else can take it out of a round. */
const memberId = (() => {
  let id = sessionStorage.getItem('ym.member')
  if (!id) { id = crypto.randomUUID(); sessionStorage.setItem('ym.member', id) }
  return id
})()

export async function fetchClocks(): Promise<Record<string, Clock> | null> {
  const t = Date.now()
  const { data } = await supabase.rpc('room_clocks')
  return data ? Object.fromEntries((data as Row[]).map((r) => [r.slug, read(r, t)])) : null
}
export async function fetchClock(slug: string): Promise<Clock | null> {
  const t = Date.now()
  const { data } = await supabase.rpc('room_clock', { p_slug: slug })
  return data?.[0] ? read(data[0] as Row, t) : null
}
export async function joinRound(slug: string): Promise<Clock | null> {
  const t = Date.now()
  const { data } = await supabase.rpc('join_round', { p_slug: slug, p_member: memberId })
  return data?.[0] ? read(data[0] as Row, t) : null
}
export const leaveRound = async (slug: string) => { await supabase.rpc('leave_round', { p_slug: slug, p_member: memberId }) }
/** False only when the room has moved on without us. A failed request counts as still in. */
export async function rejoinRound(slug: string, start: number) {
  const { data } = await supabase.rpc('rejoin_round', { p_slug: slug, p_member: memberId, p_start: new Date(start).toISOString() })
  return data !== false
}
/** Leaving by closing the tab: an ordinary request would be cancelled with the page. */
export function leaveOnClose(slug: string) {
  const { supabaseUrl, supabaseKey } = supabase as unknown as { supabaseUrl: string; supabaseKey: string }
  fetch(`${supabaseUrl}/rest/v1/rpc/leave_round`, { method: 'POST', keepalive: true, headers: { apikey: supabaseKey, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_slug: slug, p_member: memberId }) }).catch(() => {})
}

export function phaseOf(c: Clock | null, now: number, startsAt: Room['startsAt'] = null): Phase {
  const quiet: Phase = startsAt && now >= startsAt ? { kind: 'over', endsAt: 0 } : { kind: 'quiet', endsAt: 0 }
  if (!c?.start) return quiet
  const focusEnd = c.start + c.focus * MIN, end = focusEnd + c.brk * MIN
  if (now < c.start) return { kind: c.start === startsAt ? 'soon' : 'break', endsAt: c.start }
  if (now < focusEnd) return { kind: 'focus', endsAt: focusEnd }
  if (now < end) return { kind: 'break', endsAt: end }
  return quiet
}
export const minsLeft = (p: Phase, now: number) => Math.max(1, Math.ceil((p.endsAt - now) / MIN))
export const doorsOpen = (startsAt: Room['startsAt'], now: number) => !startsAt || now >= startsAt - DOORS
/** Minutes gone in the whole round, focus and break together. */
export const elapsed = (c: { focus: number; brk: number }, p: Phase, now: number) =>
  p.kind === 'focus' ? c.focus - (p.endsAt - now) / MIN : p.kind === 'break' ? c.focus + c.brk - (p.endsAt - now) / MIN : 0
