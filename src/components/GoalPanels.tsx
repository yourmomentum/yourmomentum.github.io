import { useData, type Goal } from '../lib/data'
import { currentOf, isOver, milestonesOf, monthName, openMonth } from '../lib/milestones'
import GoalEditor from './GoalEditor'
import { MilestoneList, MilestonePicker, type Pick } from './Milestones'
import Modal from './Modal'
import { Figure, stepsText, Trail } from './ProgressTrail'
import Slices from './Slices'

export type Panel = { kind: 'look' | 'list'; id: string } | { kind: 'pick'; id: string; pick: Pick } | { kind: 'edit'; goal: Partial<Goal> }
/** Opens a goal in the form, with a few empty lines for more slices. */
export const editPanel = (g: Goal): Panel => ({ kind: 'edit', goal: { ...g, steps: [...g.steps, '', '', ''].slice(0, Math.max(3, g.steps.length + 1)) } })

/** Every pop-up about a goal, shared by Focus and Goals. One is open at a time. */
export default function GoalPanels({ panel, onPanel }: { panel: Panel | null; onPanel: (p: Panel | null) => void }) {
  const d = useData()
  if (!panel) return null
  const close = () => onPanel(null)
  if (panel.kind === 'edit') return <GoalEditor goal={panel.goal} onClose={close} />
  const g = d.activeGoals.find((x) => x.id === panel.id)
  if (!g) return null
  if (panel.kind === 'pick') return <MilestonePicker key={`${g.id}-${panel.pick}`} goal={g} pick={panel.pick} onClose={close} />
  if (panel.kind === 'list') return <MilestoneList goal={g} onClose={close} onChoose={() => onPanel({ kind: 'pick', id: g.id, pick: 'next' })} onSmaller={() => onPanel({ kind: 'pick', id: g.id, pick: 'smaller' })} />
  const ms = milestonesOf(g), cur = currentOf(ms)
  return (
    <Modal label={g.title} onClose={close} head={<><h2 className="h title">{g.title}</h2><div className="sub">{g.area}</div></>}>
      <div className="panel col" style={{ gap: 10, background: d.colourOf(g.id).light }}><Figure goal={g} /><Trail goal={g} /><span className="s">{stepsText(d.goalSteps[g.id] ?? 0)}</span></div>
      <div><h3 className="h">Slice helper</h3><Slices goal={g} /></div>
      <div><h3 className="h">{isOver(cur) ? `How did ${monthName(cur!.month)} go?` : `${monthName(cur?.month ?? openMonth(ms))} milestone`}</h3><div style={{ marginTop: 4, overflowWrap: 'anywhere' }}>{cur?.title ?? 'Not chosen yet'}</div></div>
      <div className="row wrap"><button className="btnl" onClick={() => onPanel({ kind: 'list', id: g.id })}>Mini milestones</button><button className="btnl" onClick={() => onPanel(editPanel(g))}>Edit goal</button></div>
    </Modal>
  )
}
