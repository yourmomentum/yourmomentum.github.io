import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { TOP, useData, type Challenge, type Task } from '../lib/data'
import { useLobby } from '../lib/realtime'
import { supabase } from '../lib/supabase'
import { type Sched } from '../lib/rooms'
import { addDays, fmtWhen, greetingWord, startOfWeek, today, ymd } from '../lib/dates'
import { useUi } from '../lib/ui'
import ScheduleSheet from '../components/ScheduleSheet'
import TopThree from '../components/TopThree'
import Welcome from './Welcome'

export default function Focus() {
  const { user, displayName, ready, hasName } = useAuth()
  if (!ready) return null
  if (!user) return <Welcome />
  return <Dashboard name={hasName ? displayName : ''} />
}

const DAY1 = ['M', 'T', 'W', 'T', 'F', 'S', 'S']
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

function Dashboard({ name }: { name: string }) {
  const d = useData()
  const { isAnon, setName } = useAuth()
  const [nameDraft, setNameDraft] = useState('')
  const [hideSave, setHideSave] = useState(() => localStorage.getItem('ym.hideSave') === '1')

  const list = d.todayTasks
  const allDone = list.length >= TOP && list.every((t) => t.done_at)

  // Days this week (Mon to Sun) with anything done.
  const week = useMemo(() => {
    const active = new Set(d.activity.map((a) => ymd(new Date(a.created_at))))
    const mon = startOfWeek()
    return DAYS.map((_, i) => { const k = ymd(addDays(mon, i)); return { k, on: active.has(k), isToday: k === today(), future: k > today() } })
  }, [d.activity])
  const moved = week.filter((w) => w.on).length
  const momentum = allDone ? 'Today is a full win. Enjoy the rest of it.'
    : moved === 0 ? 'Fresh week. One small task and it starts.'
    : moved === 1 ? 'You\u2019ve moved forward 1 day this week.'
    : `You\u2019ve moved forward ${moved} days this week.`

  return (
    <main className="page" style={{ maxWidth: 820 }}>
      {!name && (
        <form className="card row wrap" style={{ gap: 12, background: '#FFF6EE', borderColor: '#F6D2B6' }} onSubmit={(e) => { e.preventDefault(); setName(nameDraft) }}>
          <div className="grow" style={{ minWidth: 220 }}><b>Welcome! What should we call you?</b><div className="sub">No sign-up needed. Your progress saves on this device.</div></div>
          <label htmlFor="firstname" style={{ position: 'absolute', left: -9999 }}>Your first name</label>
          <input id="firstname" className="field" style={{ width: 200 }} value={nameDraft} onChange={(e) => setNameDraft(e.target.value)} placeholder="First name" maxLength={40} autoComplete="given-name" />
          <button className="btno">Let's go</button>
        </form>
      )}
      {name && isAnon && !hideSave && d.activity.length > 0 && (
        <div className="card row wrap" style={{ gap: 12, padding: '14px 18px' }}>
          <span className="grow sub" style={{ minWidth: 220 }}><b style={{ color: '#2A1D14' }}>Your progress is saved on this device.</b> Save your account to keep it on your phone and laptop too.</span>
          <Link className="pill" to="/login?mode=signup&next=/">Save my account</Link>
          <button className="icon-btn" aria-label="Hide this" onClick={() => { localStorage.setItem('ym.hideSave', '1'); setHideSave(true) }}>×</button>
        </div>
      )}

      <div>
        <h1 className="h" style={{ fontSize: 30 }}>{greetingWord()}{name ? `, ${name}` : ''}.</h1>
        <div className="sub" style={{ fontSize: 15 }}>{momentum}</div>
      </div>

      {d.challenge && <ChallengeBanner ch={d.challenge} days={d.challengeDays} onLog={() => d.logWin()} onNext={(n) => d.startChallenge(n)} />}

      <TopThree />

      {!allDone && <StartFocusing tasks={list.filter((t) => !t.done_at)} onDone={(t) => d.toggleTask(t)} />}

      <WeekStrip week={week} />
    </main>
  )
}

function shortName(n: string) { return n.replace(/^\d+-Day\s+/, '').replace(/\s+Challenge$/, '') }

