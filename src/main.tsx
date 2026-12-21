import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'

// GitHub Pages SPA fallback: 404.html stores the requested path, we restore it here.
const redirect = sessionStorage.getItem('ym.redirect')
if (redirect) { sessionStorage.removeItem('ym.redirect'); history.replaceState(null, '', redirect) }

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {}))
}
