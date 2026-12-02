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
      manifest: false, // Dynamic per-event manifests served at /api/events/:id/manifest.webmanifest
      workbox: {
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        // Precache ONLY the lightweight core app + Instant Camera shell (<450 KB instead of 5.3 MB!)
        // Heavy optional assets (face-api 1.3MB, heic2any 1.3MB, MP3 voiceovers, ML models, SEO/admin routes)
        // are cached on-demand via runtimeCaching below so first load & camera launch are instant!
        globPatterns: ['index.html', 'assets/index-*.{js,css}', 'icons/icon-*.png', 'icons/icon.svg'],
        globIgnores: ['**/face-api*', '**/heic2any*', 'audio/**', 'models/**'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: /^\/assets\/.+\.(?:js|css)$/,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'lazy-app-chunks',
              cacheableResponse: { statuses: [200] },
              expiration: { maxEntries: 40, maxAgeSeconds: 86400 * 30 }
            }
          },
          {
            urlPattern: /^\/audio\/.+\.mp3$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'voice-guides-mp3',
              cacheableResponse: { statuses: [200] },
              expiration: { maxEntries: 20, maxAgeSeconds: 86400 * 30 }
            }
          },
          {
            urlPattern: /^\/models\/.+/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'ar-lens-models',
              cacheableResponse: { statuses: [200] },
              expiration: { maxEntries: 10, maxAgeSeconds: 86400 * 30 }
            }
          },
          {
            urlPattern: /^\/api\/tts/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'voice-guides',
              cacheableResponse: { statuses: [200] },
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
