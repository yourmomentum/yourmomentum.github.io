import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { PENDING_KEY, TOP, useData, type PendingRoom } from '../lib/data'
import { loadRoom, roomSlug, type Room as RoomT } from '../lib/rooms'
import { doorsOpen, elapsed, fetchClock, joinRound, leaveOnClose, leaveRound, minsLeft, phaseOf, rejoinRound, serverNow, type Clock } from '../lib/rounds'
import { clientId, useRoom, type Member, type Result } from '../lib/realtime'
import { appUrl } from '../lib/supabase'
import { fmtTime, fmtWhen } from '../lib/dates'
import { copyText, useUi } from '../lib/ui'
import { playNow, planCues, setSound, soundOn, unlockSound } from '../lib/sounds'
import { Speaker } from '../components/Icons'
import { Avatar, Faces, PhasePill, RoomStage, RoundBar } from '../components/RoomBits'

const MIN = 60000
const LINGER = 5 * MIN // a room without a break still leaves time to see how everyone did, and cheer
const SAVED = 'ym.round'
// The round I'm in, or waiting for. did: how my last round went, shown while I wait for the next.
// taskId: the Top 3 task my line came from. ticked: the points it gave when checking out finished it.
type Mine = { slug: string; start: number; focus: number; brk: number; intent: string; joinedAt: number; result: Result | null; did: Member['did']; taskId?: string; ticked?: number }
const PTS: Record<Result, number> = { done: 25, part: 20, not: 10 } // what saveRoomSession gives
const RES: Record<Result, [string, string]> = {
  done: ['You did it.', 'That\u2019s momentum.'],
  part: ['Progress counts.', 'Partly done is still forward.'],
  not: ['Thanks for being honest.', 'Showing up is half of it. Try something smaller next.'],
}
const HOW: Record<Result, string> = { done: 'Done', part: 'Partly', not: 'Not this time' }
const asLine = (label: string) => label.slice(0, 140).trim()
const names = (n: string[]) => (n.length > 3 ? `${n[0]}, ${n[1]} and ${n.length - 2} others` : n.length > 1 ? `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}` : n[0])
const notify = (text: string) => { try { if (document.hidden && 'Notification' in window && Notification.permission === 'granted') new Notification(text) } catch { /* ignore */ } }
const loadSaved = (slug: string): Mine | null => {
  try { const s = JSON.parse(sessionStorage.getItem(SAVED) || 'null') as Mine | null; return s?.slug === slug && Date.now() - s.start < 12 * 60 * MIN ? s : null } catch { return null }
}

export default function Room() {
  const slug = roomSlug(useParams().slug ?? '')
  return <RoomView key={slug} slug={slug} />
}

