import { test, expect } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs/promises';

test('Phase 13: Safari Add-to-Home navbar button, permanent device identity lock, fast filters & camera zoom, and 4-Strip Photo Booth with flash + countdown', async ({
  page,
  request
}) => {
  test.setTimeout(90_000);
  const screenshotsDir = path.resolve('docs/screenshots');
  await fs.mkdir(screenshotsDir, { recursive: true });

  await page.setViewportSize({ width: 390, height: 844 });

  // 1. Navbar Add-to-Home button is visible & works immediately even without beforeinstallprompt (Safari!)
  await page.goto('/');
  const navAddBtn = page.getByTestId('nav-install-app-btn');
  await expect(navAddBtn).toBeVisible();
  await navAddBtn.click();
  await expect(page.getByTestId('ios-install-guide')).toBeVisible();
  await expect(page.getByTestId('floating-bottom-share-pointer')).toBeVisible();
  await page.screenshot({ path: path.join(screenshotsDir, '13-safari-addhome-popup-390x844.png') });
  await page.getByTestId('close-addhome-popup-btn').click();
  await expect(page.getByTestId('ios-install-guide')).toHaveCount(0);

  // 2. Create a wedding event via API
  const createRes = await request.post('/api/events', {
    data: {
      name: 'Device Lock & Booth Test Wedding',
      couple_names: 'Aarav & Diya',
      event_date: '2026-12-02',
      guest_count_expected: 120,
      price_per_guest: 25,
      test_mode: true
    }
  });
  expect(createRes.status()).toBe(201);
  const created = await createRes.json();
  const slug = created.event.slug || created.event.id;
  const guestToken = created.guest_token;

  // 3. Enter name once -> proceed -> verify live social proof, table share button, and PERMANENT device lock
  await page.goto(`/w/${slug}?t=${encodeURIComponent(guestToken)}`);
  await expect(page.getByTestId('install-title')).toBeVisible();
  await expect(page.getByTestId('live-social-proof-pill')).toContainText(/first photographer/i);
  await expect(page.getByTestId('invite-table-btn')).toBeVisible();
  await page.getByTestId('guest-name-input').fill('Aarav Sharma');
  await page.getByTestId('continue-camera-btn').click();
  await expect(page.getByTestId('shutter-btn')).toBeVisible();

  // Navigate back to Guest Install page with a fresh QR URL (?t=...) and verify device stays permanently locked
  await page.goto(`/w/${slug}?t=${encodeURIComponent(guestToken)}`);
  await expect(page.getByTestId('device-locked-badge')).toBeVisible();
  const lockedInput = page.getByTestId('guest-name-input');
  await expect(lockedInput).toHaveValue('Aarav Sharma');
  await expect(lockedInput).toHaveAttribute('readonly', '');
  await expect(page.getByTestId('elder-kinship-chips')).toHaveCount(0);
  await page.screenshot({ path: path.join(screenshotsDir, '14-device-locked-guest-390x844.png') });

  // Verify backend session API preserves constant session_id & locked display_name for same device_id
  const lockedObj = await page.evaluate(() => JSON.parse(localStorage.getItem('wc_locked_device_v1') || '{}'));
  expect(lockedObj.displayName).toBe('Aarav Sharma');
  expect(typeof lockedObj.deviceId).toBe('string');

  const s1 = await request.post(`/api/events/${slug}/session`, {
    data: { display_name: 'Aarav Sharma', token: guestToken, device_id: lockedObj.deviceId }
  });
  const s1Data = await s1.json();
  const s2 = await request.post(`/api/events/${slug}/session`, {
    data: { display_name: 'Attempted Override', token: guestToken, device_id: lockedObj.deviceId }
  });
  const s2Data = await s2.json();
  expect(s2Data.session_id).toBe(s1Data.session_id);
  expect(s2Data.display_name).toBe('Aarav Sharma');

  // 4. Camera filters & zoom bug-free rapid interaction + screenshot
  await page.getByTestId('continue-camera-btn').click();
  await expect(page.getByTestId('shutter-btn')).toBeVisible();

  await page.getByTestId('filter-chip-vintage').click();
  await expect(page.getByTestId('retro-date-stamp')).toBeVisible();
  await page.screenshot({ path: path.join(screenshotsDir, '15-clean-camera-vintage-390x844.png') });

  // Tap shutter with Vintage, Vivid, and B&W filters + test working digital zoom buttons
  await page.getByTestId('zoom-btn-1.5').click();
  await page.getByTestId('shutter-btn').click();
  await page.getByTestId('filter-chip-vivid').click();
  await page.getByTestId('zoom-btn-2').click();
  await page.getByTestId('shutter-btn').click();
  await page.getByTestId('filter-chip-bw').click();
  await page.getByTestId('zoom-btn-1').click();
  await page.getByTestId('shutter-btn').click();

  await expect(page.getByTestId('captured-count-badge')).toHaveText('3');
  const latencyMs = parseInt((await page.getByTestId('shutter-latency-ms').textContent()) || '999', 10);
  expect(latencyMs).toBeLessThan(150);

  // 5. Upgraded 4-Strip Photo Booth: verify true 3-second (3 -> 2 -> 1) countdown BEFORE clicking + 4 screen flashes!
  await page.getByTestId('filter-chip-vintage').click();
  await page.getByTestId('mode-booth-btn').click();
  const boothStartMs = Date.now();
  await page.getByTestId('shutter-btn').click();

  await expect(page.getByTestId('booth-countdown-overlay')).toBeVisible({ timeout: 2500 });
  await expect(page.getByTestId('booth-countdown-number')).toHaveText('3');
  // Must NOT have clicked or flashed yet while still on 3!
  await expect(page.getByTestId('instant-camera-root')).toHaveAttribute('data-booth-flashes', '0');
  await expect(page.getByTestId('booth-progress-pill')).toContainText('Shot 1/4');
  await page.screenshot({ path: path.join(screenshotsDir, '16-photobooth-countdown-390x844.png') });

  // Verify countdown actually steps 3 -> 2 -> 1 before first click
  await expect(page.getByTestId('booth-countdown-number')).toHaveText('2', { timeout: 2200 });
  await expect(page.getByTestId('booth-countdown-number')).toHaveText('1', { timeout: 2200 });

  // Wait for all 4 x 3-second countdown shots + 4 full-screen flashes to finish!
  await expect(page.getByTestId('captured-count-badge')).toHaveText('4', { timeout: 28000 });
  await expect(page.getByTestId('instant-camera-root')).toHaveAttribute('data-booth-flashes', '4');
  // 4 shots x 3s countdown = at least 11.5 seconds total (never rushing!)
  expect(Date.now() - boothStartMs).toBeGreaterThanOrEqual(11500);

  // 6. Verify live social proof now reflects active guest + uploaded photos on GuestInstallPage
  await page.goto(`/w/${slug}?t=${encodeURIComponent(guestToken)}`);
  await expect(page.getByTestId('live-social-proof-pill')).toContainText(/guest/i);
  await expect(page.getByTestId('device-locked-badge')).toBeVisible();
  await page.screenshot({ path: path.join(screenshotsDir, '14-device-locked-guest-390x844.png') });
});
