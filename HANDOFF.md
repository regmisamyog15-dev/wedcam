# GuestCam Nepal (formerly WedCam) — Session & Project Handoff Document

> Updated on `2026-12-07` so you can resume seamlessly in a brand-new chat with zero lost context.

---

### 1. Executive Summary & Project Goal
- **Project:** **GuestCam Nepal** (rebranded from **WedCam**) — a private, no-app, no-login QR event camera, offline-first PWA, and live shared photo/video album for weddings, birthdays, parties, and celebrations in Nepal (with plans to expand internationally after hitting NPR 60k profit).
- **Two-Product Setup:**
  1. **Public Client Marketing & Demo Site (`https://guestcam.pages.dev`)**: Served from `client-site/public/` (static HTML/CSS/JS, zero Workers/backend). Features Kululu-inspired Montserrat typography, custom Google Flow photography/video, bilingual English + Nepali (`EN` / `नेपाली`) toggle, Nepal NPR pricing (**NPR 2,499** Single Event with 7-day album + 1-click ZIP, **NPR 4,999** Wedding Pair Pack with lifelong 10 GB private cloud + 3rd Couple Private Vault Album), tightened `390×844` mobile layout, and a local-only `/demo` camera.
  2. **Working Couple/Event App (`https://mycam-f3e.pages.dev`, cloneable template in `wedcam-original`)**: Full interactive React PWA + Cloudflare Pages Functions + Cloudflare D1 (`wedding-camera-db`) with live guest camera (`/camera`), **60-second HD in-browser video recording**, **original-quality photo passthrough (`<=11.5 MB`)**, 4-strip photo booth, free filters (`Flash Drag ⚡`, `Vintage`, `Vivid`, `B&W`, `Dog AR`), bright Kululu `/photos` album hub, **Couple-Only Private Vault Album** (3rd hidden owner-only album), `/couple` Apple-style Couple Studio, **ElevenLabs `Eleven v3` native Nepali & English neural voice tutorials**, and `/live` projector wall.
- **High-Level Status Right Now:**
  - **All major app & marketing website code changes are verified, committed, and pushed** to `origin/main` in both `wedding-camera` (`d1d6811`) and `wedcam-original` (`d22a3e4`), and live on `https://guestcam.pages.dev` and `https://mycam-f3e.pages.dev`.
  - **Global `awesome-design-md` skill is installed** at `/Users/regmi/.gemini/config/skills/awesome-design-md/` (134 brand `DESIGN.md` systems from `VoltAgent/awesome-design-md`) and ready in any new chat for UI/website redesigns.
  - **Social & Marketing Hub (Metricool) is live** across **Instagram (`@guestcam_nepal`)**, **TikTok (`@guestcam_nepal`)**, and **Facebook (`GuestCam Nepal`)**:
    - Video #1 (`guestcam-viral-hook-60s.mp4`) is live across all 3 platforms.
    - Video #2 (`GuestCam Ad 1 — Where Are My Wedding Photos (50s).mp4`, 30 MB) was uploaded to Metricool (`post ID 457936513`, `Dec 7 · 9:16 PM`) and submitted via **Publish now** (`Publishing` across all 3 channels).
    - Remotion 9:16 Nepali Explainer (`GuestCam-Nepali-Explainer-9x16.mp4`, 11 MB) is rendered and ready in `~/Downloads`.

---

### 2. Complete Work Log (Verified & Pushed Through `2026-12-07`)

#### A. Codebase & Live App Upgrades
1. **Kululu Album Hub, Owner Tags, Video Upload & E2E Fixes (`wedding-camera` `9566818`, `wedcam-original` `e1199c3`):**
   - Bright white `/photos` Album Hub with 2 big album boxes (`Full Album` + `Untitled`), max-3 owner tags, Wedding (`Blessings`) vs Party (`Messages`) switcher, HTTP `Range` `206` video playback, Montserrat typography, `overflow-x: clip` mobile fix.
   - Fixed `p10`, `p14`, and `p16` Playwright E2E specs (10/10 Playwright E2E tests, 25/25 unit tests, `typecheck`, `lint`, `build` passed).
