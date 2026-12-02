import { test, expect } from '@playwright/test';

test('Phase 14: True Offline Home Screen PWA launch (Camera, Guest Entry, Album work 100% offline + auto-sync on reconnect)', async ({
  page,
  context,
  request
}) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 390, height: 844 });

  // 1. Create event
  const createRes = await request.post('/api/events', {
    data: {
      name: 'Offline PWA Wedding',
      couple_names: 'Rohan & Sita',
      event_date: '2026-12-02',
      guest_count_expected: 100,
      price_per_guest: 25,
      test_mode: true
    }
  });
  expect(createRes.status()).toBe(201);
  const created = await createRes.json();
  const slug = created.event.slug || created.event.id;
  const guestToken = created.guest_token;

  // 2. First visit online: lock identity, open Camera & Album, wait for Service Worker control
  await page.goto(`/w/${slug}?t=${encodeURIComponent(guestToken)}`);
  await expect(page.getByTestId('install-title')).toBeVisible();
  await page.getByTestId('guest-name-input').fill('Offline Tester');
  await page.getByTestId('continue-camera-btn').click();
  await expect(page.getByTestId('shutter-btn')).toBeVisible();

  await page.goto(`/w/${slug}/album`);
  await expect(page.getByTestId('gallery-header-title')).toBeVisible();

  // Wait for Service Worker to become active & controlling the page
  const swReady = await page.evaluate(async () => {
    if (!('serviceWorker' in navigator)) return false;
    await navigator.serviceWorker.ready;
    // Wait briefly for clientsClaim() to attach controller
    for (let i = 0; i < 20; i++) {
      if (navigator.serviceWorker.controller) return true;
      await new Promise((r) => setTimeout(r, 150));
    }
    return Boolean(navigator.serviceWorker.controller);
  });
  expect(swReady).toBe(true);

  // 3. Go 100% OFFLINE (Airplane Mode!) and cold-launch the Home Screen icon URL
  await context.setOffline(true);

  await page.goto(`/w/${slug}/camera?standalone=1`);
  await expect(page.getByTestId('shutter-btn')).toBeVisible({ timeout: 8000 });

  // Capture 2 photos completely offline!
  await page.getByTestId('shutter-btn').click();
  await page.getByTestId('shutter-btn').click();
  await expect(page.getByTestId('captured-count-badge')).toHaveText('2', { timeout: 6000 });
  await expect(page.getByTestId('upload-status-pill')).toContainText(/Saved offline|अफलाइन/i);

  // Cold-navigate to Guest Entry page while 100% offline -> ZERO error screen, locked identity intact!
  await page.goto(`/w/${slug}`);
  await expect(page.getByTestId('device-locked-badge')).toBeVisible({ timeout: 8000 });
  await expect(page.getByTestId('continue-camera-btn')).toBeVisible();

  // Cold-navigate to Album page while 100% offline -> ZERO error screen!
  await page.goto(`/w/${slug}/album`);
  await expect(page.getByTestId('gallery-header-title')).toBeVisible({ timeout: 8000 });

  // 4. Come back ONLINE -> verify offline shots auto-upload to server!
  await page.goto(`/w/${slug}/camera`);
  await context.setOffline(false);
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect(page.getByTestId('upload-status-pill')).toContainText('All uploaded (2)', { timeout: 15000 });
});
