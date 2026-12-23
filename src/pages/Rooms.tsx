import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase, appUrl } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { useLobby } from '../lib/realtime'
import { copyText, useUi } from '../lib/ui'
import { breakFor, downloadIcs, loadRooms, sessionLive, type Room, type Sched } from '../lib/rooms'
import { elapsed, fetchClocks, minsLeft, phaseOf, serverNow, type Clock } from '../lib/rounds'
import { fmtWhen } from '../lib/dates'
import { Calendar, Link as LinkIcon } from '../components/Icons'
import { Faces, PhasePill, RoundBar } from '../components/RoomBits'
import ScheduleSheet from '../components/ScheduleSheet'

export default function Rooms() {
  const { user } = useAuth()
  const { counts, people, total } = useLobby()
  const { say } = useUi()
  const nav = useNavigate()
  const [rooms, setRooms] = useState<Room[]>([])
  const [sched, setSched] = useState<Sched[]>([])
  const [sheet, setSheet] = useState(false)
  const [clocks, setClocks] = useState<Record<string, Clock>>({})
  const [now, setNow] = useState(serverNow())

  const loadSched = useCallback(async () => { const { data } = await supabase.rpc('upcoming_sessions'); setSched((data as Sched[]) || []) }, [])
  useEffect(() => {
    loadRooms().then(setRooms)
    loadSched()
  }, [loadSched, user])
  // Someone arriving or leaving can start or end a round, so look again when the numbers change.
  useEffect(() => {
    const load = () => { if (!document.hidden) fetchClocks().then((c) => { if (c) { setClocks(c); setNow(serverNow()) } }) }
    load()
    const poll = setInterval(load, 20000), tick = setInterval(() => setNow(serverNow()), 1000)
    document.addEventListener('visibilitychange', load)
    return () => { clearInterval(poll); clearInterval(tick); document.removeEventListener('visibilitychange', load) }
  }, [total])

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
        <div><h1 className="h">Co-working</h1><div className="sub" style={{ fontSize: 'var(--fs-md)' }}>Three rooms, one shared clock in each. Text only, no cameras, ever.</div></div>
        <button className="btno round" onClick={() => setSheet(true)}>+ Schedule a session</button>
      </div>
      <div className="eyebrow">Open rooms</div>
      <div className="grid-cards">
        {rooms.map((r) => {
          const p = phaseOf(clocks[r.slug] ?? null, now), n = counts[r.slug] || 0, left = minsLeft(p, now)
          const quiet = p.kind === 'quiet'
          return (
            <article key={r.slug} className="card col" style={{ gap: 14 }}>
              <div className="row between wrap"><h2 className="h" style={{ fontSize: 'var(--fs-lg)' }}>{r.name}</h2><PhasePill phase={p} now={now} /></div>
              <div className="sub">{r.description}</div>
              <RoundBar focus={r.focus} brk={r.brk} done={elapsed(r, p, now)} />
              {quiet ? <div className="sub">Nobody here yet. First one in starts the clock.</div>
                : <div className="row" style={{ minHeight: 36 }}><Faces names={people[r.slug] || []} /><span className="sub">{p.kind === 'break' ? `Next round in ${left} min` : n ? `${n} focusing` : 'Round in progress'}</span></div>}
              <div className="row" style={{ marginTop: 'auto' }}>
                <Link className={`${quiet ? 'btnl' : 'btno'} grow`} to={`/rooms/${r.slug}`}>{quiet ? 'Start a round' : p.kind === 'break' ? 'Join the next round' : `Join for ${left} min`}</Link>
                <button className="btnl plain" onClick={() => copy(`r/${r.slug}`)} aria-label={`Copy invite link for ${r.name}`} title="Copy invite link"><LinkIcon /></button>
              </div>
            </article>
          )
        })}
      </div>
      <div className="eyebrow">Scheduled</div>
      <div className="card" style={{ padding: '4px 18px' }}>
        {sched.length === 0 && <div className="empty">No sessions scheduled yet. Host one and invite a friend.</div>}
        {sched.map((s) => {
          const live = sessionLive(s)
          return (
            <div key={s.id} className="row wrap between" style={{ padding: '12px 0', borderBottom: '1px solid #F3E6D9' }}>
              <div style={{ minWidth: 200 }}>
                <div style={{ fontSize: 'var(--fs-md)', fontWeight: 700 }}>{s.title} {live && <span className="live-dot" style={{ marginLeft: 6 }}>{counts[`s-${s.slug}`] || 0} live</span>}</div>
                <div className="sub" style={{ fontSize: 'var(--fs-sm)' }}>{fmtWhen(s.starts_at)} · {s.duration_min} min + {breakFor(s.duration_min)} min break · {s.visibility === 'public' ? 'Public' : 'Invite only'} · {s.going} going{s.host_name ? ` · hosted by ${s.is_host ? 'you' : s.host_name}` : ''}</div>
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
