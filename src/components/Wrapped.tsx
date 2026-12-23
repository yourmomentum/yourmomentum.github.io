import { useEffect, useMemo, useState } from 'react'
import { useData } from '../lib/data'
import { addDays, MONTHS, parseYmd, ymd } from '../lib/dates'
import { copyText, useUi } from '../lib/ui'
import { appUrl } from '../lib/supabase'
import { GoalMedal } from './Icons'

type Slide = { kicker: string; big: string; text: string; chips: string[]; medals?: { id: string; title: string; when: string }[] }

export default function Wrapped({ onClose }: { onClose: () => void }) {
  const d = useData()
  const { say } = useUi()
  const [i, setI] = useState(0)
  const year = new Date().getFullYear()

  // Goals finished this year, in the order they happened, and how many tasks they took.
  const finished = useMemo(() => d.achievedGoals.filter((g) => g.finished_at && new Date(g.finished_at).getFullYear() === year).reverse(), [d.achievedGoals, year])
  const [finishedTasks, setFinishedTasks] = useState<number | null>(null)
  const { taskCount } = d
  useEffect(() => {
    taskCount(finished.map((g) => g.id)).then(setFinishedTasks)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished])

  const slides: Slide[] = useMemo(() => {
    const acts = d.activity.filter((a) => new Date(a.created_at).getFullYear() === year)
    const sessions = d.sessions.filter((s) => new Date(s.created_at).getFullYear() === year)
    const days = [...new Set(acts.map((a) => ymd(new Date(a.created_at))))].sort()
    let best = 0, run = 0, prev = ''
    days.forEach((k) => { run = prev && ymd(addDays(parseYmd(prev), 1)) === k ? run + 1 : 1; best = Math.max(best, run); prev = k })
    const byMonth = Array(12).fill(0); acts.forEach((a) => byMonth[new Date(a.created_at).getMonth()]++)
    const bm = byMonth.indexOf(Math.max(...byMonth))
    const tasks = acts.filter((a) => a.kind === 'task').length
    const moved = d.goals.filter((g) => g.pct > 0)
    return [
      { kicker: 'This year you showed up on', big: `${days.length} day${days.length === 1 ? '' : 's'}`, text: days.length > 180 ? 'That\u2019s more than half the year with forward motion. Not perfect. Real.' : 'Every one of those days counted. Momentum is built a day at a time.', chips: [`${tasks} tasks`, `${sessions.length} room sessions`] },
      { kicker: 'You moved your goals forward', big: `${moved.length} of ${d.goals.length || 0}`, text: d.goals.length ? 'Big goals, broken into small steps, actually moving.' : 'Next year starts with one goal. Add it whenever you\u2019re ready.', chips: d.goals.slice(0, 3).map((g) => `${g.title} ${g.pct}%`) },
      ...(finished.length ? [{
        kicker: 'This year you finished', big: `${finished.length} goal${finished.length === 1 ? '' : 's'}`,
        text: finishedTasks && finishedTasks > 1 ? `That took ${finishedTasks} small tasks. You did every one of them.` : 'Done, and yours to keep.',
        chips: finished.length > 3 ? [`and ${finished.length - 3} more`] : [],
        medals: finished.slice(-3).map((g) => { const x = new Date(g.finished_at!); return { id: g.id, title: g.title, when: `${x.getDate()} ${MONTHS[x.getMonth()]}` } }),
      }] : []),
      { kicker: 'Your best month was', big: acts.length ? MONTHS[bm] : '—', text: acts.length ? 'Something clicked. Let\u2019s make next year full of those.' : 'Your best month is still ahead of you.', chips: [`${byMonth[bm]} wins`, `${best}-day best streak`] },
      { kicker: 'You never worked alone', big: `${sessions.length} session${sessions.length === 1 ? '' : 's'}`, text: 'Co-working in rooms with people showing up just like you.', chips: [`${sessions.filter((s) => s.result === 'done').length} intents delivered`, `${sessions.filter((s) => s.result !== 'done').length} honest check-ins`] },
      { kicker: `Your word for ${year + 1}`, big: 'Momentum', text: 'Keep stacking tiny wins. Your next challenge starts whenever you are ready.', chips: [`${d.points} points`, `${d.badges.filter((b) => b.on).length} badges`] },
    ]
  }, [d, year, finished, finishedTasks])

  const s = slides[i]
  const share = async () => {
    const text = `My ${year} in momentum: ${slides[0].big} showing up, ${slides[0].chips.join(', ')}. ${appUrl('')}`
    if (navigator.share) { try { await navigator.share({ title: `My ${year} Wrapped`, text }); return } catch { /* cancelled */ } }
    const ok = await copyText(text); say(ok ? 'Copied. Paste it anywhere to share.' : text)
  }

  return (
    <div className="overlay" style={{ zIndex: 48, background: '#24170F' }}>
      <div role="dialog" aria-modal="true" aria-label={`Your ${year} Wrapped`} style={{ width: '100%', maxWidth: 420, display: 'flex', flexDirection: 'column', gap: 14, color: '#fff' }}>
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${slides.length}, minmax(0,1fr))`, gap: 5 }}>{slides.map((_, k) => <span key={k} style={{ height: 4, borderRadius: 2, background: k <= i ? '#fff' : '#5C4636' }} />)}</div>
        <div className="row between" style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: '#E9D8C8' }}><span>Your {year} in momentum</span><button onClick={onClose} aria-label="Close" style={{ background: 'none', border: 0, color: '#fff', fontSize: 22, minHeight: 44, minWidth: 44 }}>×</button></div>
        <div key={i} className="hero popin" style={{ minHeight: 'min(430px, 62dvh)', borderRadius: 32, padding: '30px 26px', display: 'flex', flexDirection: 'column', gap: 14 }}>
          <span aria-hidden="true" style={{ position: 'absolute', right: -60, top: -60, width: 220, height: 220, borderRadius: '50%', background: 'rgba(255,255,255,.08)' }} />
          <div style={{ fontSize: 'var(--fs-md)', fontWeight: 700, color: '#FFE3C7' }}>{s.kicker}</div>
          <div style={{ fontSize: 'clamp(40px, 12vw, 52px)', fontWeight: 800, letterSpacing: '-.04em', lineHeight: 0.95, overflowWrap: 'anywhere' }}>{s.big}</div>
          <div style={{ fontSize: 'var(--fs-lg)', fontWeight: 600, lineHeight: 1.4 }}>{s.text}</div>
          {s.medals && <div className="col" style={{ gap: 10, marginTop: 'auto' }}>{s.medals.map((m) => (
            <div key={m.id} className="row" style={{ gap: 14, background: '#FFF8E8', color: '#2A1D14', borderRadius: 18, padding: '12px 14px' }}><GoalMedal size={44} /><div style={{ minWidth: 0, overflowWrap: 'anywhere' }}><div style={{ fontSize: 'var(--fs-md)', fontWeight: 800, lineHeight: 1.25 }}>{m.title}</div><div style={{ fontSize: 'var(--fs-sm)', fontWeight: 600, color: '#6B4700' }}>{m.when}</div></div></div>
          ))}</div>}
          <div className="row wrap" style={{ gap: 8, marginTop: s.medals ? 0 : 'auto' }}>{s.chips.map((c) => <span key={c} style={{ background: 'rgba(255,255,255,.18)', borderRadius: 99, padding: '8px 13px', fontSize: 'var(--fs-sm)', fontWeight: 700 }}>{c}</span>)}</div>
        </div>
        <div className="row">
          <button onClick={() => setI(Math.max(0, i - 1))} style={{ flex: 1, background: 'none', border: '1.5px solid #5C4636', color: '#fff', borderRadius: 16, minHeight: 48, fontSize: 'var(--fs-sm)', fontWeight: 700 }}>← Back</button>
          <button onClick={share} style={{ flex: 1, background: 'none', border: '1.5px solid #5C4636', color: '#fff', borderRadius: 16, minHeight: 48, fontSize: 'var(--fs-sm)', fontWeight: 700 }}>Share</button>
          <button onClick={() => (i >= slides.length - 1 ? onClose() : setI(i + 1))} style={{ flex: 1.4, background: '#fff', border: 0, color: '#B9481A', borderRadius: 16, minHeight: 48, fontSize: 'var(--fs-sm)', fontWeight: 800 }}>{i >= slides.length - 1 ? 'Done' : 'Next →'}</button>
        </div>
      </div>
    </div>
  )
}
