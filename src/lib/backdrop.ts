import { useRef, type MouseEvent, type PointerEvent } from 'react'

/** Props for the dimmed area behind a form. Only a press that both starts and ends there counts as clicking outside,
 *  so dragging to select text in a field and letting go past the edge doesn't close the form. */
export function useBackdrop(onOutside: () => void) {
  const pressed = useRef(false)
  return {
    onPointerDown: (e: PointerEvent) => { pressed.current = e.target === e.currentTarget },
    onClick: (e: MouseEvent) => { if (pressed.current && e.target === e.currentTarget) onOutside(); pressed.current = false },
  }
}
