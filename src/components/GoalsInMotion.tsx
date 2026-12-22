import { Link } from 'react-router-dom'
import { useData, type Goal } from '../lib/data'

const SHOWN = 3
const none = { week: 0, tasks: 0, today: 0 }

/** Top of the Focus page: how far each goal has moved this week. Nothing here ever drops for a missed day. */
export default function GoalsInMotion() {
  const d = useData()
  if (d.loading) return null

  if (d.goals.length === 0) return (
    <section className="hero motion">
      <div className="motion-head">
        <div>
          <h2 className="h">What do you want to be true by the end of the year?</h2>
          <p>Add a goal, and every small task you finish will move it forward right here.</p>
        </div>
        <SprintTag />
      </div>
      <Link className="btnw" to="/goals" style={{ alignSelf: 'flex-start', textDecoration: 'none' }}>Add my first goal</Link>
    </section>
  )

  const gain = (g: Goal) => d.goalGains[g.id] ?? none
  const active = d.goals.filter((g) => g.pct < 100)
  const pool = active.length ? active : d.goals
  // The goals that moved most this week, kept in their usual order so cards don't jump around.
  const top = new Set([...pool].sort((a, b) => gain(b).week - gain(a).week).slice(0, SHOWN).map((g) => g.id))
  const shown = pool.filter((g) => top.has(g.id))
  const moved = pool.filter((g) => gain(g).week > 0).length
  const movedToday = pool.filter((g) => gain(g).today > 0)

  const title = !active.length ? (pool.length === 1 ? 'You finished your goal' : 'You finished every goal')
    : moved === 0 ? (pool.length === 1 ? 'Your goal is ready when you are' : 'Your goals are ready when you are')
    : pool.length === 1 ? 'Your goal moved this week'
    : moved === pool.length ? `${pool.length === 2 ? 'Both' : `All ${pool.length}`} goals moved this week`
    : `${moved} of ${pool.length} goals moved this week`
  const sub = !active.length ? 'Take a moment. Add a new one whenever you\u2019re ready.'
    : movedToday.length === 1 ? `Today you added ${gain(movedToday[0]).today}% to \u201c${movedToday[0].title}\u201d.`
    : movedToday.length > 1 ? `Today you moved ${movedToday.length} goals forward.`
    : 'Each task you finish adds 1% to its goal.'

  const next = (g: Goal) => {
    if (g.pct >= 100) return 'Done. That one\u2019s yours.'
    if (g.pct >= 99) return 'Finished it? Set it to 100% in Goals.'
    const task = d.todayTasks.find((t) => t.goal_id === g.id && !t.done_at)
    if (task) return `Today: ${task.label}`
    const finished = new Set(d.tasks.filter((t) => t.goal_id === g.id && t.done_at).map((t) => t.label))
    const step = g.steps.find((s) => s && !finished.has(s))
    return step ? `Next: ${step}` : 'Add a next step in Goals'
  }

  return (
    <section className="hero motion" aria-label="Your goals in motion">
      <div className="motion-head">
        <div><h2 className="h">{title}</h2><p>{sub}</p></div>
        <div className="motion-side">
          {moved > 0 && <span className="motion-key">Gained this week</span>}
          <SprintTag />
        </div>
      </div>
      <div className="motion-cards">
        {shown.map((g) => {
          const { week, tasks } = gain(g)
          const fresh = Math.min(week, g.pct)
          return (
            <Link key={g.id} to="/goals" className="motion-card">
              <span className="area">{g.area}</span>
              <h3>{g.title}</h3>
              <span className="pct">{g.pct}%</span>
              <span className={`gain ${fresh ? 'up' : ''}`}>{fresh ? `+${fresh}% this week` : g.pct >= 100 ? 'Complete' : 'Ready when you are'}</span>
              <span className="motion-bar" role="progressbar" aria-valuenow={g.pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${g.title} progress`}>
                <span style={{ width: `${g.pct - fresh}%` }} /><span className="new" style={{ width: `${fresh}%` }} />
              </span>
              <span className="foot">{tasks > 0 && <span className="count">{tasks} {tasks === 1 ? 'task' : 'tasks'} moved it this week</span>}<b>{next(g)}</b></span>
            </Link>
          )
        })}
      </div>
      {d.goals.length > shown.length && <Link className="motion-all" to="/goals">See all {d.goals.length} goals</Link>}
    </section>
  )
}

/** The sprint challenge, kept small. It counts days by itself when a task or room session is finished. */
function SprintTag() {
  const { challenge: ch, challengeDays, startChallenge } = useData()
  if (!ch) return null
  if (ch.completed_at) {
    const n = ch.days_target < 7 ? 7 : ch.days_target < 14 ? 14 : 30
    return <button className="sprint-tag" onClick={() => startChallenge(n)}>Start a {n}-day sprint</button>
  }
  return <span className="sprint-tag" title={ch.description}>{ch.days_target}-day sprint: {challengeDays.length} of {ch.days_target} days</span>
}
