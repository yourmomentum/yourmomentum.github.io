import { useEffect, useRef, type ReactNode } from 'react'
import { useBackdrop } from '../lib/backdrop'

/** A pop-up with a close button: centred on the web, a sheet from the bottom on a phone.
 *  onOutside replaces closing on Escape or a press outside, for forms that hold unsaved typing. */
export default function Modal({ label, head, onClose, onOutside = onClose, children }: { label: string; head: ReactNode; onClose: () => void; onOutside?: () => void; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null)
  const close = useRef(onOutside)
  useEffect(() => { close.current = onOutside })
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    box.current?.focus()
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close.current() }
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('keydown', onKey); before?.focus() }
  }, [])
  const backdrop = useBackdrop(onOutside)
  return (
    <div className="overlay sheet" {...backdrop}>
      <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={label} className="card modal" style={{ gap: 14, outline: 'none' }}>
        <div className="row between" style={{ alignItems: 'flex-start' }}>
          <div style={{ minWidth: 0 }}>{head}</div>
          <button className="close-btn" onClick={onClose} aria-label="Close"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
        </div>
        {children}
      </div>
    </div>
  )
}
