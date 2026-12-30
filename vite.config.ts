import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { version } from './package.json'

// 1.0.4 is shown as 1.0.0004. Raise it with every release: npm version patch --no-git-tag-version
const shown = version.replace(/\d+$/, n => n.padStart(4, '0'))

// Relative base: the build runs from any host or sub-folder (Vercel, Netlify, GitHub Pages, a USB stick).
export default defineConfig({
  base: './',
  define: { __VERSION__: JSON.stringify(shown) },
  plugins: [react()],
  build: { chunkSizeWarningLimit: 1600 },
})
