type P = { size?: number }
const s = (size = 20) => ({ width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2.2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true })
const filled = (size: number, fill: string, stroke: string) => ({ ...s(size), fill, stroke, strokeWidth: 1.8 })
export const Flame = ({ size = 16 }: P) => <svg {...filled(size, '#FF6FA5', '#E0508A')}><path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-3-1-6 1-9z" /></svg>
export const Bolt = ({ size = 16 }: P) => <svg {...filled(size, '#FFE14F', '#17171F')}><path d="M13 2L5 14h6l-1 8 8-12h-6z" /></svg>
export const Heart = ({ size = 16, fill = 'none', stroke = '#17171F' }: P & { fill?: string; stroke?: string }) => <svg {...filled(size, fill, stroke)}><path d="M12 20s-7.500-4.600-7.500-10A4.200 4.200 0 0 1 12 7.500 4.200 4.200 0 0 1 19.500 10c0 5.400-7.500 10-7.500 10z" /></svg>
export const Medal = ({ size = 16 }: P) => <svg {...s(size)}><circle cx="12" cy="15" r="6" /><path d="M8 3l4 6 4-6" /></svg>
export const Check = ({ size = 14, color = 'currentColor' }: P & { color?: string }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg>
export const Target = ({ size }: P) => <svg {...s(size)}><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="4" /></svg>
export const Home = ({ size }: P) => <svg {...s(size)}><path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /></svg>
export const Users = ({ size }: P) => <svg {...s(size)}><circle cx="9" cy="8.5" r="3.500" /><path d="M2.500 20a6.500 6.500 0 0 1 13 0M16 5.500a3.500 3.500 0 0 1 0 6.500M18 14.500a6.500 6.500 0 0 1 3.500 5.500" /></svg>
export const Chart = ({ size }: P) => <svg {...s(size)}><path d="M5 20v-7M12 20V5M19 20v-10" /></svg>
export const Trash = ({ size = 18 }: P) => <svg {...s(size)}><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /></svg>
export const Link = ({ size = 17 }: P) => <svg {...s(size)}><path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1" /><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1" /></svg>
export const Calendar = ({ size = 17 }: P) => <svg {...s(size)}><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4" /></svg>
export const Speaker = ({ size = 17, on = true }: P & { on?: boolean }) => <svg {...s(size)}><path d="M4 9.500v5h3.500L12 19V5L7.500 9.500z" />{on ? <path d="M16 9a4 4 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11" /> : <path d="M16 9.500l5 5M21 9.500l-5 5" />}</svg>
export const Chevron = ({ size = 18 }: P) => <svg {...s(size)} style={{ flex: 'none' }}><path d="M9 5l7 7-7 7" /></svg>
export const FlagIcon = ({ size = 16 }: P) => <svg {...s(size)}><path d="M6 21V4M6 4h11l-2.500 4L17 12H6" /></svg>
export const More = ({ size = 18 }: P) => <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="4" cy="12" r="2.5" /><circle cx="12" cy="12" r="2.5" /><circle cx="20" cy="12" r="2.5" /></svg>
/** The medal for a finished goal. */
export const GoalMedal = ({ size = 24 }: P) => <svg width={size} height={Math.round(size * 1.1)} viewBox="0 0 128 140" aria-hidden="true" style={{ flex: 'none' }}><path d="M40 70 28 132l36-18 36 18-12-62z" fill="#FF6FA5" /><circle cx="64" cy="58" r="52" fill="#FFFFFF" /><circle cx="64" cy="58" r="47" fill="#FFE14F" /><path d="M44 59l14 14 27-29" fill="none" stroke="#17171F" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" /></svg>
