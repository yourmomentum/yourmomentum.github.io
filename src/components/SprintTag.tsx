import { useData } from '../lib/data'
import { FlagIcon } from './Icons'

/** The sprint challenge, kept small. It counts days by itself when a task or room session is finished. */
export default function SprintTag() {
  const { challenge: ch, challengeDays, startChallenge } = useData()
  if (!ch) return null
  if (ch.completed_at) {
    const n = ch.days_target < 7 ? 7 : ch.days_target < 14 ? 14 : 30
    return <button className="pill" onClick={() => startChallenge(n)}><FlagIcon size={15} />Start a {n}-day sprint</button>
  }
  return <span className="pill" title={ch.description}><FlagIcon size={15} />{ch.days_target}-day sprint: {challengeDays.length} of {ch.days_target} days</span>
}