2. **Live 60-Second HD In-Browser Video Recording (`wedding-camera` `8b223cc`, `wedcam-original` `db8025e`):**
   - Created `src/lib/videoRecorder.ts` + `tests/unit/videoRecorder.test.ts`; integrated `PHOTO | VIDEO | 4-STRIP` switcher, live red `● REC 0:00 / 1:00` pill, animated 60s SVG progress ring, native `<input capture={facingMode}>` fallback, and `Phase 16b` Playwright test.
3. **Original-Quality Photo & Video Pipeline Overhaul (`wedding-camera` `a4c7cba`, `wedcam-original` `b31dc32`):**
   - `src/lib/imageProcessor.ts`: untouched original passthrough for `JPEG`/`PNG`/`WebP` up to `11.5 MB`; single-pass HEIC/HEIF conversion at `0.95`; 720px video poster extraction.
   - `src/lib/cameraPrewarm.ts` & `src/lib/cameraCapture.ts`: 4K `3840×2160` (`ideal`) @ `30fps`, hardware `ImageCapture.takePhoto()` when supported, `maxEdge = 4096`, single-pass JPEG `0.95`, skip duplicate `orig_` blob for videos.
   - `src/lib/photoBooth.ts`: `frameW = 1080`, JPEG `0.95`.
   - `src/lib/videoRecorder.ts`: H.264 High Profile L4.0 (`avc1.640028`) priority, `5.5 Mbps` @ 1080p, `192 kbps` stereo audio with VoIP DSP disabled (`echoCancellation: false, noiseSuppression: false, autoGainControl: false`), `44 MB` live cap.
   - `functions/api/events/[id]/upload.ts` & `src/pages/InstantCameraPage.tsx`: raised `MAX_VIDEO_BYTES` to `45 MB`.
   - `src/components/GuestPhotoGrid.tsx`: `#t=0.001` frame-1 preview hint; `src/lib/uploadEngine.ts`: `inferVideoMimeType(blob)` fallback for `.mov`.
   - Updated Tier 1 (`Single Event — NPR 2,499`) copy in `client-site/public/index.html` & `app.js` (EN + NE) to **7-day online album + 1-click ZIP download**.
   - Verified 28/28 unit tests, `typecheck`, `lint`, `build`.
4. **Couple-Only Private Vault Album + ElevenLabs `Eleven v3` Native Nepali Voiceovers (`wedding-camera` `5a14ec0` & `9bddc2d`, `wedcam-original` `341d3c0` & `d22a3e4`):**
   - Created `src/components/PrivateVaultCard.tsx` wired into `/couple` (`src/pages/AdminPage.tsx` Albums tab).
   - Strict owner-only backend isolation in `functions/api/events/[id]/upload.ts`, `photos.ts`, `functions/api/photos/[photoId]/file.ts`, and `functions/api/admin/photos.ts` (`moment = '__PRIVATE_VAULT__'`, forced `status = 'hidden'`, excluded from `publish_all`, `403` for non-owners).
   - Generated native Nepali **ElevenLabs `Eleven v3`** (`Kamal Subedi - Expressive`, `9,115` credits remaining) + English Neural MP3s: `public/audio/keepopen-ne.mp3`, `public/audio/vault-tutorial-ne.mp3`, `public/audio/keepopen-en.mp3`, `public/audio/vault-tutorial-en.mp3` (all verified HTTP 200 live on `mycam-f3e.pages.dev`).
   - Updated NPR 4,999 Wedding Pair Pack copy (EN + NE) to highlight the 3rd Private Vault Album + 10 GB lifelong cloud.
