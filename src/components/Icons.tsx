type P = { size?: number }
const s = (size = 20) => ({ width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2.2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true })
export const Flame = ({ size = 15 }: P) => <svg width={size} height={size} viewBox="0 0 24 24" fill="#E2621F" aria-hidden="true"><path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-3-1-6 1-9z" /></svg>
export const Medal = ({ size = 15 }: P) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#D9A21B" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="15" r="6" /><path d="M8 3l4 6 4-6" /></svg>
export const Check = ({ size = 14, color = '#FFFFFF' }: P & { color?: string }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg>
export const Target = ({ size }: P) => <svg {...s(size)}><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1" /></svg>
export const Home = ({ size }: P) => <svg {...s(size)}><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /></svg>
export const Users = ({ size }: P) => <svg {...s(size)}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.8-3.5 3.4-5 6.5-5s5.7 1.5 6.5 5" /><circle cx="17" cy="9" r="2.5" /><path d="M17 14.5c2.3.2 3.9 1.6 4.5 4.5" /></svg>
export const Chart = ({ size }: P) => <svg {...s(size)}><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></svg>
export const Trash = ({ size = 18 }: P) => <svg {...s(size)}><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>
export const Plus = ({ size = 18 }: P) => <svg {...s(size)}><path d="M12 5v14M5 12h14" /></svg>
export const Link = ({ size = 16 }: P) => <svg {...s(size)}><path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1" /><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1" /></svg>
export const Calendar = ({ size = 16 }: P) => <svg {...s(size)}><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4" /></svg>
export const Speaker = ({ size = 16, on = true }: P & { on?: boolean }) => <svg {...s(size)}><path d="M4 9.5v5h3.5L12 19V5L7.5 9.500z" />{on ? <path d="M16 9a4 4 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11" /> : <path d="M16 9.500l5 5M21 9.500l-5 5" />}</svg>
export const Chevron = ({ size = 18 }: P) => <svg {...s(size)} style={{ flex: 'none', color: '#75675B' }}><path d="M9 5l7 7-7 7" /></svg>
export const GoalMedal = ({ size = 24 }: P) => <svg width={size} height={Math.round(size * 1.1)} viewBox="0 0 128 140" aria-hidden="true" style={{ flex: 'none' }}><path d="M40 70 28 132l36-18 36 18-12-62z" fill="#C24E18" /><circle cx="64" cy="58" r="52" fill="#FFFFFF" /><circle cx="64" cy="58" r="46" fill="#F2AE1C" /><circle cx="64" cy="58" r="37" fill="none" stroke="#FFF0C9" strokeWidth="3" strokeDasharray="4 5" /><path d="M44 59l14 14 27-29" fill="none" stroke="#FFFFFF" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" /></svg>
