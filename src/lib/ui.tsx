import Confetti from '../components/Confetti'
import { GoalMedal } from '../components/Icons'
import { PALETTE } from './colours'
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'

export type Celebration = { tag: string; title: string; text: string; btn?: string; stats?: [string, string | number][]; onBtn?: () => void; medal?: 'gold'; undo?: { label: string; run: () => void }; view?: (close: () => void) => ReactNode } // view replaces the standard card
type ToastAction = { label: string; run: () => void }
type UiCtx = { say: (m: string, action?: ToastAction) => void; celebrate: (c: Celebration) => void; celebrating: boolean; hold: () => () => void }
const Ctx = createContext<UiCtx>({ say: () => {}, celebrate: () => {}, celebrating: false, hold: () => () => {} })
export const useUi = () => useContext(Ctx)
/** While a form using this is open, celebrations wait, so a full-screen one can't cover what someone is typing. */
export function useHoldCelebrations() { const { hold } = useUi(); useEffect(() => hold(), [hold]) }

export function UiProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ text: string; action?: ToastAction } | null>(null)
  const [queue, setQueue] = useState<Celebration[]>([])
  const [holds, setHolds] = useState(0)
  const hold = useCallback(() => { setHolds((n) => n + 1); return () => setHolds((n) => n - 1) }, [])
  const t = useRef<number | undefined>(undefined)
  const say = useCallback((m: string, action?: ToastAction) => {
    // A toast with something to tap stays up longer.
    setToast({ text: m, action }); window.clearTimeout(t.current); t.current = window.setTimeout(() => setToast(null), action ? 7000 : 2800)
  }, [])
  const celebrate = useCallback((c: Celebration) => setQueue((q) => [...q, c]), [])
  const cel = holds > 0 ? undefined : queue[0]
  const close = () => { cel?.onBtn?.(); setQueue((q) => q.slice(1)) }

  return (
    <Ctx.Provider value={{ say, celebrate, celebrating: queue.length > 0, hold }}>
      {children}
      {toast && <div role="status" className="toast">{toast.text}{toast.action && <button onClick={() => { const { run } = toast.action!; setToast(null); run() }}>{toast.action.label}</button>}</div>}
      {cel?.view?.(close)}
      {cel && !cel.view && (
        <div className="overlay" style={{ zIndex: 50 }} onClick={(e) => { if (e.target === e.currentTarget) setQueue((q) => q.slice(1)) }}>
          <div className="card modal popin celebration" role="dialog" aria-modal="true" aria-label="Celebration">
            {cel.medal === 'gold' && <GoalMedal size={104} />}
            <span className="pill">{cel.tag}</span>
            <h2 className="h" style={{ fontSize: 'var(--fs-page)', lineHeight: 1.2 }}>{cel.title}</h2>
            <div>{cel.text}</div>
            {cel.stats && <div className="celebration-stats">{cel.stats.map(([k, v], i) => <div key={k} className="fact" style={{ background: PALETTE[i % 5].light }}><b>{v}</b><span>{k}</span></div>)}</div>}
            <button className="btno" onClick={close} autoFocus>{cel.btn || 'Keep the momentum'}</button>
            {cel.undo && <button className="btn-link quiet" onClick={() => { cel.undo!.run(); setQueue((q) => q.slice(1)) }}>{cel.undo.label}</button>}
          </div>
          <Confetti />
        </div>
      )}
    </Ctx.Provider>
  )
}

export async function copyText(text: string) {
  try { await navigator.clipboard.writeText(text); return true } catch { return false }
}
