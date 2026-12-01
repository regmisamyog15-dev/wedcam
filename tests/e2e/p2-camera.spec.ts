import { test, expect } from '@playwright/test';

test('Phase 2 capability probe page reports device matrix and Instant Camera captures under 150ms', async ({
  page
}) => {
  await page.goto('/debug/capabilities');
  await expect(page.getByTestId('capabilities-card')).toBeVisible();
  await expect(page.getByTestId('capabilities-list')).toContainText('Origin Private File System (OPFS)');

  // Create an event and navigate to Instant Camera
  await page.goto('/');
  await page.click('button[type="submit"]');
  await expect(page.getByTestId('event-created-card')).toBeVisible();
  await page.getByTestId('open-guest-flow-btn').click();

  await page.getByTestId('guest-name-input').fill('Kiran Thapa');
  await page.getByTestId('continue-camera-btn').click();

  await expect(page.getByTestId('shutter-btn')).toBeVisible();

  // Tap shutter 5 times rapidly and assert <150ms tap-to-thumbnail latency
  for (let i = 1; i <= 5; i++) {
    await page.getByTestId('shutter-btn').click();
  }

  await expect(page.getByTestId('captured-count-badge')).toHaveText('5');
  const latencyText = await page.getByTestId('shutter-latency-ms').textContent();
  const latencyMs = parseInt(latencyText || '999', 10);
  expect(latencyMs).toBeLessThan(150);

  // Tap Story ring to instantly view captured shots like Instagram Stories, then delete 1 shot
  await page.getByTestId('camera-thumbnail-btn').click();
  await expect(page.getByTestId('instant-story-viewer')).toBeVisible();
  await expect(page.getByTestId('story-upload-status')).toContainText('1/5');
  await page.getByTestId('story-delete-btn').click();
  await page.getByTestId('story-confirm-delete-btn').click();
  await expect(page.getByTestId('story-upload-status')).toContainText('1/4');
  await page.getByTestId('close-story-btn').click();
  await expect(page.getByTestId('captured-count-badge')).toHaveText('4');
});

test('Mac / laptop browsers are blocked from taking photos and see the Phone/Tablet QR gate', async ({
  browser,
  request
}) => {
  const createRes = await request.post('/api/events', {
    data: {
      name: 'Desktop Gate Test Wedding',
      couple_names: 'Rohan & Maya',
      event_date: '2026-12-01',
      guest_count_expected: 100,
      price_per_guest: 25,
      test_mode: true
    }
  });
  const created = await createRes.json();
  const eventId = created.event.id;
  const guestToken = created.guest_token;

  const desktopCtx = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    userAgent:
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
    hasTouch: false,
    isMobile: false
  });
  const desktopPage = await desktopCtx.newPage();
  await desktopPage.goto(`/e/${eventId}/camera?t=${encodeURIComponent(guestToken)}`);

  await expect(desktopPage.getByTestId('handheld-camera-gate')).toBeVisible();
  await expect(desktopPage.getByTestId('handheld-gate-qr')).toBeVisible();
  await expect(desktopPage.getByTestId('shutter-btn')).toHaveCount(0);

  // User on Mac can still opt in to use Mac/Laptop camera
  await desktopPage.getByTestId('handheld-gate-continue-desktop-btn').click();
  await expect(desktopPage.getByTestId('shutter-btn')).toBeVisible();

  // Navigate back to gallery and verify Digital Photo Hall works on desktop too
  await desktopPage.goto(`/e/${eventId}/gallery?t=${encodeURIComponent(guestToken)}`);
  await expect(desktopPage.getByTestId('gallery-header-title')).toBeVisible();
  await desktopCtx.close();
});