5. **Mobile Website Overhaul (`wedding-camera` `d1d6811`):**
   - Trimmed heavy text across Hero, Steps, Features, and Pricing in `client-site/public/index.html` & `app.js`.
   - Comprehensive `@media (max-width: 640px)` layout polish in `client-site/public/styles.css` (full-width CTAs, tighter spacing, featured NPR 4,999 card ordered first on mobile). Verified `390×844` and `1280×800` screenshots with zero horizontal overflow.

#### B. Brand Assets, Videos & Social Accounts
- **Unified Brand Logo:** `~/Downloads/GuestCam-Official-Logo.jpg` (live on Instagram `@guestcam_nepal` and TikTok `@guestcam_nepal`; pending upload to Facebook Page `GuestCam Nepal`).
- **Remotion 9:16 Nepali Explainer Video:** `/Users/regmi/.gemini/antigravity/scratch/guestcam-video` → rendered to `~/Downloads/GuestCam-Nepali-Explainer-9x16.mp4` (`11 MB`, `1080×1920`, `1m 35s`, ElevenLabs `Eleven v3` Nepali voice + Nepali captions).
- **Google Vids Commercial Ads:**
  - **Ad #1 (Done, Downloaded & Submitted to Metricool):** `GuestCam Ad 1 — Where Are My Wedding Photos (50s)` (`9:16`, `50.2s`, `30 MB`) — `https://docs.google.com/videos/d/1zpFQg9WenWFgm8Hlg5JEQqps2k-mcP6VKl0vDHoJiLA/edit` · local file `~/Downloads/GuestCam Ad 1 — Where Are My Wedding Photos (50s).mp4` · Metricool `post ID 457936513` (`Dec 7, 2026 · 9:16 PM`, `Publishing` to FB/IG/TikTok).
  - **Ad #2 (Draft, Quota Hit):** `GuestCam Ad 2 — Every Guest Is a Photographer (45s)` — `https://docs.google.com/videos/d/13H1T_S8mQTC0BQygNfIxKMlthW1HWnWxSTG37NzJxIY/edit` (paused because Google Vids hit monthly AI generation quota; resets **Jan 1 at 13:45**).
- **Social Channels & Metricool (`https://app.metricool.com/`, `blogId=6372551`, `userId=4909827`):**
  - **Instagram:** `https://www.instagram.com/guestcam_nepal/` (Business `Photographer`, email `twisters.t15@gmail.com`, unified logo, connected in Metricool).
  - **TikTok:** `https://www.tiktok.com/@guestcam_nepal` (`GuestCam | Event Camera`, unified logo, connected in Metricool).
  - **Facebook Page:** `GuestCam Nepal` (`https://www.facebook.com/profile.php?id=61597247403162`, under personal profile `Suvidha Bazar`, Category `Photographer`, `https://guestcam.pages.dev`, zero phone numbers, connected in Metricool).
  - **First Published Video (`guestcam-viral-hook-60s.mp4`, `Dec 7 · 1:04 AM`):**
    - Facebook (`https://facebook.com/1524480830746519/posts/1636147554320480`): 237 views, 0 likes, 1 comment
    - Instagram (`https://www.instagram.com/reel/Dgnl32zhIXH/`): 70 views, 0 likes, 1 comment, 1 share
    - TikTok (`https://www.tiktok.com/@guestcam_nepal/video/7716273104586018055`): 0 views, 0 likes, 0 comments

#### C. `awesome-design-md` & `react-bits` Skills Installed (Both Local Global & Repo Cloud)
- **`awesome-design-md`** (`https://github.com/VoltAgent/awesome-design-md`, 134 brand `DESIGN.md` systems) is installed in **two** places:
  - **In-Repo (works in Cloud/Remote Linux & Local):** `.agents/skills/awesome-design-md/SKILL.md` + `.agents/skills/awesome-design-md/design-md/`
  - **Local Mac Global:** `/Users/regmi/.gemini/config/skills/awesome-design-md/SKILL.md`
