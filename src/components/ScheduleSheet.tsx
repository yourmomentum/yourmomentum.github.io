import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase, appUrl } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { useData } from '../lib/data'
import { copyText, useHoldCelebrations, useUi } from '../lib/ui'
import { useBackdrop } from '../lib/backdrop'
import { addDays, DOW3, fmtWhen, ymd } from '../lib/dates'
import { breakFor, LENGTHS, type Sched } from '../lib/rooms'

export default function ScheduleSheet({ onClose, onCreated }: { onClose: () => void; onCreated?: () => void }) {
  const { user, displayName } = useAuth()
  const { say } = useUi()
  const { checkBadges } = useData()
  const nav = useNavigate()
  const now = new Date()
  const [title, setTitle] = useState('')
  const [day, setDay] = useState(ymd(now))
  const [time, setTime] = useState(() => { const h = Math.min(23, now.getHours() + 1); return `${String(h).padStart(2, '0')}:00` })
  const [len, setLen] = useState(50)
  const [vis, setVis] = useState<'public' | 'invite'>('public')
  const [busy, setBusy] = useState(false)
  const [mine, setMine] = useState<Sched | null | undefined>(undefined) // a host has one upcoming session at a time
  const [sure, setSure] = useState(false)
  const loadMine = useCallback(async () => { const { data } = await supabase.rpc('upcoming_sessions'); setMine(((data as Sched[]) || []).find((s) => s.is_host) ?? null) }, [])
  useEffect(() => { if (user) loadMine() }, [user, loadMine])
  useHoldCelebrations()
  const backdrop = useBackdrop(onClose)
  const quickDays = [0, 1, 2, 3, 4, 5, 6].map((n) => addDays(now, n))

  if (!user) {
    return (
      <div className="overlay" {...backdrop}>
        <div role="dialog" aria-modal="true" aria-label="Log in to schedule" className="card modal" style={{ textAlign: 'center' }}>
          <h2 className="h" style={{ fontSize: 'var(--fs-xl)' }}>Log in to host a session</h2>
          <div className="sub">Hosting needs an account so people know who invited them. Joining stays open to everyone.</div>
          <button className="btno" onClick={() => nav('/login?next=/rooms')}>Log in or sign up</button>
          <button className="btnl" onClick={onClose}>Not now</button>
        </div>
      </div>
    )
  }

  if (mine === undefined) return null

  const cancelMine = async () => {
    if (!sure) { setSure(true); return }
    setBusy(true)
    const { error } = await supabase.from('scheduled_sessions').delete().eq('id', mine!.id)
    setBusy(false); setSure(false)
    if (error) { say('Could not cancel that. Try again?'); return }
    setMine(null); say('Session cancelled.'); onCreated?.()
  }

  if (mine) {
    return (
      <div className="overlay" {...backdrop}>
        <div role="dialog" aria-modal="true" aria-label="Your upcoming session" className="card modal">
          <h2 className="h" style={{ fontSize: 'var(--fs-xl)' }}>You already have one coming up</h2>
          <div className="my-line">{mine.title}<div className="sub">{fmtWhen(mine.starts_at)} · {mine.duration_min} min + {breakFor(mine.duration_min)} min break · {mine.going} going</div></div>
          <div className="sub">You can host one session at a time. Once it's finished, you can schedule the next.</div>
          <button className="btno" onClick={onClose}>Keep it</button>
          <button className="btnl" onClick={cancelMine} disabled={busy}>{sure ? 'Yes, cancel it for everyone' : 'Cancel this session'}</button>
        </div>
      </div>
    )
  }

  const create = async () => {
    setBusy(true)
    const [y, m, d] = day.split('-').map(Number); const [hh, mm] = time.split(':').map(Number)
    const starts = new Date(y, m - 1, d, hh, mm)
    const { data, error } = await supabase.from('scheduled_sessions').insert({ title: title.trim() || 'Focus session', starts_at: starts.toISOString(), duration_min: len, visibility: vis, host_name: displayName }).select('slug').single()
    setBusy(false)
    if (error || !data) { say('Could not schedule that. Try again?'); loadMine(); return }
    await supabase.rpc('rsvp_session', { p_slug: data.slug, p_going: true })
    const ok = await copyText(appUrl(`s/${data.slug}`))
    say(ok ? 'Session scheduled. Invite link copied.' : 'Session scheduled.')
    checkBadges()
    onCreated?.(); onClose()
  }

  return (
    <div className="overlay" {...backdrop}>
      <div role="dialog" aria-modal="true" aria-label="Schedule a session" className="card modal">
        <h2 className="h" style={{ fontSize: 'var(--fs-xl)' }}>Schedule a session</h2>
        <label htmlFor="st" className="sub">Session name</label>
        <input id="st" className="field" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Sunday Planning Power Hour" maxLength={120} />
        <div className="eyebrow">Day</div>
        <div className="row wrap" style={{ gap: 8 }}>
          {quickDays.map((d, i) => <button key={i} type="button" className={`chip ${ymd(d) === day ? 'on' : ''}`} onClick={() => setDay(ymd(d))}>{i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : DOW3[d.getDay()]}</button>)}
          <input aria-label="Pick a date" type="date" className="field" style={{ width: 'auto', padding: '7px 10px' }} value={day} min={ymd(now)} onChange={(e) => e.target.value && setDay(e.target.value)} />
        </div>
        <div className="eyebrow">Start time</div>
        <div className="row wrap" style={{ gap: 8 }}>
          {['07:00', '10:00', '13:00', '19:00'].map((t) => <button key={t} type="button" className={`chip ${t === time ? 'on' : ''}`} onClick={() => setTime(t)}>{t}</button>)}
          <input aria-label="Pick a time" type="time" className="field" style={{ width: 'auto', padding: '7px 10px' }} value={time} onChange={(e) => e.target.value && setTime(e.target.value)} />
        </div>
        <div className="eyebrow">Length</div>
        <div className="col" style={{ gap: 8 }}>{LENGTHS.map((l) => <button key={l.focus} type="button" aria-pressed={l.focus === len} className={`pick row between ${l.focus === len ? 'on' : ''}`} onClick={() => setLen(l.focus)}><span>{l.name}</span><span className="sub" style={{ fontSize: 'var(--fs-sm)' }}>{l.focus} min + {breakFor(l.focus)} min break</span></button>)}</div>
        <div className="eyebrow">Who can join</div>
        <div className="row" style={{ gap: 8 }}>
          <button type="button" className={`chip ${vis === 'public' ? 'on' : ''}`} onClick={() => setVis('public')}>Anyone</button>
          <button type="button" className={`chip ${vis === 'invite' ? 'on' : ''}`} onClick={() => setVis('invite')}>Invite link only</button>
        </div>
        <div className="row" style={{ marginTop: 6 }}>
          <button className="btnl" style={{ flex: 1 }} onClick={onClose}>Cancel</button>
          <button className="btno" style={{ flex: 2 }} onClick={create} disabled={busy}>Create and copy invite link</button>
        </div>
      </div>
    </div>
  )
}
