import { GoalMedal } from '../components/Icons'
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'

export type Celebration = { tag: string; title: string; text: string; btn?: string; stats?: [string, string | number][]; onBtn?: () => void; medal?: 'gold'; undo?: { label: string; run: () => void }; view?: (close: () => void) => ReactNode } // view replaces the standard card
type ToastAction = { label: string; run: () => void }
type UiCtx = { say: (m: string, action?: ToastAction) => void; celebrate: (c: Celebration) => void; celebrating: boolean; hold: () => () => void }
const Ctx = createContext<UiCtx>({ say: () => {}, celebrate: () => {}, celebrating: false, hold: () => () => {} })
export const useUi = () => useContext(Ctx)
/** While a form using this is open, celebrations wait, so a full-screen one can't cover what someone is typing. */
export function useHoldCelebrations() { const { hold } = useUi(); useEffect(() => hold(), [hold]) }

const CC = ['#E2621F', '#F6B37E', '#FFD27A', '#C24E18', '#F59A5C', '#FFFFFF']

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
        <div className="overlay" style={{ zIndex: 50, background: 'rgba(42,29,20,.55)', overflow: 'hidden' }} onClick={(e) => { if (e.target === e.currentTarget) setQueue((q) => q.slice(1)) }}>
          <div aria-hidden="true" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
            {Array.from({ length: 40 }, (_, i) => {
              const w = [8, 10, 12][i % 3], h = [8, 14, 18][(i * 7) % 3]
              return <span key={i} className="conf" style={{ left: `${(i * 37) % 100}%`, top: `${(i * 23) % 30}%`, width: w, height: h, background: CC[i % 6], borderRadius: w === h ? '50%' : 3, animationDelay: `${(i % 6) * 0.11}s` }} />
            })}
          </div>
          <div className="popin" role="dialog" aria-modal="true" aria-label="Celebration" style={{ position: 'relative', background: '#fff', borderRadius: 32, padding: '34px 30px 28px', maxWidth: 440, width: '100%', textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center', marginTop: 60 }}>
            {cel.medal === 'gold' ? <div style={{ marginTop: -96 }}><GoalMedal size={124} /></div> : <svg width="120" height="132" viewBox="0 0 128 140" aria-hidden="true" style={{ marginTop: -96 }}><path d="M40 70 28 132l36-18 36 18-12-62z" fill="#C24E18" /><circle cx="64" cy="58" r="52" fill="#FFFFFF" /><circle cx="64" cy="58" r="46" fill="#E2621F" /><circle cx="64" cy="58" r="36" fill="none" stroke="#FFD6B5" strokeWidth="3" strokeDasharray="4 5" /><path d="M64 34c2 8 12 12 12 24a12 12 0 0 1-24 0c0-6 4-10 6-12 0 4 2 6 4 6 0-6-2-12 2-18z" fill="#FFFFFF" /></svg>}
            <span className="pill sm">{cel.tag}</span>
            <h2 className="h" style={{ fontSize: 'var(--fs-page)', lineHeight: 1.1 }}>{cel.title}</h2>
            <div className="sub" style={{ fontSize: 'var(--fs-md)' }}>{cel.text}</div>
            {cel.stats && (
              <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cel.stats.length}, minmax(0,1fr))`, gap: 8, width: '100%', margin: '4px 0' }}>
                {cel.stats.map(([k, v]) => <div key={k} style={{ background: cel.medal ? '#FFFAEE' : '#FDF3EA', borderRadius: 16, padding: '12px 6px' }}><div style={{ fontSize: 'var(--fs-lg)', fontWeight: 800 }}>{v}</div><div style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: '#6E6054' }}>{k}</div></div>)}
              </div>
            )}
            <button className="btno" style={{ width: '100%', marginTop: 6 }} onClick={close} autoFocus>{cel.btn || 'Keep the momentum'}</button>
            {cel.undo && <button className="btn-link quiet" style={{ margin: '-6px 0 -12px' }} onClick={() => { cel.undo!.run(); setQueue((q) => q.slice(1)) }}>{cel.undo.label}</button>}
          </div>
        </div>
      )}
    </Ctx.Provider>
  )
}

export async function copyText(text: string) {
  try { await navigator.clipboard.writeText(text); return true } catch { return false }
}
