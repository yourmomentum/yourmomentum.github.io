import { useMemo, useState } from 'react'
import { useData } from '../lib/data'
import { addDays, fmtWhen, MON3, MONTHS, ymd } from '../lib/dates'
import RequireLogin from '../components/RequireLogin'
import BadgeCard from '../components/BadgeCard'
import { Bolt } from '../components/Icons'
import WeeklyReceipt from '../components/WeeklyReceipt'
import Wrapped from '../components/Wrapped'
import { BLUE, MINT, PINK, YELLOW } from '../lib/colours'

const HC = ['#FFFFFF', '#FFE4EE', '#FFC2D9', '#FF6FA5']

export default function Progress() { return <RequireLogin what="progress"><ProgressInner /></RequireLogin> }

function ProgressInner() {
  const d = useData()
  const [wrap, setWrap] = useState(false)
  const now = new Date()

  const perDay = useMemo(() => {
    const m: Record<string, number> = {}
    d.activity.forEach((a) => { const k = ymd(new Date(a.created_at)); m[k] = (m[k] || 0) + 1 })
    return m
  }, [d.activity])

  const heat = useMemo(() => {
    const first = new Date(now.getFullYear(), now.getMonth(), 1)
    const lead = (first.getDay() + 6) % 7
    const days = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
    const cells: { key: string; lv: number; label: string; blank?: boolean }[] = []
    for (let i = 0; i < lead; i++) cells.push({ key: `b${i}`, lv: 0, label: '', blank: true })
    for (let i = 1; i <= days; i++) {
      const dt = new Date(now.getFullYear(), now.getMonth(), i), k = ymd(dt), n = perDay[k] || 0
      cells.push({ key: k, lv: n === 0 ? 0 : n < 2 ? 1 : n < 4 ? 2 : 3, label: `${MON3[now.getMonth()]} ${i}: ${n} wins` })
    }
    return cells
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [perDay])

  const month = useMemo(() => {
    const stat = (y: number, m: number) => {
      const inM = (iso: string) => { const x = new Date(iso); return x.getFullYear() === y && x.getMonth() === m }
      const acts = d.activity.filter((a) => inM(a.created_at))
      return { tasks: acts.filter((a) => a.kind === 'task').length, sessions: d.sessions.filter((s) => inM(s.created_at)).length, points: acts.reduce((s, a) => s + a.pts, 0), days: new Set(acts.map((a) => ymd(new Date(a.created_at)))).size }
    }
    const prev = addDays(new Date(now.getFullYear(), now.getMonth(), 1), -1)
    return { cur: stat(now.getFullYear(), now.getMonth()), prev: stat(prev.getFullYear(), prev.getMonth()), prevName: MONTHS[prev.getMonth()] }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d.activity, d.sessions])

  const delta = (a: number, b: number) => (b === 0 ? (a > 0 ? 'new' : '') : a >= b ? `+${a - b}` : `${a - b}`)

  const stats = [['Active days', month.cur.days, month.prev.days, BLUE], ['Micro-tasks', month.cur.tasks, month.prev.tasks, PINK], ['Room sessions', month.cur.sessions, month.prev.sessions, YELLOW], ['Points', month.cur.points, month.prev.points, MINT]] as const
  const dot = (lv: number) => ({ background: HC[lv], border: lv ? undefined : '1.5px solid var(--line)' })

  return (
    <main className="page wide">
      <div className="page-head">
        <div><h1 className="h">Your progress</h1><div className="sub lead">Evidence that you’re showing up and moving forward.</div></div>
        <div className="row wrap"><span className="pill"><Bolt />Total momentum: {d.points.toLocaleString('en-GB')} pts</span><button className="btno" onClick={() => setWrap(true)}>Play my {now.getFullYear()} Wrapped</button></div>
      </div>

      <section>
        <div className="row wrap between" style={{ gap: '2px 12px', paddingBottom: 12 }}><h2 className="h">{MONTHS[now.getMonth()]} recap</h2><span className="sub">compared with {month.prevName}</span></div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(128px, 1fr))', gap: 10 }}>
          {stats.map(([k, a, b, c]) => <div key={k} className="recap" style={{ background: c.light }}><div className="row between" style={{ alignItems: 'baseline' }}><span className="pct">{a.toLocaleString('en-GB')}</span><b className="s">{delta(a, b)}</b></div><div className="s strong">{k}</div></div>)}
        </div>
      </section>

      <div className="halves">
        <section className="col" style={{ gap: 14, minWidth: 0, maxWidth: 440 }}>
          <div className="row wrap between"><h2 className="h">{MONTHS[now.getMonth()]}</h2><span className="row sub" style={{ gap: 5 }} aria-hidden="true">Less {HC.map((c, i) => <i key={c} className="key" style={dot(i)} />)} More</span></div>
          <div className="heat" role="img" aria-label={`Daily activity for ${MONTHS[now.getMonth()]}`}>
            {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((x, i) => <span key={i} className="dow">{x}</span>)}
            {heat.map((c) => c.blank ? <span key={c.key} /> : <i key={c.key} title={c.label} style={{ ...dot(c.lv), ...(c.key === ymd(now) ? { border: '2px solid var(--ink)' } : {}) }} />)}
          </div>
        </section>
        <WeeklyReceipt />
      </div>

      <div className="halves">
        <section style={{ minWidth: 0 }}>
          <h2 className="h" style={{ paddingBottom: 12 }}>Proof of Work Log</h2>
          {d.activity.length === 0 && <p className="sub">Your wins will show up here. Tick off a task or finish a room session.</p>}
          {d.activity.slice(0, 8).map((l) => <div key={l.id} className="log"><div className="grow"><b>{l.what}</b><div className="sub">{fmtWhen(l.created_at)}</div></div><b className="s">+{l.pts}</b></div>)}
        </section>
        <BadgeCard badges={d.badges} />
      </div>
      {wrap && <Wrapped onClose={() => setWrap(false)} />}
    </main>
  )
}
