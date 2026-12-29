import '@fontsource/grenze-gotisch/latin-600.css'
import '@fontsource/alegreya-sans/latin-400.css'
import '@fontsource/alegreya-sans/latin-500.css'
import '@fontsource/alegreya-sans/latin-700.css'
import '@fontsource/alegreya-sans/latin-800.css'
import '@fontsource/alegreya/latin-400.css'
import './styles.css'
import { createRoot } from 'react-dom/client'
import { App } from './App'

// Ask the browser not to clear the save when it runs short of space.
navigator.storage?.persist?.().catch(() => {})
// Works offline once visited. Skipped inside frames, where a worker is not allowed.
if (import.meta.env.PROD && 'serviceWorker' in navigator && window.top === window) navigator.serviceWorker.register('./sw.js').catch(() => {})

// 3D signs draw text to canvas, so their fonts must be ready first.
const fonts = ['600 40px "Grenze Gotisch"', '700 40px "Alegreya Sans"'].map(f => document.fonts.load(f))
Promise.race([Promise.all(fonts), new Promise(r => setTimeout(r, 2500))]).catch(() => null).then(() =>
  createRoot(document.getElementById('root')!).render(<App />))
