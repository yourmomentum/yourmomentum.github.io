import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { useData } from '../lib/data'
import { useLobby } from '../lib/realtime'
import { greetingWord, MON3, weekOfMonth } from '../lib/dates'
import ScheduleSheet from '../components/ScheduleSheet'
import GoalsInMotion from '../components/GoalsInMotion'
import TopThree from '../components/TopThree'
import Welcome from './Welcome'

const CHEER = ['One tiny task and today counts.', 'You\u2019re moving. Keep rolling.', 'Two down. One more and today is a full win.', 'Every task done. Rest counts too.']

export default function Focus() {
  const { user, displayName, ready, hasName } = useAuth()
  if (!ready) return null
  if (!user) return <Welcome />
  return <Dashboard name={hasName ? displayName : ''} />
}

function Dashboard({ name }: { name: string }) {
  const d = useData()
  const { isAnon, setName } = useAuth()
  const [nameDraft, setNameDraft] = useState('')
  const [hideSave, setHideSave] = useState(() => localStorage.getItem('ym.hideSave') === '1')
  const { total } = useLobby()
  const nav = useNavigate()
  const [sheet, setSheet] = useState(false)
  const done = Math.min(3, d.todayTasks.filter((t) => t.done_at).length)
  const now = new Date()

  return (
    <main className="page">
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
      <div><h1 className="h" style={{ fontSize: 30 }}>{greetingWord()}{name ? `, ${name}` : ''}.</h1><div className="sub" style={{ fontSize: 15 }}>{d.streak > 1 ? `${d.streak} days running. ` : ''}{CHEER[Math.min(done, 3)]}</div></div>

      <GoalsInMotion />

      <div className="grid-main">
        <TopThree />

        <div className="col" style={{ gap: 24, minWidth: 0 }}>
          <section className="card col" style={{ gap: 12 }}>
            <span className="pill sm" style={{ alignSelf: 'flex-start' }}>Body doubling</span>
            <h2 className="h" style={{ fontSize: 22, lineHeight: 1.2 }}>Want company while you work?</h2>
            <div className="sub">Drop into a 25 or 50 min room, share one line about what you're working on, and check out honestly when the timer rings.</div>
            <div className="row">
              <div style={{ display: 'flex' }}>{['#F6C9A6', '#E9A06D', '#FFD27A'].map((c, i) => <span key={c} style={{ width: 30, height: 30, borderRadius: '50%', background: c, border: '2px solid #fff', marginLeft: i ? -9 : 0 }} />)}</div>
              <span style={{ fontSize: 13, fontWeight: 700 }}>{total > 0 ? `${total} in rooms now` : 'Be the first in today'}</span>
            </div>
            <div className="row"><button className="btno grow" onClick={() => nav('/rooms/morning-deep-work')}>Join a room</button><button className="btnl grow" onClick={() => setSheet(true)}>Schedule</button></div>
          </section>
          <section className="card receipt col" style={{ gap: 8 }}>
            <div className="top"><span style={{ fontSize: 16, fontWeight: 800 }}>Weekly Receipt</span><span style={{ fontSize: 12, fontWeight: 800, color: '#B9481A' }}>{MON3[now.getMonth()]} Wk {weekOfMonth(now)}</span></div>
            <div className="line" style={{ fontSize: 14 }}><span>Micro-tasks</span><b>{d.week.tasks}</b></div>
            <div className="line" style={{ fontSize: 14 }}><span>Room sessions</span><b>{d.week.sessions}</b></div>
            <div className="line" style={{ fontSize: 14 }}><span>Points</span><b>{d.week.points}</b></div>
            <Link to="/progress" style={{ fontSize: 13, fontWeight: 700, marginTop: 4 }}>See all progress →</Link>
          </section>
        </div>
      </div>
      {sheet && <ScheduleSheet onClose={() => setSheet(false)} />}
    </main>
  )
}
