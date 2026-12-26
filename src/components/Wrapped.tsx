import { useEffect, useMemo, useState } from 'react'
import { useData } from '../lib/data'
import { addDays, MONTHS, parseYmd, ymd } from '../lib/dates'
import { PALETTE } from '../lib/colours'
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

  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [onClose])

  const s = slides[i]
  const share = async () => {
    const text = `My ${year} in momentum: ${slides[0].big} showing up, ${slides[0].chips.join(', ')}. ${appUrl('')}`
    if (navigator.share) { try { await navigator.share({ title: `My ${year} Wrapped`, text }); return } catch { /* cancelled */ } }
    const ok = await copyText(text); say(ok ? 'Copied. Paste it anywhere to share.' : text)
  }

  return (
    <div className="wrapped" role="dialog" aria-modal="true" aria-label={`Your ${year} Wrapped`} style={{ background: PALETTE[[2, 0, 3, 1, 4, 2][i]].light }}>
      <div className="row"><div className="pips grow" aria-hidden="true">{slides.map((_, k) => <i key={k} className={k <= i ? 'on' : ''} />)}</div><button className="close-btn" onClick={onClose} aria-label="Close" autoFocus>×</button></div>
      <div key={i} className="col popin wrapped-slide">
        <b style={{ fontSize: 'var(--fs-lg)' }}>{s.kicker}</b>
        <div className="wrapped-big">{s.big}</div>
        <p>{s.text}</p>
        {s.medals && <div className="col" style={{ gap: 8 }}>{s.medals.map((m) => <div key={m.id} className="row wrapped-medal"><GoalMedal size={40} /><div style={{ minWidth: 0 }}><b>{m.title}</b><div className="s">{m.when}</div></div></div>)}</div>}
        <div className="row wrap" style={{ gap: 8, paddingTop: 6 }}>{s.chips.map((c) => <span key={c} className="tag big">{c}</span>)}</div>
      </div>
      <div className="row between"><button className="btn-link" disabled={i === 0} onClick={() => setI(i - 1)}>Back</button><button className="btnw" onClick={share}>Share</button><button className="btno" onClick={() => (i >= slides.length - 1 ? onClose() : setI(i + 1))}>{i >= slides.length - 1 ? 'Finish' : 'Next'}</button></div>
    </div>
  )
}
