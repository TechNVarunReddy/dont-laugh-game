import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { readFileSync } from 'node:fs'

const mpVersion = JSON.parse(
  readFileSync(new URL('./node_modules/@mediapipe/tasks-vision/package.json', import.meta.url), 'utf8'),
).version as string

// https://vite.dev/config/
export default defineConfig({
  // GitHub Pages serves the site from /<repo>/; locally it's /
  base: process.env.BASE_PATH ?? '/',
  plugins: [react(), tailwindcss()],
  define: {
    __MP_VERSION__: JSON.stringify(mpVersion),
  },
})
