import { supabase, appUrl } from './supabase'

export type Room = { slug: string; name: string; description: string; rhythm: string; default_len: number }
export type Sched = { id: string; slug: string; title: string; description: string; starts_at: string; duration_min: number; visibility: 'public' | 'invite'; host_name: string; going: number; is_host: boolean; am_going: boolean }

export async function loadRoom(slug: string): Promise<Room | null> {
  if (slug.startsWith('s-')) {
    const s = await loadSession(slug.slice(2))
    return s ? { slug, name: s.title, description: `Scheduled session hosted by ${s.host_name || 'a Momentum member'}.`, rhythm: `${s.duration_min} min`, default_len: s.duration_min } : null
  }
  const { data } = await supabase.from('rooms').select('slug, name, description, rhythm, default_len').eq('slug', slug).maybeSingle()
  return data
}

export async function loadSession(slug: string): Promise<Sched | null> {
  const { data } = await supabase.rpc('session_by_slug', { p_slug: slug })
  return (data?.[0] as Sched) || null
}

export const sessionLive = (s: Sched) => { const st = new Date(s.starts_at).getTime(), now = Date.now(); return now >= st - 10 * 60000 && now <= st + s.duration_min * 60000 }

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
