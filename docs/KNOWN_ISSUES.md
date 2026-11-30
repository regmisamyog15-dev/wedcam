# Known Issues & Platform Limitations (`docs/KNOWN_ISSUES.md`)

1. **iOS Safari Manifest Caching Race (`start_url` token)**:
   - Mobile Safari sometimes prefetches the `<link rel="manifest">` as soon as the page loads before the guest types their name. Although we dynamically replace the `<link rel="manifest">` element with a cache-busted `?it=<signed_token>` URL when the guest saves their name, some iOS versions keep the initial manifest in memory if the user taps Share immediately. Our fallback detects missing standalone session state and shows a single-tap name confirmation sheet on first standalone launch.
2. **iOS Background Upload Suspension**:
   - WebKit on iOS does not implement the Web Background Sync API and suspends `fetch` requests roughly 5–10 seconds after the user locks the phone or switches apps. We mitigate this with the Screen Wake Lock API, small (~1.5 MB) Tier-1 copies that upload in <2 seconds, automatic resume on `visibilitychange`/`online`, and an explicit top-bar nudge while uploads are in flight.
3. **WebKit Desktop / Headless Camera Limitations**:
   - Playwright WebKit on macOS does not support Chromium's `--use-fake-device-for-media-stream` flag, so synthesized video streams are injected via a mock `navigator.mediaDevices.getUserMedia` canvas stream during automated WebKit E2E tests when hardware camera access is unavailable in headless mode.
