export const pad = (n: number) => String(n).padStart(2, '0')
export const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const today = () => ymd(new Date())
export const parseYmd = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d) }
export const addDays = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x }
export const startOfWeek = (d = new Date()) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); const dow = (x.getDay() + 6) % 7; return addDays(x, -dow) } // Monday
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
export const MON3 = MONTHS.map((m) => m.slice(0, 3))
export const DOW3 = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
export const weekOfMonth = (d = new Date()) => Math.ceil(d.getDate() / 7)
export const fmtTime = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`
export function fmtWhen(iso: string) {
  const d = new Date(iso), now = new Date()
  const t = ymd(d) === ymd(now) ? 'Today' : ymd(d) === ymd(addDays(now, 1)) ? 'Tomorrow' : ymd(d) === ymd(addDays(now, -1)) ? 'Yesterday' : `${DOW3[d.getDay()]} ${d.getDate()} ${MON3[d.getMonth()]}`
  return `${t} · ${fmtTime(d)}`
}
export function greetingWord() { const h = new Date().getHours(); return h < 12 ? 'Morning' : h < 18 ? 'Afternoon' : 'Evening' }
/** How long something took, in the largest unit that still says something: "5 days", "6 weeks", "10 months". */
export function took(from: Date, to: Date) {
  const months = (to.getFullYear() - from.getFullYear()) * 12 + to.getMonth() - from.getMonth() - (to.getDate() < from.getDate() ? 1 : 0)
  if (months >= 2) return `${months} months`
  const days = Math.max(1, Math.round((to.getTime() - from.getTime()) / 864e5))
  return days >= 14 ? `${Math.floor(days / 7)} weeks` : `${days} day${days === 1 ? '' : 's'}`
}
