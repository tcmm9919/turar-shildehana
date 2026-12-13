import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { resolve } from 'node:path'

export default defineConfig({
  // GitHub Pages живёт в подпапке, Cloudflare (turar.tima.works) — в корне: SITE_BASE=/ npm run build:cf
  base: process.env.SITE_BASE ?? '/turar-shildehana/',
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': resolve(__dirname, 'src') } },
})
