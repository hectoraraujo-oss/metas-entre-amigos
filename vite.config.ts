import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// En GitHub Pages la app vive en /nombre-del-repo/. Se cambia con BASE.
export default defineConfig({
  base: process.env.BASE ?? '/',
  build: { target: ['safari16', 'chrome107'] },
  optimizeDeps: { exclude: ['@electric-sql/pglite'] },
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['apple-touch-icon.png', 'favicon.svg'],
      manifest: {
        name: 'Metas entre amigos', short_name: 'Metas', description: 'Pon tu meta, sube tu foto y no dejes caer la racha.', lang: 'es-MX',
        display: 'standalone', orientation: 'portrait', background_color: '#17171a', theme_color: '#17171a',
        icons: [
          { src: 'icono-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icono-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icono-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      // El modo demo trae una base de datos completa; no se guarda en el celular de nadie.
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,woff2}'], globIgnores: ['**/demo-*', '**/pglite*', '**/initdb*'] },
    }),
  ],
})
