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
  await page.evaluate(async () => {
    if ('serviceWorker' in navigator) {
      await navigator.serviceWorker.ready;
    }
  });
  let swReady = await page.evaluate(async () => {
    if (!('serviceWorker' in navigator)) return false;
    for (let i = 0; i < 20; i++) {
      if (navigator.serviceWorker.controller) return true;
      await new Promise((r) => setTimeout(r, 150));
    }
    return Boolean(navigator.serviceWorker.controller);
  });
  if (!swReady) {
    // If SW activated mid-navigation before clientsClaim() could attach to this document, a navigation attaches it
    await page.reload();
    await expect(page.getByTestId('gallery-header-title')).toBeVisible();
    swReady = await page.evaluate(() => Boolean(navigator.serviceWorker.controller));
  }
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

test('Phase 14b: Clean digit-free URLs (/camera, /photo, /photos, /join) + HttpOnly server cookie restores locked device after localStorage clear', async ({
  page,
  request
}) => {
  await page.setViewportSize({ width: 390, height: 844 });

  // Ensure an active wedding exists
  const createRes = await request.post('/api/events', {
    data: {
      name: 'Clean URL Wedding',
      couple_names: 'Anish & Maya',
      event_date: '2026-12-02',
      guest_count_expected: 100,
      price_per_guest: 25,
      test_mode: true
    }
  });
  expect(createRes.status()).toBe(201);
  const created = await createRes.json();
  // Clean word slug (zero random digits!)
  expect(created.slug).toMatch(/^anish-maya(?:-[a-z]+)?$/);

  // 1. Open "/" and click "Open Wedding Album" -> URL is pure "/photos" (zero digits, zero token!)
  await page.goto('/');
  await expect(page.getByTestId('active-wedding-card')).toBeVisible();
  await page.getByTestId('join-active-album-btn').click();
  await expect(page).toHaveURL(/\/photos$/);
  await expect(page.getByTestId('gallery-header-title')).toBeVisible();

  // 2. Direct clean vanity URLs /photo, /join, /camera work cleanly with zero digits in address bar
  await page.goto('/photo');
  await expect(page).toHaveURL(/\/photo$/);
  await expect(page.getByTestId('gallery-header-title')).toBeVisible();

  await page.goto('/join');
  await expect(page).toHaveURL(/\/join$/);
  await expect(page.getByTestId('install-title')).toBeVisible();

  // Lock device identity on /join -> server sets HttpOnly wc_dev_lock cookie
  const sessionResPromise = page.waitForResponse(
    (res) => res.url().includes('/session') && res.request().method() === 'POST'
  );
  await page.getByTestId('guest-name-input').fill('Samyog Regmi');
  await page.getByTestId('continue-camera-btn').click();
  await expect(page).toHaveURL(/\/camera$/);
  await expect(page.getByTestId('shutter-btn')).toBeVisible();
  await sessionResPromise;

  // 3. Simulate user clearing localStorage & JS cache -> HttpOnly server cookie STILL restores locked identity!
  await page.evaluate(() => {
    localStorage.clear();
    document.cookie = 'wc_device_lock=; Path=/; Max-Age=0';
  });

  await page.goto('/join');
  await expect(page.getByTestId('device-locked-badge')).toBeVisible({ timeout: 8000 });
  await expect(page.getByTestId('guest-name-input')).toHaveValue('Samyog Regmi');
});