- **`react-bits`** (`https://github.com/DavidHDev/react-bits`, 223+ animated UI components) is installed in **two** places:
  - **In-Repo (works in Cloud/Remote Linux & Local):** `.agents/skills/react-bits/SKILL.md`
  - **Local Mac Global:** `/Users/regmi/.gemini/config/skills/react-bits/SKILL.md`
- Both are automatically discovered by Antigravity in Local and Cloud chats!

---

### 3. Repositories, File Paths & Codebase Map

1. **Main Working Repo:** `/Users/regmi/.gemini/antigravity/scratch/wedding-camera`
   - Remote: `https://github.com/regmisamyog15-dev/wedcam.git` (`main`, HEAD `d1d6811` pushed; only 3 modified screenshot PNGs under `docs/screenshots/` and untracked `HANDOFF.md` locally).
   - Key files:
     - `src/pages/GuestGalleryPage.tsx` — Bright Kululu Album Hub, 2 big boxes, owner tags, dynamic `Blessings`/`Messages`.
     - `src/pages/InstantCameraPage.tsx` — Live camera (`PHOTO | VIDEO | 4-STRIP`), filters, 45 MB video upload, `KeepPhoneOnNotice`.
     - `src/pages/AdminPage.tsx` & `src/components/PrivateVaultCard.tsx` — Apple Couple Studio (`/couple`) + 3rd Couple Private Vault Album.
     - `src/components/GuestbookSection.tsx` — **FROZEN (NEVER modify)**.
     - `src/lib/videoRecorder.ts`, `cameraPrewarm.ts`, `cameraCapture.ts`, `imageProcessor.ts`, `photoBooth.ts`, `uploadEngine.ts`.
     - `public/audio/` — `keepopen-ne.mp3`, `vault-tutorial-ne.mp3`, `keepopen-en.mp3`, `vault-tutorial-en.mp3`.
     - `functions/api/events/[id]/` & `functions/api/admin/` & `functions/api/photos/[photoId]/file.ts`.
     - `client-site/public/` (`index.html`, `demo.html`, `styles.css`, `app.js`, `media/`) — Static `guestcam.pages.dev` site.
2. **Clean Reusable Template Repo:** `/Users/regmi/.gemini/antigravity/scratch/wedcam-original`
   - Remote: `https://github.com/regmisamyog15-dev/wedcam-original.git` (Private, `main`, HEAD `d22a3e4`, clean working tree; excludes `client-site/` & `.dev.vars`).
3. **Master Business Console:** `/Users/regmi/.gemini/antigravity/scratch/wedcam-host` (`main`, `b2c6ab7`).
4. **Remotion Explainer Video Project:** `/Users/regmi/.gemini/antigravity/scratch/guestcam-video` (local standalone Remotion project; also bundles FFmpeg under `node_modules/`).
5. **Local Media in `~/Downloads`:**
   - `GuestCam Ad 1 — Where Are My Wedding Photos (50s).mp4` (30 MB)
   - `GuestCam-Nepali-Explainer-9x16.mp4` (11 MB)
   - `GuestCam-Viral-Wedding-Hook-60s.mp4` (9.0 MB)
   - `GuestCam-Official-Logo.jpg` (376 KB)

---

### 4. Infrastructure, Hosting & Services
- **Cloudflare Account:** `Twisters.t15@gmail.com's Account` (Account ID: `9be8bb41962b598065a950fb2c1c2833`)
- **Cloudflare D1:** `wedding-camera-db` (UUID: `99acbd72-ed74-48cd-aa53-dadcceeadbde`, migrations `0001`–`0006` applied)
- **Cloudflare Pages:**
  - `https://guestcam.pages.dev` (`client-site/public`, static)
  - `https://mycam-f3e.pages.dev` (React PWA + Pages Functions + D1 `DB`, active wedding `wedcam-beta`)
  - `https://wedcam-host.pages.dev` (Master console)
