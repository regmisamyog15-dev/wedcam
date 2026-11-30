# Architectural & Technical Decisions (`docs/DECISIONS.md`)

## 1. Dependency Justification
Every dependency in `package.json` is strictly required to satisfy the near-zero-cost Cloudflare Pages + R2 + D1 constraints while keeping Worker CPU time < 10 ms:
- **`react`, `react-dom`, `react-router-dom`**: Core SPA UI and client-side routing across `/e/:eventId`, `/e/:eventId/camera`, `/e/:eventId/gallery`, `/e/:eventId/owner`, `/admin`, and `/debug/capabilities`.
- **`zod`**: Strict runtime schema validation on every Cloudflare Pages Function API endpoint.
- **`idb`**: Tiny (~1.2 KB) Promise wrapper for IndexedDB to store the persistent offline photo queue, face embeddings cache, and Family & Friends profiles when OPFS is unavailable.
- **`fflate`**: High-speed streaming ZIP creation in the owner's browser so the Cloudflare Worker never buffers or zips files (staying well within the 10 ms CPU limit).
- **`heic2any`**: Browser-side HEIC-to-JPEG conversion fallback when a guest selects native `.heic` photos via "Add from Photos" on browsers that don't natively decode HEIC in `<canvas>`.
- **`qrcode`**: Client-side SVG/Canvas QR code rendering for the owner dashboard and printable A4 table cards.
- **`@vladmandic/face-api`**: Browser-side face detection + 128-d face identity embedding extraction running inside a low-priority Web Worker (MIT License — commercial-friendly).
- **`lucide-react`**: Tree-shakable minimal SVG icons matching Apple's clean system aesthetic.
- **`vite-plugin-pwa`**: Workbox service worker generation for offline app-shell precaching so the camera launches with zero internet connectivity.

## 2. Design System Color Choice
- **Accent Color**: Warm Rose Gold (`#C97A63`, hover `#B56650`).
- **Justification**: Warm Rose Gold feels celebratory and resonates with Nepali wedding aesthetics (marigold, sindoor, warm gold) while remaining calm against neutral ivory (`#FAF9F6`) and dark obsidian (`#0A0A0A`) surfaces so guest photographs remain the visual hero.

## 3. Platform Limits Attacked & Workarounds
1. **iOS Standalone PWA Storage Isolation**:
   - *Problem*: iOS Safari does not share `localStorage` or `IndexedDB` with the Home Screen WebClip launched from `Add to Home Screen`.
   - *Solution*: When the guest enters their name on the install page before tapping Share → Add to Home Screen, we mint a signed guest session token containing `{ eventId, exp, name, sid }` and dynamically rewrite the `<link rel="manifest">` URL to `/api/events/{eventId}/manifest.webmanifest?it={signedToken}`. The dynamic manifest embeds `?it={signedToken}` into `start_url` (`/e/{eventId}/camera?it=...`). When the installed Home Screen app launches, it reads `it`, restores the guest's name and session into standalone storage, and immediately strips `it` from the URL bar with `history.replaceState`. If iOS cached the manifest prior to name entry, the camera screen gracefully falls back to a one-field bottom-sheet name prompt on first launch.
2. **No Background Sync on iOS**:
   - *Solution*: Request Screen Wake Lock (`navigator.wakeLock.request('screen')`) while the camera or upload queue is active, resume automatically on `online`, `visibilitychange`, and app launch, and show a friendly "Keep this screen open while uploading" pill whenever pending uploads > 0.
3. **Cloudflare Free Plan 10 ms CPU Limit**:
   - *Solution*: Zero image decoding, resizing, or ZIP creation on the server. The browser generates the 2000px Tier-1 JPEG, 400px thumbnail, Laplacian blur variance score, and int8 face embeddings inside Web Workers. The server only verifies magic bytes (first 12 bytes), checks HMAC tokens, writes metadata to D1, and streams the raw request body directly into `env.BUCKET.put()`.
