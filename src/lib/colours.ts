/** Colour pop: every active goal has its own colour. Light is for fills with ink text on top, deep for outlines and small marks. */
export type Colour = { light: string; deep: string }
export const PALETTE: Colour[] = [
  { light: '#94D0FF', deep: '#2E8FE0' }, // blue
  { light: '#FFA9C8', deep: '#E0508A' }, // pink
  { light: '#FFE14F', deep: '#EDBE00' }, // yellow
  { light: '#93E9BC', deep: '#1FA565' }, // mint
  { light: '#CFBBFF', deep: '#8462DD' }, // lilac
]
export const [BLUE, PINK, YELLOW, MINT, LILAC] = PALETTE
export const NONE: Colour = { light: '#E8E8ED', deep: '#5E5E6B' } // things that belong to no goal
export const CONFETTI = PALETTE.map((c) => c.light)

/** Each room has its own colour, by how long it runs. */
export const roomColour = (focus: number) => (focus <= 10 ? MINT : focus <= 25 ? PINK : focus <= 50 ? YELLOW : LILAC)

/** Gives goals their colours. One that has a colour keeps it; the others take the first that is free. */
export function assignColours(ids: string[], saved: Record<string, number>) {
  const out: Record<string, number> = {}, taken = new Set<number>()
  ids.forEach((id) => { const c = saved[id]; if (PALETTE[c] && !taken.has(c)) { out[id] = c; taken.add(c) } })
  ids.forEach((id, i) => {
    if (id in out) return
    const free = PALETTE.findIndex((_, c) => !taken.has(c)), c = free < 0 ? i % PALETTE.length : free
    out[id] = c; taken.add(c)
  })
  return out
}