- **Secrets (key names only, no raw values):** `ADMIN_KEY`, `APP_SECRET` (in `.dev.vars` / Pages env).

---

### 5. Remaining To-Do Queue (Next Up)
1. **Verify Metricool Publish Links for Ad #1 (`post ID 457936513`):** Re-check `https://app.metricool.com/planner/history?blogId=6372551&userId=4909827` to confirm all 3 platforms transitioned from `Publishing` → `Published` and grab their live URLs.
2. **Finish Facebook Page Branding & Meta Accounts Center Link:**
   - Upload `~/Downloads/GuestCam-Official-Logo.jpg` to the `GuestCam Nepal` Facebook Page (`61597247403162`) in a single-domain browser turn.
   - Complete Meta Accounts Center email 2FA link between `GuestCam Nepal` (FB) and `@guestcam_nepal` (IG) to unlock Instagram DMs in Metricool Unified Inbox.
3. **Optional Website Redesign with `awesome-design-md`:** Use the newly installed global `awesome-design-md` skill (`~/.gemini/config/skills/awesome-design-md/`) if upgrading `guestcam.pages.dev` or app UI to a specific brand design system.
4. **Publish Next Video (`GuestCam-Nepali-Explainer-9x16.mp4`, 11 MB):** Ready in `~/Downloads` whenever you want to schedule/publish it across IG/TikTok/FB via Metricool.
5. **Mobile-App-Only Social Links:** On your phone, add `https://guestcam.pages.dev` in Instagram (`Edit profile → Links`) and switch TikTok to Business Account + add Website link (both are locked on web).
6. **Optional App Feature (Awaiting Decision):** Automatic Single Event (`NPR 2,499`) upload/blessing lock timer (`24h` vs `7d`).

---

### 6. Guardrails & Gotchas (MUST FOLLOW)
- **Frozen File:** NEVER modify `src/components/GuestbookSection.tsx`.
- **No Infrastructure Names in UI/Copy:** NEVER mention Cloudflare, Workers, Pages, D1, R2, OPFS, IndexedDB, free tier, or `$0` in any user-facing UI, website copy, or social caption.
- **No Phone Numbers:** NEVER put any personal phone number on `guestcam.pages.dev`, Instagram, TikTok, Facebook, or post captions.
- **Anti-AI-Slop Design Rule:** Always follow `.agents/rules/no-ai-slop-design.md` (and `/Users/regmi/.gemini/config/rules/no-ai-slop-design.md`) — none of the 20 AI-slop signs (arrows on buttons, middots `·`, eyebrows, click sparks, scroll-fades, hero blurs, numbered section badges, `"real"`/`"quiet"`, made-up stats, etc.) may ever be used locally or in cloud.
- **Bilingual Sync:** Always keep English (`index.html`) and Nepali (`app.js`) in sync when editing `client-site/public/`.
- **Chat 20 MB Upload Cap:** Never ask the user to upload videos > 20 MB into chat—read them directly from `~/Downloads` and stage into `<ArtifactDir>/browser_sandbox/uploads/`.
- **Google Vids Sandbox Downloads:** Automated downloads from `docs.usercontent.google.com` abort in sandbox; have the user click Download in their browser into `~/Downloads`, then pick it up via shell.
- **Metricool Analytics Lag:** Metricool's analytics dashboard lags ~1 day for brand-new posts; check live post URLs directly for real-time views/likes/comments.

---

### 7. Ready-to-Paste New Chat Starter (Works in Local & Cloud)
```text
Continue working on GuestCam Nepal using HANDOFF.md at the root of this repository.
First, read HANDOFF.md to restore full context. Do NOT modify src/components/GuestbookSection.tsx, never mention Cloudflare/infra names in user-facing copy, and never include phone numbers.
You also have awesome-design-md (.agents/skills/awesome-design-md/) and react-bits (.agents/skills/react-bits/) bundled for UI design & animations.
Wait for my next instruction after confirming you have the context.
```