function RoomView({ slug }: { slug: string }) {
  const { user, displayName, guestName, setGuestName, hasName, isAnon, setName } = useAuth()
  const data = useData()
  const { say, celebrate, hold } = useUi()
  const nav = useNavigate()
  const [room, setRoom] = useState<RoomT | null | undefined>(undefined)
  const [clock, setClock] = useState<Clock | null>(null)
  const [mine, setMine] = useState<Mine | null>(() => loadSaved(slug))
  const [picking, setPicking] = useState(false) // choosing a line for the next round, or another one for this round
  const [early, setEarly] = useState(false)
  const [draft, setDraft] = useState('')
  const [nameDraft, setNameDraft] = useState(guestName)
  const [busy, setBusy] = useState(false)
  const [cheered, setCheered] = useState<Record<string, true>>({})
  const [sound, setSoundState] = useState(soundOn())
  const [now, setNow] = useState(serverNow())

  useEffect(() => { loadRoom(slug).then(setRoom) }, [slug])
  useEffect(() => { const i = setInterval(() => setNow(serverNow()), 500); return () => clearInterval(i) }, [])
  useEffect(() => { if (mine) sessionStorage.setItem(SAVED, JSON.stringify(mine)); else sessionStorage.removeItem(SAVED) }, [mine])

  const focusEnd = mine ? mine.start + mine.focus * MIN : 0
  const roundEnd = mine ? focusEnd + mine.brk * MIN : 0
  const view = !mine || picking ? 'join' : now < mine.start ? 'wait' : !mine.result ? (early || now >= focusEnd ? 'checkout' : 'focus') : 'break'

  // A new badge can wait for the break too.
  const busyView = view === 'focus' || view === 'checkout'
  useEffect(() => { if (busyView) return hold() }, [busyView, hold])

  // Chimes at the start, halfway and end of my round. They stop once I've checked out, and carry on if I open another page.
  useEffect(() => {
    if (!mine || mine.result) { planCues([]); return }
    const end = mine.start + mine.focus * MIN
    planCues([{ at: mine.start, chime: 'start' }, { at: (mine.start + end) / 2, chime: 'half' }, { at: end, chime: 'end' }])
  }, [mine])

  // The round is over and I didn't stay for the next one.
  const goneAt = roundEnd + (mine?.brk ? 0 : LINGER)
  useEffect(() => { if (mine?.result && now >= goneAt) { setMine(null); setPicking(false); setCheered({}) } }, [mine, now, goneAt])
  const watching = view === 'focus' || view === 'wait' ? view : null
  useEffect(() => {
    if (watching === 'focus') return () => notify('Time\u2019s up. Did you do it?')
    if (watching === 'wait') return () => notify('Your round is starting.')
  }, [watching])

  // A reload or a closed tab says goodbye to the room, so say hello again on the way back in.
  const start = mine?.start
  useEffect(() => {
    if (!start) return
    const bye = () => leaveOnClose(slug)
    const back = () => rejoinRound(slug, start).then((ok) => {
      if (ok) return
      setMine((m) => (m && (m.result || serverNow() < m.start + m.focus * MIN) ? null : m)); setPicking(false)
      say('The room moved on to a new round. Jump back in.')
    })
    const show = (e: PageTransitionEvent) => { if (e.persisted) back() }
    back()
    window.addEventListener('pagehide', bye); window.addEventListener('pageshow', show)
    return () => { window.removeEventListener('pagehide', bye); window.removeEventListener('pageshow', show) }
  }, [slug, start, say])

  const name = hasName ? displayName : guestName
  const did = mine ? (mine.result ? { intent: mine.intent, result: mine.result } : mine.did) : null
  const status: Member['status'] = !mine ? 'focus' : mine.result ? 'out' : now < mine.start ? 'wait' : now < focusEnd && !early ? 'focus' : 'check'
  const me = room && name && mine ? { name, intent: mine.intent, status, did: status === 'focus' ? null : did, loggedIn: !!user } : null
  const { members, cheers, cheersForMe, cheer } = useRoom(room ? slug : null, me)
  const others = useMemo(() => members.filter((m) => m.key !== clientId), [members])
  useEffect(() => { if (cheersForMe) say(`${cheersForMe.from} cheered you on!`) }, [cheersForMe, say])

  const phase = phaseOf(clock, now, room?.startsAt)
  // On the join screen, keep the room's clock fresh: people coming, going, or a round turning over can all change it.
  const look = useCallback(() => { fetchClock(slug).then((c) => { if (c) { setClock(c); setNow(serverNow()) } }) }, [slug])
  useEffect(() => {
    if (view !== 'join') return
    look()
    const i = setInterval(look, 15000)
    document.addEventListener('visibilitychange', look)
    return () => { clearInterval(i); document.removeEventListener('visibilitychange', look) }
  }, [view, look, others.length, phase.kind])

  if (room === undefined) return <main className="page"><div className="empty">Opening the room…</div></main>
  if (room === null) return <main className="page"><div className="card empty">This room doesn't exist any more. <Link to="/rooms">See open rooms</Link></div></main>

  const join = async () => {
    const line = draft.trim(), n = nameDraft.trim()
    if (!hasName && !n) { say('Add your first name so the room knows who\u2019s here.'); return }
    if (!line) { say('Write one line about what you\u2019ll work on.'); return }
    unlockSound()
    setBusy(true)
    const c = await joinRound(slug)
    setBusy(false)
    if (!c?.start) { say('Could not join just now. Try again?'); look(); return }
    if (!hasName) { if (user) setName(n); else setGuestName(n) }
    const t = serverNow()
    setNow(t); setClock(c); setEarly(false); setPicking(false); setDraft('')
    setMine({ slug, start: c.start, focus: c.focus, brk: c.brk, intent: line, joinedAt: t, result: null, did: c.start > t ? did : null, taskId: data.todayTasks.find((x) => !x.done_at && asLine(x.label) === line)?.id })
    if (c.start <= t) playNow('start')
    data.awardBadge('hello')
    try { if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission() } catch { /* ignore */ }
  }
  // The Top 3 task behind my line, if it's still open.
  const task = mine?.taskId ? data.tasks.find((t) => t.id === mine.taskId && !t.done_at) : undefined
  const finish = async (result: Result) => {
    if (!mine || mine.result) return
    const worked = (Math.min(serverNow(), focusEnd) - Math.max(mine.joinedAt, mine.start)) / MIN
    const ticks = result === 'done' ? task : undefined
    setMine({ ...mine, result, ticked: ticks?.pts }); setEarly(false); setCheered({})
    const p: PendingRoom = { room_slug: slug, room_name: room.name, intent: mine.intent, length_min: Math.max(1, Math.round(worked)), result }
    if (user) {
      const first = data.sessions.length + 1 < 3
      // Finishing the last of the Top 3 has its own celebration, and one is enough.
      const clearsTop3 = !!ticks && data.todayTasks.length === TOP && data.todayTasks.every((t) => t.done_at || t.id === ticks.id)
      await data.saveRoomSession(p, ticks)
      if (result === 'done' && first && !clearsTop3) celebrate({ tag: `Session complete · +${PTS.done} pts`, title: 'Intent delivered.', text: `"${mine.intent}" is done. That\u2019s what showing up looks like.`, btn: 'Love it' })
    } else localStorage.setItem(PENDING_KEY, JSON.stringify(p))
  }
  const leave = async () => { planCues([]); await leaveRound(slug); setMine(null); nav('/rooms') }
  const pickAgain = () => { if (mine) setClock({ slug, focus: mine.focus, brk: mine.brk, start: mine.start }); setDraft(mine && !mine.result ? mine.intent : ''); setPicking(true) }
  const copyInvite = async () => { const url = appUrl(slug.startsWith('s-') ? `s/${slug.slice(2)}` : `r/${slug}`); const ok = await copyText(url); say(ok ? 'Invite link copied. Friends can join as guests.' : url) }
  const doCheer = (m: Member) => { cheer(m); setCheered((c) => ({ ...c, [m.key]: true })); say(`You cheered ${m.name}.`) }

  const line = mine && <div className="my-line"><div className="eyebrow">Your line</div>{mine.intent}</div>
  const invite = <button className="btnl" onClick={copyInvite}>Copy invite link</button>
  const secs = (until: number) => Math.max(0, Math.ceil((until - now) / 1000))

  if (view === 'join') {
    const left = minsLeft(phase, now)
    const open = doorsOpen(room.startsAt, now) && phase.kind !== 'over'
    const top3 = data.todayTasks.filter((t) => !t.done_at)
    const back = room.startsAt ? null : phase.kind === 'focus' && !room.brk ? 'No break in this room. Go again as often as you like.' : phase.kind === 'focus' ? `Then a ${room.brk} min break together. The next full round starts at ${fmtTime(new Date(phase.endsAt + room.brk * MIN))}.` : null
    return (
      <main className="page">
        <div className="grid-2">
          <section className="card col" style={{ gap: 16 }}>
            {picking && mine ? <button className="btn-link" style={{ alignSelf: 'flex-start' }} onClick={() => setPicking(false)}>← Back to the room</button> : <Link to="/rooms" className="btn-link" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}>← All rooms</Link>}
            <h1 className="h" style={{ fontSize: 'var(--fs-page)', overflowWrap: 'anywhere' }}>{room.name}</h1>
            <div className="row between wrap"><PhasePill phase={phase} now={now} /><span className="sub">{phase.kind === 'focus' ? `Ends ${fmtTime(new Date(phase.endsAt))}` : phase.kind === 'break' ? `Next round ${fmtTime(new Date(phase.endsAt))}` : ''}</span></div>
            <RoundBar focus={room.focus} brk={room.brk} done={elapsed(room, phase, now)} />
            {phase.kind === 'over' ? <><div className="sub">This session has finished. You can still drop into an open room.</div><Link className="btno" to="/rooms">See open rooms</Link></>
              : !open ? <div className="sub" style={{ fontSize: 'var(--fs-md)' }}>Starts {fmtWhen(new Date(room.startsAt!).toISOString())}. The room opens 10 minutes before.</div>
              : (
                <form className="col" style={{ gap: 14 }} onSubmit={(e) => { e.preventDefault(); if (!busy) join() }}>
                  {phase.kind === 'quiet' && <div className="sub" style={{ fontSize: 'var(--fs-md)' }}>Nobody's here yet, so you start the clock. Anyone who joins later lands in your round.</div>}
                  {!hasName && <div className="col" style={{ gap: 7 }}><label htmlFor="gn" style={{ fontSize: 'var(--fs-sm)', fontWeight: 700 }}>Your first name</label><input id="gn" className="field" value={nameDraft} onChange={(e) => setNameDraft(e.target.value)} maxLength={40} autoComplete="given-name" placeholder="So the room can cheer you on" /></div>}
                  <div className="col" style={{ gap: 7 }}><label htmlFor="intent" style={{ fontSize: 'var(--fs-sm)', fontWeight: 700 }}>What will you work on?</label><input id="intent" className="field" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="One line the room can see" maxLength={140} autoComplete="off" /></div>
                  {top3.length > 0 && <div className="col" style={{ gap: 8 }}><div className="sub">Or pick from your Top 3</div>{top3.map((t) => <button key={t.id} type="button" aria-pressed={draft.trim() === asLine(t.label)} className={`pick ${draft.trim() === asLine(t.label) ? 'on' : ''}`} onClick={() => setDraft(asLine(t.label))}>{t.label}</button>)}</div>}
                  <button className="btno" disabled={busy}>{phase.kind === 'focus' ? `Join for ${left} min` : phase.kind === 'quiet' ? `Start a ${room.focus} min round` : phase.kind === 'soon' ? 'Save my place' : 'I\u2019m in for the next round'}</button>
                  {back && <div className="sub" style={{ textAlign: 'center' }}>{back}</div>}
                  {(!user || isAnon) && !picking && <div className="sub" style={{ fontSize: 'var(--fs-sm)' }}>{user ? 'No account needed. Your sessions save on this device.' : <>Guests can join freely. <Link to={`/login?next=/rooms/${slug}`}>Log in</Link> to save sessions and earn badges.</>}</div>}
                </form>
              )}
          </section>
          <section className="card col" style={{ gap: 14 }}>
            <div className="eyebrow">{phase.kind === 'focus' ? 'Focusing now' : 'In the room'}</div>
            {others.length === 0 && <div className="sub">{phase.kind === 'focus' ? 'A round is running, but nobody is on screen right now.' : 'Nobody\u2019s here yet. Bring a friend with the invite link.'}</div>}
            {others.map((p) => <Person key={p.key} p={p} />)}
            {invite}
          </section>
        </div>
      </main>
    )
  }

  if (view === 'checkout') {
    const out = others.filter((o) => o.did && o.status !== 'focus').map((o) => o.name)
    return (
      <main className="page">
        <section className="card col" style={{ maxWidth: 560, margin: '20px auto', gap: 14, width: '100%' }}>
          <div className="row between">
            {now < focusEnd ? <span className="phase focus">Finishing early</span> : <span className="phase break">{now < roundEnd ? 'Break started' : 'Round finished'}</span>}
            {now >= focusEnd && now < roundEnd && <span className="sub">{Math.floor(secs(roundEnd) / 60)}:{String(secs(roundEnd) % 60).padStart(2, '0')} left</span>}
          </div>
          <div><h1 className="h" style={{ fontSize: 'var(--fs-page)' }}>Did you do it?</h1><div className="sub" style={{ fontSize: 'var(--fs-md)', marginTop: 6 }}>An honest answer is always a good answer.</div></div>
          {line}
          <button className="btno" style={{ background: '#1E7A4D' }} onClick={() => finish('done')}>Yes, done</button>
          {task && <div className="sub" style={{ textAlign: 'center', marginTop: -6 }}>This ticks it off your Top 3 too.</div>}
          <button className="btnl" onClick={() => finish('part')}>Partly</button>
          <button className="btnl plain" onClick={() => finish('not')}>Not this time</button>
          {now < focusEnd && <button className="btn-link" onClick={() => setEarly(false)}>Back to focusing</button>}
          {now >= focusEnd && out.length > 0 && <div className="row"><Faces names={out} /><span className="sub">{names(out)} checked out</span></div>}
        </section>
      </main>
    )
  }

  // In the room: focusing, on the break, or waiting for the next round. Cheers wait for the break so focus stays quiet.
  const focusing = now >= mine!.start && now < focusEnd
  const until = view === 'wait' ? mine!.start : focusing ? focusEnd : roundEnd
  const soon = view === 'wait' && mine!.start === room.startsAt
  const noBreak = view === 'break' && !mine!.brk && !focusing // finished, with no break to count down
  const toggleSound = () => { setSound(!sound); setSoundState(!sound) }
  return (
    <main className="page">
      <div className="row between wrap"><h1 className="h" style={{ fontSize: 'var(--fs-page)', minWidth: 0, overflowWrap: 'anywhere' }}>{room.name}</h1>{focusing ? <span className="phase focus">{others.filter((o) => o.status === 'focus').length + (view === 'focus' ? 1 : 0)} focusing</span> : <span className="phase break">{soon ? 'Starting soon' : noBreak ? 'Round finished' : 'On a break'}</span>}</div>
      <div className="grid-2">
        <div className="col" style={{ gap: 16 }}>
          <RoomStage kind={focusing ? 'focus' : 'break'} done={noBreak} label={focusing ? 'Focus' : soon ? 'Starts in' : noBreak ? 'Round' : 'Break'} secs={secs(until)} total={(focusing ? mine!.focus : soon ? 10 : mine!.brk) * 60} foot={noBreak ? 'No break here' : focusing ? `${mine!.brk ? 'Break' : 'Ends'} at ${fmtTime(new Date(focusEnd))}` : `${soon ? 'Starts' : 'Next round'} ${fmtTime(new Date(until))}`} others={others} />
          {view === 'break' && mine!.result && (
            <div className="row" role="status" style={{ background: '#DDF3E6', color: '#155A39', borderRadius: 16, padding: '14px 18px', fontSize: 'var(--fs-md)', fontWeight: 700 }}>
              <span className="grow">{RES[mine!.result][0]} {cheersForMe ? `${cheersForMe.from} cheered you on.` : RES[mine!.result][1]}{mine!.ticked ? <span style={{ display: 'block', fontSize: 'var(--fs-sm)', fontWeight: 600, marginTop: 2 }}>Ticked off your Top 3 too, +{mine!.ticked} pts.</span> : null}</span>{user && <span style={{ whiteSpace: 'nowrap', fontWeight: 800 }}>+{PTS[mine!.result]} pts</span>}
            </div>
          )}
          {view === 'wait' && <div style={{ background: '#DDF3E6', color: '#155A39', borderRadius: 16, padding: '14px 18px', fontSize: 'var(--fs-md)', fontWeight: 700 }}>{soon ? 'Your place is saved.' : 'You\u2019re in for the next round.'} It starts by itself.</div>}
          {view !== 'break' && line}
          {view === 'break' && !user && (
            <div className="my-line col" style={{ gap: 10 }}><span>You joined as a guest</span><span className="sub">Log in to save this session to your Weekly Receipt and count it towards badges.</span><button className="btno" onClick={() => nav('/login?mode=signup&next=/progress')}>Log in to save</button></div>
          )}
        </div>
        <div className="col" style={{ gap: 12 }}>
          <section className="card col" style={{ gap: 14 }}>
            <div className="eyebrow">{focusing || soon ? 'In the room' : 'How the room did'}</div>
            {others.length === 0 && <div className="sub">It's just you for now, and that still counts. Bring a friend with the invite link.</div>}
            {others.map((p) => <Person key={p.key} p={p} onCheer={!focusing && p.did ? () => doCheer(p) : undefined} cheered={cheered[p.key]} />)}
            {!focusing && cheers.map((c) => <div key={c.id} className="sub" style={{ fontSize: 'var(--fs-sm)' }}><b style={{ color: '#2A1D14' }}>{c.from}</b> cheered {c.to}</div>)}
            {focusing && others.length > 0 && <div className="sub" style={{ fontSize: 'var(--fs-sm)' }}>Cheers open {mine!.brk ? 'at the break' : 'when the round ends'}, so focus time stays quiet.</div>}
            <div className="row between wrap"><button className="btn-link" onClick={copyInvite}>Copy invite link</button><button className="pill" aria-pressed={sound} onClick={toggleSound}><Speaker on={sound} /> Sound {sound ? 'on' : 'off'}</button></div>
          </section>
          {view === 'focus' && <button className="btnl" onClick={() => setEarly(true)}>I finished early</button>}
          {view === 'break' && <button className="btno" onClick={pickAgain}>{focusing ? 'Pick another line' : noBreak ? 'Go again' : 'I\u2019m in for the next round'}</button>}
          {view === 'wait' && <button className="btnl" onClick={pickAgain}>Change my line</button>}
          <button className="btnl plain" onClick={leave}>{view === 'break' ? 'Leave for now' : 'Leave the room'}</button>
        </div>
      </div>
    </main>
  )
}

function Person({ p, onCheer, cheered }: { p: Member; onCheer?: () => void; cheered?: boolean }) {
  return (
    <div className="row" style={{ gap: 12 }}>
      <Avatar name={p.name} />
      <div className="grow" style={{ minWidth: 0, overflowWrap: 'anywhere' }}>
        <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 700 }}>{p.name}{p.status === 'wait' && p.did ? <span className="sub"> · in for the next round</span> : null}</div>
        <div className="sub">{p.did ? <>{p.did.intent} <span className={`how ${p.did.result}`}>{HOW[p.did.result]}</span></> : p.status === 'check' ? 'Checking out' : p.intent}</div>
      </div>
      {onCheer && <button className={`pill ${cheered ? 'on' : ''}`} style={{ minHeight: 44 }} onClick={onCheer} disabled={cheered} aria-label={`Cheer ${p.name}`}>{cheered ? 'Cheered' : 'Cheer'}</button>}
    </div>
  )
}
