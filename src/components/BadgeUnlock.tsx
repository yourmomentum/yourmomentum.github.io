import { Link } from 'react-router-dom'
import type { Badge } from '../lib/badges'
import BadgeMedal from './BadgeMedal'
import Confetti from './Confetti'
import Modal from './Modal'

/** The moment one or more badges are earned. Several at once share one pop-up. */
export default function BadgeUnlock({ badges, onClose }: { badges: Badge[]; onClose: () => void }) {
  const one = badges.length === 1 ? badges[0] : null
  return (<>
    <Modal label={one ? `Badge unlocked: ${one.name}` : `${badges.length} badges unlocked`} onClose={onClose} head={<div className="sub strong">{one ? 'Badge unlocked' : 'Badges unlocked'}</div>}>
      <div className="col" style={{ alignItems: 'center', textAlign: 'center', gap: 12 }}>
        {one
          ? <div className="popin"><BadgeMedal badge={one} size={150} /></div>
          : <div className="popin row wrap" style={{ justifyContent: 'center' }}>{badges.slice(0, 9).map((b) => <BadgeMedal key={b.key} badge={b} size={badges.length > 4 ? 76 : 104} />)}</div>}
        <h2 className="h" style={{ fontSize: 'var(--fs-page)', lineHeight: 1.2 }}>{one ? one.name : `${badges.length} badges are yours`}</h2>
        <div>{one ? `${one.desc}. This one\u2019s yours for good.` : `${badges.slice(0, 3).map((b) => b.name).join(', ')}${badges.length > 3 ? ` and ${badges.length - 3} more` : ''}. They\u2019re yours for good.`}</div>
      </div>
      <button className="btno" onClick={onClose}>Love it</button>
      <Link to="/badges" onClick={onClose} className="btn-link" style={{ alignSelf: 'center' }}>See all badges</Link>
    </Modal>
    <Confetti />
  </>)
}