function ChallengeBanner({ ch, days, onLog, onNext }: { ch: Challenge; days: string[]; onLog: () => void; onNext: (n: number) => void }) {
  const doneToday = days.includes(today())
  const n = Math.min(days.length, ch.days_target)
  const next = ch.days_target < 7 ? 7 : ch.days_target < 14 ? 14 : 30
  const current = ch.completed_at ? ch.days_target : Math.min(ch.days_target, n + (doneToday ? 0 : 1))
  return (
    <section className="hero" style={{ borderRadius: 20, padding: '12px 18px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px 16px' }} aria-label="Challenge">
      <span style={{ fontWeight: 800, fontSize: 15 }}>{shortName(ch.name)}</span>
      <span style={{ fontSize: 14, fontWeight: 600, opacity: 0.95 }}>{ch.completed_at ? 'Complete!' : `Day ${current} of ${ch.days_target}`}</span>
      <span role="img" aria-label={`${n} of ${ch.days_target} days done`} style={{ display: 'inline-flex', gap: 5, flexWrap: 'wrap' }}>
        {Array.from({ length: ch.days_target }, (_, i) => (
          <span key={i} style={{ width: ch.days_target > 14 ? 8 : 11, height: ch.days_target > 14 ? 8 : 11, borderRadius: '50%', background: i < n ? '#FFE3C7' : 'transparent', border: '2px solid rgba(255,227,199,.8)' }} />
        ))}
      </span>
      <span className="grow" />
      {ch.completed_at
        ? <button className="btn-link" style={{ color: '#fff', textDecoration: 'underline', fontSize: 13 }} onClick={() => onNext(next)}>Start a {next}-day sprint</button>
        : doneToday
          ? <span style={{ fontSize: 13, fontWeight: 700 }}>Today counted ✓</span>
          : <span style={{ fontSize: 13, fontWeight: 600 }}>Tick any task to count today · <button className="btn-link" style={{ color: '#fff', textDecoration: 'underline', fontSize: 13, minHeight: 24 }} onClick={onLog}>did something offline?</button></span>}
    </section>
  )
}

const SOLO_KEY = 'ym.solo'
type Solo = { taskId: string; label: string; endsAt: number }
const SOLO_MIN = 25

