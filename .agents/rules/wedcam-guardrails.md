---
trigger: always_on
description: WedCam business confidentiality, auth parity, and elder-friendly UX guardrails
---

# WedCam Project Guardrails

## 1. Business & Infrastructure Confidentiality
- Never mention Cloudflare, Workers, Pages, D1, R2, OPFS, IndexedDB, free tier, zero-cost, cost-free, or `$0` in any user-facing UI, copy, FAQ, error message, or audio voiceover.
- Present storage and sync in customer-facing language (e.g., "Private Encrypted Cloud Vault", "Offline Secure Photo Vault").
- Keep the public navbar focused on brand conversion (`Why WedCam`, `Ask AI`, WhatsApp `9768530353`, Language Toggle). Keep `Admin` links discreetly in the footer only.

## 2. Photo Access & Display Data Integrity
- Keep guest ownership checks identical across `GET /api/events/:id/photos`, `DELETE /api/events/:id/photos`, and `GET /api/photos/:photoId/file` (always matching both `session_id` and `guest_name`).
- Always construct guest image URLs with `buildPhotoFileUrl()` so `guest_name` and tokens are passed consistently, and keep `cacheableResponse: { statuses: [200] }` on image service-worker caching.
- Never HTML-entity-escape display names (such as `&` -> `&amp;`) when storing JSON/D1 strings rendered by React; strip `<`/`>` characters instead.

## 3. Social Interactions, Inclusive Copy & PWA Reliability
- Likes/hearts must use toggle semantics (`delta: 1 | -1`, clamped at `>= 0` in SQL, persisted in `likesStore`) — never allow repeated taps or double-taps from the same guest to increment endlessly.
- Keep all UI, FAQ, SEO, and voiceover copy warm and inclusive for every guest and generation — never stereotype or single out "aunties" or "uncles".
- Use sharp human-readable event slug URLs (`/w/:slug/...`) and `/couple` for the Couple Wedding Studio while preserving backwards compatibility for legacy `/e/:id/...` links.
- Keep `skipWaiting: true`, `clientsClaim: true`, and `cleanupOutdatedCaches: true` in `VitePWA.workbox`, and ALWAYS guard `controllerchange` reloads in `src/main.tsx` with `const hadController = Boolean(navigator.serviceWorker.controller)` so initial visits never reload mid-form.
- Keep camera filter options curated and swipeable (`Normal`, `Vintage` with live quartz date+time stamp, `Dog`, `Vivid`, `B&W`), keeping shutter tap-to-thumbnail latency under 150ms.
- For UI changes, verify both mobile (`390x844`) and desktop (`1280x800`) screenshots visually in addition to Playwright E2E tests.
