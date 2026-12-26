import { useState } from 'react'
import { useData } from '../lib/data'
import { useUi } from '../lib/ui'
import Modal from './Modal'

/** After a goal is finished: start something from Someday, or rest. Resting is the main button on purpose. */
export default function WhatNext({ onClose }: { onClose: () => void }) {
  const d = useData()
  const { say } = useUi()
  const [busy, setBusy] = useState(false)
  if (d.somedayGoals.length === 0 || d.goalsFull) return null
  const rest = () => { onClose(); document.getElementById('achieved')?.scrollIntoView({ block: 'center' }) }
  return (
    <Modal label="What next?" onClose={onClose} head={<h2 className="h title">Bring one in from Someday?</h2>}>
      <div className="sub lead">You’ve made some room. Start something new, or enjoy the space for a while.</div>
      {d.somedayGoals.map((g) => (
        <div key={g.id} className="soft-box row between">
          <div style={{ minWidth: 0, overflowWrap: 'anywhere' }}><b>{g.title}</b><div className="sub">{g.area}{g.pct > 0 ? `, ${g.pct}% so far` : ''}</div></div>
          <button className="btnw" style={{ flex: 'none' }} disabled={busy} aria-label={`Start "${g.title}"`} onClick={async () => { setBusy(true); const ok = await d.startGoal(g.id); setBusy(false); if (ok) { say('Started. It\u2019s with your active goals now.'); onClose() } }}>Start this</button>
        </div>
      ))}
      <button className="btno" onClick={rest}>Just rest for now</button>
      <div className="sub" style={{ textAlign: 'center' }}>Your Someday list will be there when you’re ready.</div>
    </Modal>
  )
}
