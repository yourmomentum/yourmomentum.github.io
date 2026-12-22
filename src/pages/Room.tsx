import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { PENDING_KEY, useData, type PendingRoom } from '../lib/data'
import { loadRoom, type Room as RoomT } from '../lib/rooms'
import { clientId, colorFor, initial, useRoom, type Member } from '../lib/realtime'
import { appUrl } from '../lib/supabase'
import { copyText, useUi } from '../lib/ui'

type Stage = 'intent' | 'focus' | 'checkin' | 'result'
type Saved = { slug: string; intent: string; len: number; endsAt: number; stage: Stage }
const SEATS = ['left: 8%; top: 9%', 'left: 44%; top: 3%', 'right: 8%; top: 9%', 'left: 3%; top: 44%', 'right: 3%; top: 44%', 'left: 14%; bottom: 7%', 'left: 44%; bottom: 3%', 'right: 14%; bottom: 7%']
const seatStyle = (s: string) => Object.fromEntries(s.split(';').map((p) => p.split(':').map((x) => x.trim())).filter((p) => p[0]))
const RES = { done: ['You did it!', 'Intent set, intent delivered. That\u2019s momentum.'], part: ['Progress counts.', 'Partly done is still forward. Carry the rest into tomorrow.'], not: ['Thanks for being honest.', 'Showing up is half of it. Shrink the task and try again tomorrow.'] } as const

