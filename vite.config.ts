import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      manifest: false, // We serve dynamic per-event manifests at /api/events/:id/manifest.webmanifest
      workbox: {
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2,bin,json,mp3}'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//],
        maximumFileSizeToCacheInBytes: 10 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: /^\/api\/tts/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'voice-guides',
              expiration: { maxEntries: 6, maxAgeSeconds: 86400 * 30 }
            }
          },
          {
            urlPattern: /^\/api\/events\/[^/]+\/manifest\.webmanifest/,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'event-manifests',
              expiration: { maxEntries: 10, maxAgeSeconds: 86400 * 30 }
            }
          },
          {
            urlPattern: /^\/api\/photos\/[^/]+\/file/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'event-photos',
              cacheableResponse: { statuses: [200] },
              expiration: { maxEntries: 500, maxAgeSeconds: 86400 * 30 }
            }
          }
        ]
      }
    })
  ],
  server: {
    port: 5173
  }
});