function StartFocusing({ tasks, onDone }: { tasks: Task[]; onDone: (t: Task) => void }) {
  const nav = useNavigate()
  const { say } = useUi()
  const { total } = useLobby()
  const [open, setOpen] = useState(false)
  const [sheet, setSheet] = useState(false)
  const [nextS, setNextS] = useState<Sched | null | undefined>(undefined)
  const [solo, setSolo] = useState<Solo | null>(() => { try { return JSON.parse(localStorage.getItem(SOLO_KEY) || 'null') } catch { return null } })
  const [now, setNow] = useState(() => Date.now())
  const [pick, setPick] = useState<string>('')

  useEffect(() => { if (!solo) return; const i = window.setInterval(() => setNow(Date.now()), 1000); return () => window.clearInterval(i) }, [solo])
  useEffect(() => {
    if (!open || nextS !== undefined) return
    supabase.rpc('upcoming_sessions').then(({ data }) => setNextS(((data as Sched[]) || [])[0] || null))
  }, [open, nextS])

  const start = () => {
    const t = tasks.find((x) => x.id === pick) || tasks[0]
    if (!t) { say('Add a task to your Top 3 first.'); return }
    const s = { taskId: t.id, label: t.label, endsAt: Date.now() + SOLO_MIN * 60000 }
    localStorage.setItem(SOLO_KEY, JSON.stringify(s)); setSolo(s); setNow(Date.now()); setOpen(false)
  }
  const stop = () => { localStorage.removeItem(SOLO_KEY); setSolo(null) }

  if (solo) {
    const left = Math.max(0, solo.endsAt - now)
    const mm = Math.floor(left / 60000), ss = Math.floor((left % 60000) / 1000)
    const task = tasks.find((t) => t.id === solo.taskId)
    const pct = 100 - (left / (SOLO_MIN * 60000)) * 100
    return (
      <section className="card col" style={{ gap: 12, alignItems: 'center', textAlign: 'center' }} aria-live="polite">
        <span className="pill sm">Solo focus</span>
        <div className="sub" style={{ fontWeight: 700, color: '#2A1D14', fontSize: 16 }}>{solo.label}</div>
        {left > 0 ? (
          <>
            <div className="h" style={{ fontSize: 56, fontVariantNumeric: 'tabular-nums', color: '#B9481A' }}>{String(mm).padStart(2, '0')}:{String(ss).padStart(2, '0')}</div>
            <div style={{ width: '100%', maxWidth: 360, height: 8, background: '#FDEBDD', borderRadius: 99 }}><div style={{ height: '100%', width: `${pct}%`, background: '#C9531C', borderRadius: 99, transition: 'width 1s linear' }} /></div>
            <div className="row" style={{ gap: 10 }}>
              {task && <button className="btnl" onClick={() => { onDone(task); stop() }}>Finished early ✓</button>}
              <button className="btnl plain" onClick={stop}>Stop</button>
            </div>
          </>
        ) : (
          <>
            <div className="h" style={{ fontSize: 26 }}>Time! Did you finish it?</div>
            <div className="row" style={{ gap: 10 }}>
              {task && <button className="btno" onClick={() => { onDone(task); stop() }}>Yes, tick it</button>}
              <button className="btnl plain" onClick={() => { stop(); say('Progress is progress. It\u2019s still on your list.') }}>Not yet</button>
            </div>
          </>
        )}
      </section>
    )
  }

  return (
    <section className="col" style={{ gap: 12 }}>
      {!open ? (
        <button className="btno" style={{ fontSize: 17, minHeight: 58, borderRadius: 20 }} onClick={() => { setOpen(true); setPick(tasks[0]?.id || '') }}>▶ Start focusing</button>
      ) : (
        <div className="card col" style={{ gap: 14 }}>
          <div className="row between"><b style={{ fontSize: 17 }}>How do you want to focus?</b><button className="icon-btn" aria-label="Close" onClick={() => setOpen(false)}>×</button></div>
          <div className="grid2" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 12 }}>
            <div className="soft-box col" style={{ gap: 10 }}>
              <b>Solo</b>
              <div className="sub" style={{ fontSize: 13 }}>A {SOLO_MIN}-minute timer on one task.</div>
              {tasks.length > 1 && (
                <div className="col" style={{ gap: 6 }} role="radiogroup" aria-label="Pick a task">
                  {tasks.map((t) => <button key={t.id} role="radio" aria-checked={pick === t.id} className={`chip ${pick === t.id ? 'on' : ''}`} style={{ textAlign: 'left', fontSize: 13 }} onClick={() => setPick(t.id)}>{t.label}</button>)}
                </div>
              )}
              <button className="btno" onClick={start} disabled={!tasks.length}>Start {SOLO_MIN} min</button>
            </div>
            <div className="soft-box col" style={{ gap: 10 }}>
              <b>With others</b>
              <div className="sub" style={{ fontSize: 13 }}>Text-only rooms. Share what you're doing, then check out.</div>
              <span className="live-dot" style={{ alignSelf: 'flex-start' }}>{total > 0 ? `${total} in rooms now` : 'Rooms open now'}</span>
              <button className="btno" onClick={() => nav('/rooms/morning-deep-work')}>Join a room now</button>
              {nextS === undefined ? null : nextS
                ? <Link to={`/s/${nextS.slug}`} style={{ fontSize: 13, fontWeight: 700 }}>Next session: {fmtWhen(nextS.starts_at)} · {nextS.going} going</Link>
                : <span className="sub" style={{ fontSize: 13 }}>No sessions scheduled yet.</span>}
              <button className="btn-link" style={{ alignSelf: 'flex-start', fontSize: 13 }} onClick={() => setSheet(true)}>Schedule one</button>
            </div>
          </div>
        </div>
      )}
      {sheet && <ScheduleSheet onClose={() => setSheet(false)} />}
    </section>
  )
}

function WeekStrip({ week }: { week: { k: string; on: boolean; isToday: boolean; future: boolean }[] }) {
  return (
    <section className="card row between" style={{ padding: '14px 20px', gap: 10 }} aria-label="This week">
      <span style={{ fontSize: 13, fontWeight: 800 }}>This week</span>
      <span className="row" style={{ gap: 'clamp(6px, 2vw, 14px)' }}>
        {week.map((w, i) => (
          <span key={w.k} className="col" style={{ alignItems: 'center', gap: 4 }} title={`${DAYS[i]}${w.on ? ': moved forward' : ''}`}>
            <span aria-hidden="true" style={{ fontSize: 11, fontWeight: 700, color: w.isToday ? '#B9481A' : '#8A7B6E' }}>{DAY1[i]}</span>
            <span aria-label={`${DAYS[i]}${w.on ? ', done' : w.future ? '' : ', nothing yet'}`} style={{ width: 18, height: 18, borderRadius: '50%', background: w.on ? '#C9531C' : w.future ? '#FBF4EC' : '#FDEBDD', outline: w.isToday ? '2px solid #C9531C' : 'none', outlineOffset: 2 }} />
          </span>
        ))}
      </span>
      <Link to="/progress" style={{ fontSize: 13, fontWeight: 700 }}>Progress →</Link>
    </section>
  )
}
