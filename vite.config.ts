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
        // Precache ONLY the lightweight core Guest PWA shell: Entry + Instant Camera + Album (<820 KB total!)
        // Heavy optional assets (face-api 1.3MB, heic2any 1.3MB, MP3 voiceovers, ML models, SEO/admin routes)
        // are excluded from precache and cached on-demand via runtimeCaching below!
        globPatterns: ['index.html', 'assets/*.{js,css}', 'icons/icon-*.png', 'icons/icon.svg'],
        globIgnores: [
          '**/face-api*',
          '**/heic2any*',
          '**/AdminPage*',
          '**/OwnerDashboardPage*',
          '**/WhyWedCamPage*',
          '**/seoThumbnails*',
          '**/PartyPalacePage*',
          '**/DistrictVenuePage*',
          '**/PhotographersPage*',
          '**/AskAiPage*',
          '**/ThumbnailStudioCard*',
          '**/DebugCapabilitiesPage*',
          '**/LiveProjectorPage*',
          'audio/**',
          'models/**'
        ],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        runtimeCaching: [
          {
            // Match full same-origin URLs (Workbox RegExpRoute matches against url.href, NOT url.pathname!)
            urlPattern: ({ sameOrigin, url }) => sameOrigin && /^\/assets\/.+\.(?:js|css)$/.test(url.pathname),
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'lazy-app-chunks',
              cacheableResponse: { statuses: [200] },
              expiration: { maxEntries: 50, maxAgeSeconds: 86400 * 30 }
            }
          },
          {
            urlPattern: ({ sameOrigin, url }) => sameOrigin && /^\/audio\/.+\.mp3$/.test(url.pathname),
            handler: 'CacheFirst',
            options: {
              cacheName: 'voice-guides-mp3',
              cacheableResponse: { statuses: [200] },
              expiration: { maxEntries: 20, maxAgeSeconds: 86400 * 30 }
            }
          },
          {
            urlPattern: ({ sameOrigin, url }) => sameOrigin && url.pathname.startsWith('/models/'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'ar-lens-models',
              cacheableResponse: { statuses: [200] },
              expiration: { maxEntries: 15, maxAgeSeconds: 86400 * 30 }
            }
          },
          {
            urlPattern: ({ sameOrigin, url }) => sameOrigin && url.pathname.startsWith('/api/tts'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'voice-guides',
              cacheableResponse: { statuses: [200] },
              expiration: { maxEntries: 6, maxAgeSeconds: 86400 * 30 }
            }
          },
          {
            urlPattern: ({ sameOrigin, url }) =>
              sameOrigin && /^\/api\/events\/[^/]+\/manifest\.webmanifest$/.test(url.pathname),
            handler: 'NetworkFirst',
            options: {
              cacheName: 'event-manifests',
              networkTimeoutSeconds: 3,
              cacheableResponse: { statuses: [200] },
              expiration: { maxEntries: 10, maxAgeSeconds: 86400 * 30 }
            }
          },
          {
            urlPattern: ({ sameOrigin, url }) =>
              sameOrigin && /^\/api\/events\/[^/]+(?:\/photos)?$/.test(url.pathname),
            handler: 'NetworkFirst',
            options: {
              cacheName: 'event-api-data',
              networkTimeoutSeconds: 3,
              cacheableResponse: { statuses: [200] },
              expiration: { maxEntries: 30, maxAgeSeconds: 86400 * 14 }
            }
          },
          {
            urlPattern: ({ sameOrigin, url }) => sameOrigin && /^\/api\/photos\/[^/]+\/file$/.test(url.pathname),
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
