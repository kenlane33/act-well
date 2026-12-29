import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Relative base: the build runs from any host or sub-folder (Vercel, Netlify, GitHub Pages, a USB stick).
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { chunkSizeWarningLimit: 1600 },
})
