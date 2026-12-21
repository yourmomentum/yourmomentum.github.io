import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase, appUrl } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { useLobby } from '../lib/realtime'
import { copyText, useUi } from '../lib/ui'
import { downloadIcs, sessionLive, type Room, type Sched } from '../lib/rooms'
import { fmtWhen } from '../lib/dates'
import { Calendar, Link as LinkIcon } from '../components/Icons'
import ScheduleSheet from '../components/ScheduleSheet'

export default function Rooms() {
  const { user } = useAuth()
  const { counts } = useLobby()
  const { say } = useUi()
  const nav = useNavigate()
  const [rooms, setRooms] = useState<Room[]>([])
  const [sched, setSched] = useState<Sched[]>([])
  const [sheet, setSheet] = useState(false)

  const loadSched = useCallback(async () => { const { data } = await supabase.rpc('upcoming_sessions'); setSched((data as Sched[]) || []) }, [])
  useEffect(() => {
    supabase.from('rooms').select('slug, name, description, rhythm, default_len').order('sort').then(({ data }) => setRooms(data || []))
    loadSched()
  }, [loadSched, user])

  const copy = async (path: string) => { const ok = await copyText(appUrl(path)); say(ok ? 'Invite link copied. Friends can join as guests.' : appUrl(path)) }
  const rsvp = async (s: Sched) => {
    if (!user) { nav(`/login?next=/s/${s.slug}`); return }
    await supabase.rpc('rsvp_session', { p_slug: s.slug, p_going: !s.am_going })
    if (!s.am_going) say('You\u2019re going. Add it to your calendar for a reminder.')
    loadSched()
  }

  return (
    <main className="page">
      <div className="page-head">
        <div><h1 className="h">Co-working</h1><div className="sub" style={{ fontSize: 15 }}>Text-only rooms. Share one line, focus together, check out honestly. No cameras, ever.</div></div>
        <button className="btno round" onClick={() => setSheet(true)}>+ Schedule a session</button>
      </div>
      <div className="eyebrow">Open rooms</div>
      <div className="grid-cards">
        {rooms.map((r) => (
          <article key={r.slug} className="card col" style={{ gap: 12 }}>
            <div className="row between">{counts[r.slug] ? <span className="live-dot">{counts[r.slug]} live</span> : <span className="pill sm" style={{ background: '#FBF4EC', color: '#6E6054' }}>Quiet right now</span>}<span style={{ fontSize: 12, fontWeight: 700, color: '#8A7B6E' }}>{r.rhythm}</span></div>
            <h2 className="h" style={{ fontSize: 21 }}>{r.name}</h2>
            <div className="sub">{r.description}</div>
            <div className="row" style={{ marginTop: 'auto' }}><Link className="btno grow" to={`/rooms/${r.slug}`}>Join room</Link><button className="btnl" onClick={() => copy(`r/${r.slug}`)}><LinkIcon /> Copy invite</button></div>
          </article>
        ))}
      </div>
      <div className="eyebrow">Scheduled</div>
      <div className="card" style={{ padding: '8px 22px' }}>
        {sched.length === 0 && <div className="empty">No sessions scheduled yet. Host one and invite a friend.</div>}
        {sched.map((s) => {
          const live = sessionLive(s)
          return (
            <div key={s.id} className="row wrap between" style={{ padding: '14px 0', borderBottom: '1px solid #F3E6D9' }}>
              <div style={{ minWidth: 200 }}>
                <div style={{ fontSize: 16, fontWeight: 700 }}>{s.title} {live && <span className="live-dot" style={{ marginLeft: 6 }}>{counts[`s-${s.slug}`] || 0} live</span>}</div>
                <div className="sub" style={{ fontSize: 13 }}>{fmtWhen(s.starts_at)} · {s.duration_min} min · {s.visibility === 'public' ? 'Public' : 'Invite only'} · {s.going} going{s.host_name ? ` · hosted by ${s.is_host ? 'you' : s.host_name}` : ''}</div>
              </div>
              <div className="row wrap" style={{ gap: 6 }}>
                {live && <Link className="pill dark" to={`/rooms/s-${s.slug}`}>Join now</Link>}
                <button className={`pill ${s.am_going ? 'on' : ''}`} onClick={() => rsvp(s)}>{s.am_going ? 'Going ✓' : 'I\u2019m going'}</button>
                <button className="pill" onClick={() => downloadIcs(s)} aria-label={`Add ${s.title} to calendar`}><Calendar /> <span className="hide-sm">Calendar</span></button>
                <button className="pill" onClick={() => copy(`s/${s.slug}`)} aria-label={`Copy invite link for ${s.title}`}><LinkIcon /> <span className="hide-sm">Invite</span></button>
              </div>
            </div>
          )
        })}
      </div>
      {sheet && <ScheduleSheet onClose={() => setSheet(false)} onCreated={loadSched} />}
    </main>
  )
}
