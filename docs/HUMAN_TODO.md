# Human TODO & Pre-Flight Checklist (`docs/HUMAN_TODO.md`)

> [!WARNING]
> **Cost & Billing Guardrail**: No paid APIs or external servers are used. Deploying to Cloudflare Pages, D1, and R2 stays within Cloudflare's Free Tier for typical wedding volumes, **except** that Cloudflare requires a credit card on file to activate R2, and HD original uploads (15–25 GB per large wedding) may exceed the 10 GB/month free R2 storage tier by ~$0.15–$0.25/month.

## Remaining Real-World & Physical Checks for You
1. **Real Low-End Android + iPhone Device Tests**:
   - Open `/debug/capabilities` on your target Android phones and iPhones over HTTPS to inspect actual `ImageCapture`, `OPFS`, `WakeLock`, and `getUserMedia` max resolution support.
   - Verify the iOS `Share → Add to Home Screen` flow and confirm whether iOS Safari fetches the updated manifest with `?it=` token before creating the WebClip.
2. **Real Weak-Wi-Fi Wedding Hall Test**:
   - Walk through a banquet hall with spotty Wi-Fi + cellular handoff while taking 30+ rapid photos and verify background/foreground queue drain.
3. **Real Family Photos for Face Matching**:
   - Drop real wedding/family photos into `tests/private/` (gitignored, never uploaded) and run the local accuracy benchmark to validate recall across lighting, sunglasses, and traditional bridal attire.
4. **Real Cloudflare Deploy & R2 Card Setup**:
   - Run `npx wrangler login` and ensure R2 is enabled on your Cloudflare account.
   - Create production D1 (`npx wrangler d1 create wedding-camera-db`) and R2 (`npx wrangler r2 bucket create wedding-camera-r2`), apply migrations (`npx wrangler d1 migrations apply wedding-camera-db --remote`), and set production secrets (`npx wrangler pages secret put ADMIN_KEY`, `npx wrangler pages secret put APP_SECRET`).
   - For local physical phone testing over HTTPS, run:
     ```bash
     npm run dev:full
     cloudflared tunnel --url http://localhost:8788
     ```
5. **Real Wedding Dry Run**:
   - Print the A4 QR cards from the Owner Dashboard and run a 10-person rehearsal dinner test before the wedding day.
6. **Nepal Biometric-Privacy / Legal Check**:
   - Review the bilingual (English + Nepali) Face Search consent notice and 30-day automatic deletion policy against Nepal's Individual Privacy Act, 2075 (2018).
7. **Payment Collection**:
   - Collect event payment (eSewa / Khalti / bank transfer) before toggling `payment_confirmed = true` in the `/admin` dashboard.
