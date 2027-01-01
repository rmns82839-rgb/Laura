import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['apple-touch-icon.png'],
      workbox: {
        // el lector de partituras pesa mucho: se baja la primera vez que se usa y queda guardado
        globIgnores: ['vendor/**'],
        navigateFallbackDenylist: [/^\/api\//],
        maximumFileSizeToCacheInBytes: 3000000,
        runtimeCaching: [{ urlPattern: /\/vendor\//, handler: 'CacheFirst', options: { cacheName: 'lector' } }],
      },
      manifest: {
        name: 'Laura',
        short_name: 'Laura',
        description: 'Notas, afinación y escalas de piano',
        lang: 'es',
        start_url: '/',
        display: 'standalone',
        background_color: '#f6f4ef',
        theme_color: '#4b3fc4',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
})
