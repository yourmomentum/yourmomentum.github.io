/** A little ring of dots from something that was just ticked. */
export function burst(from: Element, colour: string) {
  const box = from.getBoundingClientRect()
  for (let i = 0; i < 10; i++) {
    const dot = document.createElement('i'), turn = (i * Math.PI) / 5
    dot.className = 'spark'
    dot.setAttribute('aria-hidden', 'true')
    dot.style.cssText = `left:${box.x + box.width / 2 - 4}px;top:${box.y + box.height / 2 - 4}px;background:${i % 3 ? colour : '#17171F'};--x:${Math.cos(turn) * 44}px;--y:${Math.sin(turn) * 44}px`
    document.body.append(dot)
    setTimeout(() => dot.remove(), 700)
  }
}
