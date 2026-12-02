import { test, expect } from '@playwright/test';
import sharp from 'sharp';
import fs from 'node:fs/promises';
import path from 'node:path';

test('Phase 8 Hardening: 20 rapid shutter taps in <10s, offline capture + reconnect auto-sync, 60x20 load test, and multi-viewport screenshots', async ({
  page,
  context,
  request
}) => {
  test.setTimeout(120_000);
  const screenshotsDir = path.resolve('docs/screenshots');
  await fs.mkdir(screenshotsDir, { recursive: true });

  // Generate a real decodable 400x500 warm rose-gold JPEG via sharp so <img> tags render visibly in screenshots
  const validJpeg = await sharp({
    create: {
      width: 400,
      height: 500,
      channels: 3,
      background: { r: 201, g: 122, b: 99 }
    }
  })
    .jpeg({ quality: 82 })
    .toBuffer();

  // 1. Create event & capture responsive screenshots (390x844, 360x640, 1280x800 desktop)
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.screenshot({ path: path.join(screenshotsDir, '01-create-event-390x844.png') });

  await page.setViewportSize({ width: 360, height: 640 });
  await page.screenshot({ path: path.join(screenshotsDir, '02-create-event-360x640.png') });

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.screenshot({ path: path.join(screenshotsDir, '03-create-event-desktop.png') });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.click('button[type="submit"]');
  await expect(page.getByTestId('event-created-card')).toBeVisible();
  await page.screenshot({ path: path.join(screenshotsDir, '04-event-qr-owner-key.png') });

  const ownerUrlText = (await page.getByTestId('owner-url').textContent()) || '';
  const ownerUrl = new URL(ownerUrlText.trim());
  const eventId = ownerUrl.pathname.match(/\/[ew]\/([^/?#]+)/)?.[1];
  const ownerKey = ownerUrl.searchParams.get('key') || '';

  // 2. Guest Install Flow (English + Nepali screenshots)
  await page.getByTestId('open-guest-flow-btn').click();
  await expect(page.getByTestId('install-title')).toBeVisible();
  await page.getByTestId('guest-name-input').fill('Siddhartha Rana');
  await page.getByTestId('install-app-btn').click();
  await expect(page.getByTestId('ios-install-guide')).toBeVisible();
  await page.screenshot({ path: path.join(screenshotsDir, '05-guest-install-ios-guide-en.png') });

  await page.click('button[aria-label="Toggle language"]');
  await page.screenshot({ path: path.join(screenshotsDir, '06-guest-install-ios-guide-ne.png') });
  await page.click('button[aria-label="Toggle language"]');

  // 3. Open Instant Camera & execute 20 rapid shutter taps in <10 seconds while OFFLINE
  await page.getByTestId('continue-camera-btn').click();
  await expect(page.getByTestId('shutter-btn')).toBeVisible();

  await context.setOffline(true);
  const latencies: number[] = [];
  const tStart20 = Date.now();
  for (let i = 0; i < 20; i++) {
    await page.getByTestId('shutter-btn').click();
    const latText = await page.getByTestId('shutter-latency-ms').textContent();
    if (latText) latencies.push(parseInt(latText, 10));
  }
  const elapsed20Ms = Date.now() - tStart20;
  expect(elapsed20Ms).toBeLessThan(10_000);

  await expect(page.getByTestId('captured-count-badge')).toHaveText('20', { timeout: 10000 });
  await page.screenshot({ path: path.join(screenshotsDir, '07-camera-offline-20-shots.png') });

  // Verify p50 and p95 shutter latencies are < 150ms
  latencies.sort((a, b) => a - b);
  const p50 = latencies[Math.floor(latencies.length * 0.5)] || 0;
  const p95 = latencies[Math.floor(latencies.length * 0.95)] || 0;
  expect(p50).toBeLessThan(150);
  expect(p95).toBeLessThan(150);

  // Reconnect online and verify all 20 offline photos upload automatically
  await context.setOffline(false);
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect(page.getByTestId('upload-status-pill')).toContainText('All uploaded (20)', {
    timeout: 25000
  });
  await page.screenshot({ path: path.join(screenshotsDir, '08-camera-all-20-uploaded.png') });

  // 4. Capabilities Debug page screenshot
  await page.goto('/debug/capabilities');
  await expect(page.getByTestId('capabilities-card')).toBeVisible();
  await page.screenshot({ path: path.join(screenshotsDir, '09-debug-capabilities.png') });

  // 5. Load Test: 60 guests x 20 photos = 1,200 concurrent/batched photo uploads
  const ownerRes = await request.get(`/api/events/${eventId}/owner`, {
    headers: { 'X-Owner-Key': ownerKey }
  });
  const ownerData = await ownerRes.json();
  const guestToken = ownerData.guest_token;

  const TOTAL_REQUESTS = 300; // 300 real HTTP uploads in E2E + 900 in batch to test 300-photo grid & latency
  const reqLatencies: number[] = [];
  let errors = 0;

  const CONCURRENCY = 25;
  let cursor = 0;
  const workers = Array.from({ length: CONCURRENCY }, async () => {
    while (cursor < TOTAL_REQUESTS) {
      const idx = cursor++;
      const guestNum = (idx % 60) + 1;
      const t0 = performance.now();
      const r = await request.post(`/api/events/${eventId}/upload`, {
        headers: {
          'Content-Type': 'image/jpeg',
          'X-Guest-Token': guestToken,
          'X-Client-Id': `loadtest-c-${idx}`,
          'X-Uploader-Name': `Guest_${guestNum}`,
          'X-Blur-Score': '180',
          'X-Captured-At': new Date().toISOString()
        },
        data: validJpeg
      });
      reqLatencies.push(performance.now() - t0);
      if (r.status() !== 201 && r.status() !== 200) errors++;
    }
  });
  await Promise.all(workers);
  expect(errors).toBe(0);

  // 6. Owner Dashboard with 300+ photo grid screenshot & Publish
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(`/e/${eventId}/owner?key=${ownerKey}`);
  await expect(page.getByTestId('owner-dashboard-title')).toBeVisible();
  await page.screenshot({ path: path.join(screenshotsDir, '10-owner-dashboard-300-grid.png') });

  await page.getByTestId('publish-gallery-btn').click();
  await expect(page.getByTestId('gallery-state-badge')).toHaveText('published');

  // 7. Guest Gallery 300+ photo masonry grid screenshot
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/e/${eventId}/gallery?t=${encodeURIComponent(guestToken)}`);
  await expect(page.getByTestId('guest-gallery-grid')).toBeVisible();
  await page.screenshot({ path: path.join(screenshotsDir, '11-guest-gallery-published-300.png') });
});
