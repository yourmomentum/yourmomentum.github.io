import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { colorFor, useLobby } from '../lib/realtime'
import { downloadIcs, lengthText, loadRoom, loadSession, roomSlug, sessionEnd, sessionLive, type Room, type Sched } from '../lib/rooms'
import { supabase } from '../lib/supabase'
import { useUi } from '../lib/ui'
import { fmtWhen } from '../lib/dates'

function Shell({ children }: { children: React.ReactNode }) {
  return <main className="page"><div className="card col sheet-page center">{children}</div></main>
}

export function RoomInvite() {
  const slug = roomSlug(useParams().slug ?? '')
  const { user } = useAuth()
  const { counts } = useLobby()
  const nav = useNavigate()
  const [room, setRoom] = useState<Room | null | undefined>(undefined)
  useEffect(() => { loadRoom(slug).then(setRoom) }, [slug])
  if (room === undefined) return <Shell><div className="sub">Loading…</div></Shell>
  if (!room) return <Shell><h1 className="h title">That room isn't here any more</h1><Link className="btno" to="/rooms">See open rooms</Link></Shell>
  const n = counts[slug] || 0
  return (
    <Shell>
      <span className="logo big">M</span>
      <div className="sub">You're invited to a co-working room</div>
      <h1 className="h">{room.name}</h1>
      <div className="sub">{n ? `${n} working now. ` : ''}{room.focus} min of focus, {room.brk ? `then a ${room.brk} min break` : 'no break'}, on one shared clock. Text only, no cameras.</div>
      {user ? <button className="btno" style={{ width: '100%' }} onClick={() => nav(`/rooms/${slug}`)}>Join the room</button> : (<>
        <button className="btno" style={{ width: '100%' }} onClick={() => nav(`/rooms/${slug}`)}>Join as a guest</button>
        <button className="btnl" style={{ width: '100%' }} onClick={() => nav(`/login?next=/rooms/${slug}`)}>Log in to join and save my sessions</button>
      </>)}
      <Link to="/" className="btn-link quiet">Not now</Link>
    </Shell>
  )
}

export function SessionInvite() {
  const { slug = '' } = useParams()
  const { user } = useAuth()
  const { counts } = useLobby()
  const { say } = useUi()
  const nav = useNavigate()
  const [s, setS] = useState<Sched | null | undefined>(undefined)
  const load = useCallback(() => loadSession(slug).then(setS), [slug])
  useEffect(() => { load() }, [load, user])
  if (s === undefined) return <Shell><div className="sub">Loading…</div></Shell>
  if (!s) return <Shell><h1 className="h title">We couldn't find that session</h1><div className="sub">It may have been cancelled.</div><Link className="btno" to="/rooms">See open rooms</Link></Shell>
  const live = sessionLive(s)
  const over = Date.now() > sessionEnd(s)
  const rsvp = async () => {
    if (!user) { nav(`/login?next=/s/${slug}`); return }
    await supabase.rpc('rsvp_session', { p_slug: slug, p_going: !s.am_going })
    if (!s.am_going) say('You\u2019re going. Add it to your calendar so you get a reminder.')
    load()
  }
  return (
    <Shell>
      <span className="logo big" style={{ background: colorFor(s.host_name || 'M') }}>{(s.host_name || 'M')[0].toUpperCase()}</span>
      <div className="sub">{s.host_name || 'Someone'} invited you to</div>
      <h1 className="h">{s.title}</h1>
      <div className="strong">{fmtWhen(s.starts_at)}, {lengthText(s.duration_min)}</div>
      <div className="sub">{live ? `Happening now${counts[`s-${slug}`] ? `, ${counts[`s-${slug}`]} in the room` : ''}. ` : ''}{s.going} going. Share what you'll work on, focus together, then report back. Text only.</div>
      {over ? <div className="sub"><b>This session has finished.</b> You can still drop into an open room.</div> : (<>
        {live ? <button className="btno" style={{ width: '100%' }} onClick={() => nav(`/rooms/s-${slug}`)}>{user ? 'Join now' : 'Join now as a guest'}</button> : <div className="sub">The room opens 10 minutes before the start.</div>}
        <button className="btnl" style={{ width: '100%' }} onClick={rsvp}>{!user ? 'Log in to RSVP and save my sessions' : s.am_going ? 'Going (tap to cancel)' : 'I\u2019m going'}</button>
        <button className="btn-link" onClick={() => downloadIcs(s)}>Add to my calendar</button>
      </>)}
      <Link to="/rooms" className="btn-link quiet">See all rooms</Link>
    </Shell>
  )
}
