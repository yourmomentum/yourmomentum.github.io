import { serverNow } from './rounds'

/* Soft chimes for a round: start, halfway and end. They're made in the browser, so there are no files to load.
   Browsers slow a hidden tab's timers right down, so each chime is booked ahead on the audio clock, which keeps going. */
export type Chime = 'start' | 'half' | 'end'
export type Cue = { at: number; chime: Chime } // at: server time

type Note = [hz: number, after: number, secs: number, loud: number]
const NOTES: Record<Chime, Note[]> = {
  start: [[523.25, 0, 1.1, .8], [783.99, .2, 1.6, .9]], // two notes up: off we go
  half: [[659.25, 0, 1.8, .55]], // one quiet bell, easy to work through
  end: [[783.99, 0, 1.2, .8], [659.25, .25, 1.3, .8], [523.25, .5, 2.6, .95]], // three notes home
}

export function ring(ctx: BaseAudioContext, out: AudioNode, chime: Chime, at: number) {
  return NOTES[chime].flatMap(([hz, after, secs, loud]) => [[1, 1], [2, .22], [3, .07]].map(([harmonic, share]) => {
    const osc = ctx.createOscillator(), gain = ctx.createGain(), t = at + after
    osc.frequency.value = hz * harmonic
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(loud * share * .32, t + .012)
    gain.gain.exponentialRampToValueAtTime(.0001, t + secs / harmonic ** .5)
    osc.connect(gain).connect(out)
    osc.start(t); osc.stop(t + secs + .05)
    return osc
  }))
}

const KEY = 'ym.sound'
let on = localStorage.getItem(KEY) !== 'off'
let ctx: AudioContext | null = null
let volume: GainNode | null = null
let cues: Cue[] = []
let booked: { chimes: { at: number; oscs: OscillatorNode[] }[]; zero: number } | null = null // zero: the server time of the audio clock's 0

function audio() {
  if (!ctx && 'AudioContext' in window) {
    ctx = new AudioContext()
    volume = ctx.createGain(); volume.gain.value = on ? 1 : 0; volume.connect(ctx.destination)
    ctx.onstatechange = book
  }
  return ctx
}
const zeroNow = () => serverNow() - ctx!.currentTime * 1000

// A chime that's already ringing is left to finish.
function unbook() { const now = serverNow(); booked?.chimes.forEach((c) => { if (c.at > now) c.oscs.forEach((o) => o.stop()) }); booked = null }
function book() {
  unbook()
  if (!ctx || ctx.state !== 'running') return
  const zero = zeroNow(), now = serverNow()
  booked = { zero, chimes: cues.filter((c) => c.at > now).map((c) => ({ at: c.at, oscs: ring(ctx!, volume!, c.chime, (c.at - zero) / 1000) })) }
}

/** Browsers only allow sound after a tap or key press, so call this straight from one. */
export function unlockSound() { const c = audio(); if (c && c.state !== 'running') c.resume().catch(() => {}) }

/** Replaces whatever was booked. Cues already past are skipped. */
export function planCues(next: Cue[]) {
  if (JSON.stringify(next) === JSON.stringify(cues)) return
  cues = next
  if (ctx && cues.length) unlockSound()
  book()
  // Nothing left to play, so let the phone's audio rest once the last chime has faded.
  if (!cues.length) setTimeout(() => { if (!cues.length) ctx?.suspend().catch(() => {}) }, 5000)
}

export async function playNow(chime: Chime) {
  const c = audio()
  if (!c) return
  // Without a tap first (after a reload, say) this would wait for one and then ring late, so let it go.
  if (c.state !== 'running') await Promise.race([c.resume(), new Promise((r) => setTimeout(r, 300))]).catch(() => {})
  if (c.state === 'running') ring(c, volume!, chime, c.currentTime + .02)
}

export const soundOn = () => on
export function setSound(next: boolean) {
  on = next; localStorage.setItem(KEY, on ? 'on' : 'off')
  if (volume) volume.gain.value = on ? 1 : 0
  if (on) playNow('half')
}

// The audio clock stops while a laptop sleeps. If it has drifted, book the rest again at the right times.
setInterval(() => { if (booked && ctx?.state === 'running' && Math.abs(zeroNow() - booked.zero) > 400) book() }, 5000)
// After a reload, the first tap anywhere brings the sound back.
const wake = () => { if (cues.length && ctx?.state !== 'running') unlockSound() }
window.addEventListener('pointerdown', wake); window.addEventListener('keydown', wake)
