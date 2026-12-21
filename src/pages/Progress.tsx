import { useMemo, useState } from 'react'
import { useData } from '../lib/data'
import { addDays, fmtWhen, MON3, MONTHS, weekOfMonth, ymd } from '../lib/dates'
import RequireLogin from '../components/RequireLogin'
import Wrapped from '../components/Wrapped'

const HC = ['#FBF1E6', '#FCE2C8', '#F6B37E', '#E2621F']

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

  return (
    <main className="page">
      <div className="page-head">
        <div><h1 className="h">Progress &amp; Proof</h1><div className="sub" style={{ fontSize: 15 }}>Evidence that you're showing up and moving forward.</div></div>
        <div className="row wrap"><span className="pill">Total momentum: {d.points} pts</span><button className="btno round" onClick={() => setWrap(true)}>Play my {now.getFullYear()} Wrapped</button></div>
      </div>

      <div className="grid-main" style={{ alignItems: 'stretch' }}>
        <section className="card col" style={{ gap: 14, minWidth: 0 }}>
          <div className="row wrap between"><h2 className="h" style={{ fontSize: 20 }}>{MONTHS[now.getMonth()]} Momentum Heat Map</h2>
            <span className="row" style={{ gap: 4, fontSize: 12, fontWeight: 700, color: '#8A7B6E' }}>Less {HC.slice(1).map((c) => <span key={c} style={{ width: 11, height: 11, borderRadius: 3, background: c }} />)} More</span></div>
          <div className="heat" role="img" aria-label={`Daily activity heat map for ${MONTHS[now.getMonth()]}`}>
            {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((x, i) => <span key={i} className="dow">{x}</span>)}
            {heat.map((c) => <span key={c.key} title={c.label} style={{ background: c.blank ? 'transparent' : HC[c.lv], outline: c.key === ymd(now) ? '2px solid #2A1D14' : undefined }} />)}
          </div>
        </section>
        <section className="card receipt col" style={{ gap: 10 }}>
          <div className="top"><h2 className="h" style={{ fontSize: 20 }}>Weekly Receipt</h2><span style={{ fontSize: 13, fontWeight: 800, color: '#B9481A' }}>{MON3[now.getMonth()]} Wk {weekOfMonth(now)}</span></div>
          <div className="line"><span>Micro-tasks completed</span><b>{d.week.tasks}</b></div>
          <div className="line"><span>Co-working sessions</span><b>{d.week.sessions}</b></div>
          <div className="line"><span>Active streak</span><b style={{ color: '#B9481A' }}>{d.streak} day{d.streak === 1 ? '' : 's'}</b></div>
          <div className="line"><span>Points earned</span><b>{d.week.points} pts</b></div>
          <div style={{ marginTop: 'auto', textAlign: 'center', background: '#fff', border: '1px solid #F1E4D6', borderRadius: 14, padding: 12, fontSize: 14, fontWeight: 700 }}>{d.week.tasks + d.week.sessions > 0 ? 'You did more than you think this week.' : 'A fresh week. One tiny win gets it moving.'}</div>
        </section>
      </div>

      <section className="card col" style={{ gap: 12 }}>
        <div className="row wrap between"><h2 className="h" style={{ fontSize: 20 }}>{MONTHS[now.getMonth()]} recap</h2><span className="sub">compared with {month.prevName}</span></div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10 }}>
          {([['Active days', month.cur.days, month.prev.days], ['Micro-tasks', month.cur.tasks, month.prev.tasks], ['Room sessions', month.cur.sessions, month.prev.sessions], ['Points', month.cur.points, month.prev.points]] as const).map(([k, a, b]) => (
            <div key={k} style={{ background: '#FDF3EA', borderRadius: 16, padding: '14px 16px' }}><div style={{ fontSize: 26, fontWeight: 800 }}>{a}</div><div className="row between"><span style={{ fontSize: 12, fontWeight: 700, color: '#6E6054' }}>{k}</span>{delta(a, b) && <span style={{ fontSize: 12, fontWeight: 800, color: a >= b ? '#1E7A4D' : '#8A7B6E' }}>{delta(a, b)}</span>}</div></div>
          ))}
        </div>
      </section>

      <div className="grid-2">
        <section className="card col" style={{ gap: 10 }}>
          <h2 className="h" style={{ fontSize: 20 }}>Proof of Work Log</h2>
          {d.activity.length === 0 && <div className="empty">Your wins will show up here. Tick off a task or finish a room session.</div>}
          {d.activity.slice(0, 8).map((l) => (
            <div key={l.id} className="soft-box row" style={{ gap: 10 }}>
              <div className="grow"><div style={{ fontSize: 14, fontWeight: 700 }}>{l.what}</div><div className="sub" style={{ fontSize: 12 }}>{fmtWhen(l.created_at)}</div></div>
              <span style={{ fontSize: 12, fontWeight: 800, color: '#B9481A', background: '#fff', border: '1px solid #F3D9C6', borderRadius: 99, padding: '4px 9px' }}>+{l.pts}</span>
            </div>
          ))}
        </section>
        <section className="card col" style={{ gap: 12 }}>
          <h2 className="h" style={{ fontSize: 20 }}>Badge Showcase</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
            {d.badges.map((b) => (
              <div key={b.key} className={`badge-card ${b.on ? 'on' : 'off'}`}>
                <div className="row between"><span style={{ width: 30, height: 30, borderRadius: '50%', ...(b.on ? { background: 'linear-gradient(135deg,#E2752F,#C24E18)' } : { border: '2px dashed #D9C6B4' }) }} /><span style={{ fontSize: 11, fontWeight: 800, borderRadius: 99, padding: '3px 9px', ...(b.on ? { background: '#C9531C', color: '#fff' } : { background: '#fff', color: '#8A7B6E', border: '1px solid #EAD9C8' }) }}>{b.on ? 'Unlocked' : 'Locked'}</span></div>
                <div style={{ fontSize: 14, fontWeight: 800, marginTop: 8 }}>{b.name}</div><div className="sub" style={{ fontSize: 12 }}>{b.desc}</div>
              </div>
            ))}
          </div>
        </section>
      </div>
      {wrap && <Wrapped onClose={() => setWrap(false)} />}
    </main>
  )
}
