import { CONFETTI } from '../lib/colours'

/** Falls once over whatever is being celebrated. */
export default function Confetti() {
  return (
    <div className="confetti" aria-hidden="true">
      {Array.from({ length: 40 }, (_, i) => <span key={i} className="conf" style={{ left: `${(i * 37) % 100}%`, top: `${((i * 23) % 30) - 10}%`, width: [8, 10, 12][i % 3], height: [8, 14, 12][(i * 7) % 3], background: CONFETTI[i % 5], borderRadius: i % 2 ? '50%' : 3, animationDelay: `${(i % 6) * 0.11}s` }} />)}
    </div>
  )
}
