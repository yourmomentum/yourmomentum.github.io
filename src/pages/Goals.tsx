import { useState } from 'react'
import { MAX_ACTIVE, useData, type Goal } from '../lib/data'
import { useUi } from '../lib/ui'
import { currentOf, isOver, milestonesOf, monthName, thisMonth } from '../lib/milestones'
import RequireLogin from '../components/RequireLogin'
import AchievedList from '../components/AchievedList'
import GoalPanels, { editPanel, type Panel } from '../components/GoalPanels'
import { MilestoneCard } from '../components/Milestones'
import { Figure, stepsText, Trail } from '../components/ProgressTrail'
import Slices from '../components/Slices'
import SomedayList from '../components/SomedayList'
import WhatNext from '../components/WhatNext'

type View = 'Yearly' | 'Monthly'

export default function Goals() { return <RequireLogin what="goals"><GoalsInner /></RequireLogin> }

function GoalsInner() {
  const d = useData()
  const { say } = useUi()
  const [view, setView] = useState<View>('Yearly')
  const [sliced, setSliced] = useState<Record<string, boolean>>({})
  const [panel, setPanel] = useState<Panel | null>(null)
  const [next, setNext] = useState(false)
  const [finishing, setFinishing] = useState<string | null>(null)
  const finish = async (g: Goal) => { setFinishing(g.id); await d.finishGoal(g.id, () => setNext(true)); setFinishing(null) }
  const add = () => setPanel({ kind: 'edit', goal: { area: 'Career', title: '', pct: 0, month_focus: '', week_focus: '', steps: ['', '', ''], someday: d.goalsFull } })

  return (
    <main className="page">
      <div className="page-head">
        <div><h1 className="h">Goals</h1><div className="sub lead">{view === 'Monthly' ? 'One milestone at a time for each goal.' : 'Zoom out for the year, or in to this month.'}</div>{d.activeCount > 0 && <div className="sub strong">{d.activeCount > MAX_ACTIVE ? `${d.activeCount} active goals` : `${d.activeCount} of ${MAX_ACTIVE} active goals`}</div>}</div>
        <div className="row wrap">
          <div className="seg">{(['Yearly', 'Monthly'] as View[]).map((v) => <button key={v} className={v === view ? 'on' : ''} aria-pressed={v === view} onClick={() => setView(v)}>{v}</button>)}</div>
          <button className="btno" onClick={add}>+ Add goal</button>
        </div>
      </div>
      {!d.loading && d.goals.length === 0 && d.somedayGoals.length === 0 && (
        <div className="panel empty">
          <h2 className="h">What do you want to be true by the end of the year?</h2>
          <p>Add one to three goals. We'll help you turn each into a milestone for this month and small slices for today.</p>
          <button className="btno" onClick={add}>Add my first goal</button>
        </div>
      )}
      {!d.loading && d.activeCount === 0 && d.goals.length + d.somedayGoals.length > 0 && (
        <div className="panel empty">
          <h2 className="h">No active goals right now.</h2>
          <p>Enjoy the space, or start something new whenever you’re ready.</p>
        </div>
      )}
      <div className="grid-cards goals">
        {d.activeGoals.map((g) => {
          const open = !!sliced[g.id]
          const helper = (button: string) => (
            <div className="row">
              <button className={`${button} grow`} aria-expanded={open} onClick={() => setSliced((x) => ({ ...x, [g.id]: !x[g.id] }))}>{open ? 'Hide slices' : 'Slice helper'}</button>
              <button className={button} aria-label={`Edit ${g.title}`} onClick={() => setPanel(editPanel(g))}>Edit</button>
            </div>
          )
          if (view === 'Monthly') return <MilestoneCard key={g.id} goal={g} onPick={(pick) => setPanel({ kind: 'pick', id: g.id, pick })} onList={() => setPanel({ kind: 'list', id: g.id })}>{open && <Slices goal={g} />}{helper('btnl')}</MilestoneCard>
          const cur = currentOf(milestonesOf(g)), over = isOver(cur)
          return (
            <article key={g.id} className="goal-card" style={{ background: d.colourOf(g.id).light }}>
              <span className="tag">{g.area}</span>
              <h2 className="h">{g.title}</h2>
              <Figure goal={g} />
              <Trail goal={g} />
              <span className="s">{stepsText(d.goalSteps[g.id] ?? 0)}</span>
              <div style={{ padding: '4px 0' }}>
                <div className="s">{over ? `How did ${monthName(cur!.month)} go?` : milestoneLabel(cur?.month)}</div>
                <b style={{ overflowWrap: 'anywhere' }}>{cur?.title || 'Not set yet. Choose one under Monthly.'}</b>
                {over && <div style={{ paddingTop: 8 }}><button className="btnw" onClick={() => setView('Monthly')}>Take a look</button></div>}
              </div>
              {open && <Slices goal={g} on="colour" />}
              {helper('btnw')}
              <div className="row wrap" style={{ gap: '4px 14px' }}>
                <button className="btn-link" disabled={finishing === g.id} aria-label={`Mark "${g.title}" as complete`} onClick={() => finish(g)}>Mark as complete</button>
                <button className="btn-link" aria-label={`Move "${g.title}" to Someday`} onClick={async () => { if (await d.parkGoal(g.id)) say('Moved to Someday. Its progress is safe.') }}>Move to Someday</button>
              </div>
            </article>
          )
        })}
      </div>
      <SomedayList onEdit={(g) => setPanel(editPanel(g))} />
      <AchievedList />
      <GoalPanels panel={panel} onPanel={setPanel} />
      {next && <WhatNext onClose={() => setNext(false)} />}
    </main>
  )
}

const milestoneLabel = (month = thisMonth()) => (month > thisMonth() ? 'Next month\u2019s milestone' : month < thisMonth() ? `${monthName(month)}\u2019s milestone` : 'This month\u2019s milestone')
