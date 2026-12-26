import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { TOP, useData } from '../lib/data'
import { useLobby } from '../lib/realtime'
import { greetingWord } from '../lib/dates'
import { CONFETTI } from '../lib/colours'
import GoalPanels, { type Panel } from '../components/GoalPanels'
import Hills from '../components/Hills'
import ScheduleSheet from '../components/ScheduleSheet'
import SprintTag from '../components/SprintTag'
import TopThree from '../components/TopThree'
import WeeklyReceipt from '../components/WeeklyReceipt'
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
  const [panel, setPanel] = useState<Panel | null>(null)
  const done = Math.min(TOP, d.todayTasks.filter((t) => t.done_at).length)

  return (
    <main className="page">
      {!name && (
        <form className="panel row wrap" onSubmit={(e) => { e.preventDefault(); setName(nameDraft) }}>
          <div className="grow" style={{ minWidth: 220 }}><b>Welcome! What should we call you?</b><div className="sub">No sign-up needed. Your progress saves on this device.</div></div>
          <label htmlFor="firstname" className="unseen">Your first name</label>
          <input id="firstname" className="field" style={{ width: 180 }} value={nameDraft} onChange={(e) => setNameDraft(e.target.value)} placeholder="First name" maxLength={40} autoComplete="given-name" />
          <button className="btno">Let's go</button>
        </form>
      )}
      {name && isAnon && !hideSave && d.activity.length > 0 && (
        <div className="panel row wrap" style={{ padding: '12px 12px 12px 20px' }}>
          <span className="grow s" style={{ minWidth: 220 }}><b>Your progress is saved on this device.</b> Save your account to keep it on your phone and laptop too.</span>
          <Link className="btnw" to="/login?mode=signup&next=/">Save my account</Link>
          <button className="icon-btn" aria-label="Hide this" onClick={() => { localStorage.setItem('ym.hideSave', '1'); setHideSave(true) }}>×</button>
        </div>
      )}
      <div className="page-head"><div><h1 className="h">{greetingWord()}{name ? `, ${name}` : ''}.</h1><div className="sub lead">{d.streak > 1 ? `${d.streak} days running. ` : ''}{CHEER[done]}</div></div><SprintTag /></div>

      {!d.loading && (d.activeGoals.length ? <>
        <Hills goals={d.activeGoals} onOpen={(g) => setPanel({ kind: 'look', id: g.id })} />
        {d.activeCount > 5 && <Link to="/goals" className="btn-link">See all {d.activeCount} goals</Link>}
      </> : (
        <section className="scene start">
          {d.achievedGoals.length ? <>
            <h2>{d.achievedGoals.length === 1 ? 'You finished your goal' : 'You finished every goal'}</h2>
            <p>Take a moment. Add a new one whenever you’re ready.</p>
            <Link className="btno" to="/goals">Go to my goals</Link>
          </> : <>
            <h2>What do you want to be true by the end of the year?</h2>
            <p>Add a goal and it becomes a hill, with small milestones on the way up.</p>
            <Link className="btno" to="/goals">Add my first goal</Link>
          </>}
        </section>
      ))}

      <div className="grid-main">
        <TopThree />
        <div className="col" style={{ gap: 26, minWidth: 0 }}>
          <section className="panel col" style={{ gap: 14 }}>
            <h2 className="h">Want company while you work?</h2>
            <div className="sub">Drop into a room for 10 to 90 minutes, share one line about what you're working on, and check out honestly when the timer rings.</div>
            <div className="row">
              <div className="faces" aria-hidden="true">{CONFETTI.slice(0, 3).map((c) => <span key={c} className="avatar" style={{ background: c }} />)}</div>
              <span className="s strong">{total > 0 ? `${total} in rooms now` : 'Be the first in today'}</span>
            </div>
            <div className="row"><button className="btno grow" onClick={() => nav('/rooms')}>Join a room</button><button className="btnw grow" onClick={() => setSheet(true)}>Schedule</button></div>
          </section>
          <WeeklyReceipt short />
        </div>
      </div>
      {sheet && <ScheduleSheet onClose={() => setSheet(false)} />}
      <GoalPanels panel={panel} onPanel={setPanel} />
    </main>
  )
}
