import { useData, type Goal } from '../lib/data'
import { useUi } from '../lib/ui'

/** Whether a slice is already on today's list or the Later shelf. */
export function useOnList() {
  const { todayTasks, laterTasks } = useData()
  return (g: Goal, step: string) => [...todayTasks, ...laterTasks].some((t) => t.goal_id === g.id && t.label === step)
}

/** The slice helper: a goal's small steps, each one tap away from today's list. */
export default function Slices({ goal: g, on = 'white' }: { goal: Goal; on?: 'white' | 'colour' }) {
  const { addTask } = useData()
  const { say } = useUi()
  const onList = useOnList()
  const steps = g.steps.filter(Boolean)
  if (!steps.length) return <div className="s">No slices yet. Tap Edit to add some.</div>
  const add = async (s: string) => {
    const where = await addTask(s, { goal_id: g.id })
    if (where) say(where === 'today' ? 'Added to today\u2019s list.' : 'Your Top 3 is full, so it\u2019s on your Later shelf.')
  }
  return (
    <ul className={`plain slices ${on}`}>
      {steps.map((s) => { const added = onList(g, s); return <li key={s}><span className="grow">{s}</span><button className={on === 'white' ? 'btnl' : 'btnw'} disabled={added} aria-label={added ? undefined : `Add to today: ${s}`} onClick={() => add(s)}>{added ? 'Added' : 'Add to today'}</button></li> })}
    </ul>
  )
}
