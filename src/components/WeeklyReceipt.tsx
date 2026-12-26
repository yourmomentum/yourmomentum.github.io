import { Link } from 'react-router-dom'
import { useData } from '../lib/data'
import { MON3, weekOfMonth } from '../lib/dates'

/** What this week added up to. short: the version on Focus, with a link to the rest. */
export default function WeeklyReceipt({ short = false }: { short?: boolean }) {
  const { week, streak } = useData()
  const now = new Date()
  const lines: [string, string | number][] = [['Micro-tasks', week.tasks], ['Room sessions', week.sessions], ...(short ? [] : [['Active streak', `${streak} day${streak === 1 ? '' : 's'}`] as [string, string]]), ['Points', week.points.toLocaleString('en-GB')]]
  return (
    <section className={`receipt ${short ? 'short' : ''}`}>
      <div className="row between"><h2 className="h">Weekly Receipt</h2><span className="sub strong">{MON3[now.getMonth()]} Wk {weekOfMonth(now)}</span></div>
      {lines.map(([k, v]) => <div key={k} className="line"><span>{k}</span><b>{v}</b></div>)}
      {short ? <Link to="/progress" className="btn-link">See all progress</Link>
        : <div className="soft-box s strong" style={{ textAlign: 'center', marginTop: 10 }}>{week.tasks + week.sessions > 0 ? 'You did more than you think this week.' : 'A fresh week. One tiny win gets it moving.'}</div>}
    </section>
  )
}