export default function Room() {
  const { slug = '' } = useParams()
  const { user, displayName, guestName, setGuestName, hasName, isAnon, setName } = useAuth()
  const data = useData()
  const { say, celebrate } = useUi()
  const nav = useNavigate()
  const saved: Saved | null = useMemo(() => { try { const s = JSON.parse(sessionStorage.getItem('ym.room') || 'null'); return s?.slug === slug ? s : null } catch { return null } }, [slug])
  const [room, setRoom] = useState<RoomT | null | undefined>(undefined)
  const [stage, setStage] = useState<Stage>(saved?.stage ?? 'intent')
  const [intent, setIntent] = useState(saved?.intent ?? '')
  const [len, setLen] = useState(saved?.len ?? 50)
  const [endsAt, setEndsAt] = useState<number | null>(saved?.endsAt ?? null)
  const [now, setNow] = useState(Date.now())
  const [result, setResult] = useState<'done' | 'part' | 'not' | null>(null)
  const [cheered, setCheered] = useState<Record<string, number>>({})
  const [nameDraft, setNameDraft] = useState(guestName)

  useEffect(() => { loadRoom(slug).then((r) => { setRoom(r); if (r && !saved) setLen(r.default_len) }) }, [slug, saved])
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i) }, [])
  useEffect(() => {
    if (stage === 'intent' || stage === 'result') sessionStorage.removeItem('ym.room')
    else sessionStorage.setItem('ym.room', JSON.stringify({ slug, intent, len, endsAt, stage }))
  }, [slug, intent, len, endsAt, stage])

  const name = hasName ? displayName : guestName
  const me: Omit<Member, 'key'> | null = room && name && stage !== 'intent' ? { name, intent, status: stage === 'result' ? (result ?? 'done') : 'focus', endsAt, loggedIn: !!user } : null
  const { members, feed, cheersForMe, sendCheckin, cheer } = useRoom(room ? slug : null, me)
  const others = members.filter((m) => m.key !== clientId)

  useEffect(() => { if (cheersForMe) say(`${cheersForMe.from} cheered you on!`) }, [cheersForMe, say])
  const secs = endsAt ? Math.max(0, Math.round((endsAt - now) / 1000)) : len * 60
  useEffect(() => {
    if (stage === 'focus' && endsAt && now >= endsAt) {
      setStage('checkin')
      try { if (document.hidden && 'Notification' in window && Notification.permission === 'granted') new Notification('Time\u2019s up! Did you do it?') } catch { /* ignore */ }
    }
  }, [now, endsAt, stage])

  if (room === undefined) return <main className="page"><div className="empty">Opening the room…</div></main>
  if (room === null) return <main className="page"><div className="card empty">This room doesn't exist any more. <Link to="/rooms">See open rooms</Link></div></main>

  const start = () => {
    if (!hasName) { const n = nameDraft.trim(); if (!n) { say('Add your first name so the room knows who\u2019s here.'); return } if (user) setName(n); else setGuestName(n) }
    if (!intent.trim()) { say('Write one line about what you\u2019ll work on.'); return }
    setEndsAt(Date.now() + len * 60000); setStage('focus')
    data.awardBadge('hello')
    try { if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission() } catch { /* ignore */ }
  }
  const finish = async (r: 'done' | 'part' | 'not') => {
    setResult(r); setStage('result'); sendCheckin(r, intent)
    const p: PendingRoom = { room_slug: slug, room_name: room.name, intent, length_min: len, result: r }
    if (user) {
      const prevSessions = data.sessions.length
      await data.saveRoomSession(p)
      if (r === 'done' && prevSessions + 1 < 3) celebrate({ tag: `Session complete · +25 pts`, title: 'Intent delivered.', text: `"${intent}" is done. That\u2019s what showing up looks like.`, btn: 'Love it' })
    } else {
      localStorage.setItem(PENDING_KEY, JSON.stringify(p))
      if (r === 'done') celebrate({ tag: 'Session complete', title: 'Intent delivered.', text: 'Nice work. Log in to keep this on your Weekly Receipt.', btn: 'Nice' })
    }
  }
  const copyInvite = async () => { const path = slug.startsWith('s-') ? `s/${slug.slice(2)}` : `r/${slug}`; const ok = await copyText(appUrl(path)); say(ok ? 'Invite link copied. Friends can join as guests.' : appUrl(path)) }
  const doCheer = (m: { key: string; name: string }) => { cheer(m); setCheered((c) => ({ ...c, [m.key]: (c[m.key] || 0) + 1 })); say(`You cheered ${m.name}.`) }
  const mm = Math.floor(secs / 60), ss = secs % 60

  return (
    <main className="page">
      {stage === 'intent' && (
        <div className="grid-2">
          <section className="card col" style={{ gap: 14 }}>
            <Link to="/rooms" className="btn-link" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}>← All rooms</Link>
            <div className="eyebrow">{room.name} · {user && !isAnon ? 'Logged in' : 'Joining as guest'}</div>
            <h1 className="h" style={{ fontSize: 30 }}>What will you work on?</h1>
            {!hasName && (<><label htmlFor="gn" className="sub">Your first name</label><input id="gn" className="field" value={nameDraft} onChange={(e) => setNameDraft(e.target.value)} maxLength={40} autoComplete="given-name" placeholder="So the room can cheer you on" /></>)}
            <label htmlFor="intent" className="sub">One line. Everyone in the room will see it.</label>
            <input id="intent" className="field" value={intent} onChange={(e) => setIntent(e.target.value)} placeholder="e.g. Draft the homepage intro" maxLength={140} onKeyDown={(e) => e.key === 'Enter' && start()} />
            <div className="eyebrow">Session length</div>
            <div className="row" style={{ gap: 8 }}>{[25, 50, 90].map((n) => <button key={n} className={`chip ${n === len ? 'on' : ''}`} onClick={() => setLen(n)}>{n} min</button>)}</div>
            <button className="btno" onClick={start}>Post my intent and start</button>
            {(!user || isAnon) && <div className="sub" style={{ fontSize: 13 }}>Guests can join freely. {user ? 'Your sessions save on this device.' : <><Link to={`/login?next=/rooms/${slug}`}>Log in</Link> to save sessions and earn badges.</>}</div>}
          </section>
          <section className="card col" style={{ gap: 12 }}>
            <div className="eyebrow">Already in the room</div>
            {others.length === 0 && <div className="sub">Nobody's here yet. Start, and you'll be the one others find. Share the invite link to bring a friend.</div>}
            {others.map((p) => { const [bg, fg] = colorFor(p.name); return (
              <div key={p.key} className="row" style={{ gap: 12 }}><span className="avatar" style={{ background: bg, color: fg }}>{initial(p.name)}</span><div><div style={{ fontSize: 14, fontWeight: 700 }}>{p.name}</div><div className="sub" style={{ fontSize: 13 }}>{p.intent || 'Settling in'}</div></div></div>
            ) })}
            <button className="btnl" style={{ marginTop: 6 }} onClick={copyInvite}>Copy invite link</button>
          </section>
        </div>
      )}

      {stage === 'focus' && (
        <div className="grid-2">
          <div className="col" style={{ gap: 16 }}>
            <div className="row between"><div><div className="eyebrow">Text-only room</div><h1 className="h" style={{ fontSize: 30 }}>{room.name}</h1></div><span className="live-dot">{members.length} live</span></div>
            <div className="hero room-stage">
              <div className="timer-ring" role="timer" aria-label={`${mm} minutes ${ss} seconds left`}>
                <div className="eyebrow" style={{ fontSize: 11 }}>Focus</div>
                <div style={{ fontSize: 46, fontWeight: 800, letterSpacing: '-.02em' }}>{mm}:{String(ss).padStart(2, '0')}</div>
                <div style={{ fontSize: 12, fontWeight: 600, color: '#8A7B6E' }}>{len} min session</div>
              </div>
              {[{ key: clientId, name: 'You', me: true }, ...others.slice(0, others.length > 7 ? 6 : 7).map((o) => ({ key: o.key, name: o.name, me: false }))].map((p, i) => {
                const [bg, fg] = p.me ? ['#2A1D14', '#fff'] : colorFor(p.name)
                return p.me
                  ? <span key={p.key} className="seat" style={{ ...seatStyle(SEATS[i]), background: bg, color: fg }} title="You">You</span>
                  : <button key={p.key} className="seat" style={{ ...seatStyle(SEATS[i]), background: bg, color: fg }} title={`Cheer ${p.name}`} aria-label={`Cheer ${p.name}`} onClick={() => doCheer(p)}>{initial(p.name)}</button>
              })}
              {others.length > 7 && <span className="seat" style={{ ...seatStyle(SEATS[7]), background: 'rgba(255,255,255,.25)', color: '#fff' }}>+{others.length - 6}</span>}
            </div>
            <div className="card row" style={{ padding: '14px 18px', gap: 12, background: '#FFF6EE', borderColor: '#F6D2B6' }}><span style={{ fontSize: 12, fontWeight: 800, color: '#B9481A' }}>YOU</span><span className="grow" style={{ fontSize: 15, fontWeight: 600 }}>{intent}</span><span className="pill sm">Focusing</span></div>
            <div className="row"><button className="btnl grow" onClick={copyInvite}>Copy invite link</button><button className="btno" style={{ flex: 2 }} onClick={() => setStage('checkin')}>End and check in</button></div>
          </div>
          <section className="card col" style={{ gap: 10 }}>
            <div className="eyebrow">In the room</div>
            {others.length === 0 && <div className="sub">It's just you for now, and that still counts. Invite a friend with the link.</div>}
            {others.map((p) => (
              <div key={p.key} className="feed-item">
                <span style={{ width: 9, height: 9, flex: 'none', borderRadius: '50%', background: p.status === 'done' ? '#1E8A55' : p.status === 'focus' ? '#E2621F' : '#D9A21B' }} />
                <span className="grow" style={{ fontSize: 14 }}><b>{p.name}</b> {p.status === 'focus' ? `· ${p.intent}` : p.status === 'done' ? 'finished their session' : 'checked in'}{p.endsAt && p.status === 'focus' ? <span style={{ color: '#8A7B6E' }}> · {Math.max(0, Math.round((p.endsAt - now) / 60000))}m left</span> : null}</span>
                <button className="pill" style={{ minHeight: 34 }} onClick={() => doCheer(p)}>Cheer{cheered[p.key] ? ` ${cheered[p.key]}` : ''}</button>
              </div>
            ))}
            {feed.length > 0 && <div className="eyebrow" style={{ marginTop: 8 }}>Live updates</div>}
            {feed.slice(0, 8).map((f) => (
              <div key={f.id} className="sub" style={{ fontSize: 13 }}><b style={{ color: '#2A1D14' }}>{f.who}</b> {f.what}</div>
            ))}
            <div className="sub" style={{ fontSize: 12 }}>Updates appear as people join, finish and cheer. Nobody can turn a camera on.</div>
          </section>
        </div>
      )}

      {stage === 'checkin' && (
        <section className="card col" style={{ maxWidth: 560, margin: '30px auto', gap: 14, padding: 36, width: '100%' }}>
          <div className="eyebrow">Check out</div>
          <h1 className="h" style={{ fontSize: 32 }}>Did you do it?</h1>
          <div style={{ background: '#FFF6EE', border: '1px solid #F6D2B6', borderRadius: 16, padding: '14px 16px', fontSize: 16, fontWeight: 600 }}>{intent}</div>
          <button className="btno" style={{ background: '#1E7A4D' }} onClick={() => finish('done')}>Yes, done</button>
          <button className="btnl" onClick={() => finish('part')}>Partly</button>
          <button className="btnl plain" onClick={() => finish('not')}>Not this time</button>
          {endsAt && now < endsAt && <button className="btn-link" onClick={() => setStage('focus')}>Back to focusing ({mm}m left)</button>}
        </section>
      )}

      {stage === 'result' && result && (
        <section className="card col" style={{ maxWidth: 560, margin: '30px auto', gap: 14, padding: 36, textAlign: 'center', width: '100%' }}>
          <h1 className="h" style={{ fontSize: 32 }}>{RES[result][0]}</h1>
          <div className="sub" style={{ fontSize: 16 }}>{RES[result][1]}</div>
          {others.length > 0 && <div style={{ background: '#FBF4EC', borderRadius: 16, padding: 14, fontSize: 14, fontWeight: 600, textAlign: 'left' }}>Room wrap-up: {others.map((o) => `${o.name} ${o.status === 'focus' ? 'still going' : o.status === 'part' ? 'partly' : o.status === 'not' ? 'not this time' : 'done'}`).join(' · ')}</div>}
          {!user ? (
            <div style={{ background: '#FFF6EE', border: '1px solid #F6D2B6', borderRadius: 18, padding: 16, display: 'flex', flexDirection: 'column', gap: 10, textAlign: 'left' }}>
              <b>You joined as a guest</b>
              <span className="sub">Log in to save this session to your Weekly Receipt and count it towards badges.</span>
              <button className="btno" onClick={() => nav(`/login?mode=signup&next=/progress`)}>Log in to save</button>
            </div>
          ) : (
            <div style={{ background: '#DDF3E6', color: '#155A39', borderRadius: 16, padding: 14, fontSize: 14, fontWeight: 600 }}>Saved to your Weekly Receipt. Room Regular: {Math.min(data.sessions.length, 3)} of 3 sessions.</div>
          )}
          <div className="row"><button className="btnl grow" onClick={() => { setStage('intent'); setIntent(''); setResult(null); setEndsAt(null) }}>Go again</button><Link className="btnl grow" to="/rooms">Back to rooms</Link></div>
        </section>
      )}
    </main>
  )
}
