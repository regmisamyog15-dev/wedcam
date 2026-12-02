import { test, expect } from '@playwright/test';

const TINY_JPEG_BUF = Buffer.from(
  '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q==',
  'base64'
);

const FORBIDDEN_STUDIO_REGEX =
  /\b(cloudflare|r2|d1|workers?|free[- ]?tier|cost[- ]?free|zero[- ]?cost|opfs|indexeddb|npr|unpaid|payment confirmed|pending money)\b|\$0\b/i;

test('Phase 15 Single-Couple WEDCAM BETA Home & Apple Couple Studio (/couple): real byte storage, zero billing, Photos/Albums/Guests/Blessings/Share tabs', async ({
  page,
  request
}) => {
  // 1. Seed single-couple WEDCAM BETA event with 2 guests (2 photos) + 1 blessing
  const createRes = await request.post('/api/events', {
    data: {
      name: 'WEDCAM BETA Celebration',
      couple_names: 'WEDCAM BETA',
      event_date: '2026-12-28',
      guest_count_expected: 200,
      price_per_guest: 25,
      test_mode: true
    }
  });
  expect(createRes.status()).toBe(201);
  const created = await createRes.json();
  const slug: string = created.event.slug;
  const guestToken: string = created.guest_token;

  const uploaderToKeep = `Kiran_${Date.now().toString().slice(-4)}`;
  const uploaderToDelete = `SpamGuest_${Date.now().toString().slice(-4)}`;

  const up1 = await request.post(`/api/events/${slug}/upload`, {
    headers: {
      'Content-Type': 'image/jpeg',
      'X-Guest-Token': guestToken,
      'X-Client-Id': `p15_keep_${Date.now()}`,
      'X-Uploader-Name': encodeURIComponent(uploaderToKeep),
      'X-Photo-Source': 'camera',
      'X-Photo-Width': '1080',
      'X-Photo-Height': '1350',
      'X-Blur-Score': '210',
      'X-Captured-At': new Date().toISOString(),
      'X-Photo-Moment': 'Reception'
    },
    data: TINY_JPEG_BUF
  });
  expect(up1.status()).toBe(201);
  const photoKeepId: string = (await up1.json()).photo.id;

  const up2 = await request.post(`/api/events/${slug}/upload`, {
    headers: {
      'Content-Type': 'image/jpeg',
      'X-Guest-Token': guestToken,
      'X-Client-Id': `p15_del_${Date.now()}`,
      'X-Uploader-Name': encodeURIComponent(uploaderToDelete),
      'X-Photo-Source': 'camera',
      'X-Photo-Width': '1080',
      'X-Photo-Height': '1350',
      'X-Blur-Score': '210',
      'X-Captured-At': new Date().toISOString(),
      'X-Photo-Moment': 'Reception'
    },
    data: TINY_JPEG_BUF
  });
  expect(up2.status()).toBe(201);

  const blessRes = await request.post(`/api/events/${slug}/guestbook`, {
    headers: { 'Content-Type': 'application/json', 'X-Guest-Token': guestToken },
    data: {
      author_name: uploaderToKeep,
      message: 'Wishing WEDCAM BETA a lifetime of joy and memories!',
      theme: 'heirloom',
      tag: 'Eternal Blessing'
    }
  });
  expect(blessRes.status()).toBe(201);
  const blessingId: string = (await blessRes.json()).note.id;

  // 2. Verify Home "/" shows clean single-couple WEDCAM BETA (NO Aarav & Sita, NO multi-wedding form clutter)
  await page.goto('/');
  await expect(page.getByTestId('active-wedding-card')).toBeVisible();
  await expect(page.getByTestId('active-wedding-card')).toContainText('WEDCAM BETA');
  await expect(page.getByTestId('join-active-camera-btn')).toBeVisible();
  await expect(page.getByTestId('join-active-album-btn')).toBeVisible();
  const homeText = await page.locator('body').innerText();
  expect(homeText).not.toContain('Aarav & Sita');
  expect(homeText).not.toMatch(/Create Wedding Camera & QR/i);
  expect(homeText).not.toMatch(FORBIDDEN_STUDIO_REGEX);

  // 3. Verify GET /api/admin/events returns REAL byte totals (not 1.5 MB * count!)
  const adminApiRes = await request.get('/api/admin/events', {
    headers: { 'X-Admin-Key': '676767' }
  });
  expect(adminApiRes.status()).toBe(200);
  const adminJson = await adminApiRes.json();
  expect(typeof adminJson.telemetry.total_bytes).toBe('number');
  expect(adminJson.telemetry.total_bytes).toBeGreaterThan(0);
  const thisEvent = adminJson.events.find((e: { id: string }) => e.id === created.event.id);
  expect(thisEvent).toBeTruthy();
  // 2 tiny ~150B JPEGs must report real bytes (< 0.05 MB), NEVER fake 3.0 MB (2 * 1.5 MB)!
  expect(thisEvent.total_bytes).toBeLessThan(10_000);
  expect(thisEvent.estimated_mb).toBeLessThan(0.1);

  // 4. Open /couple and unlock with 676767
  await page.goto('/couple');
  await page.getByTestId('admin-key-input').fill('676767');
  await page.getByTestId('admin-unlock-btn').click();
  await expect(page.getByTestId('couple-studio-title')).toBeVisible();
  await expect(page.getByTestId('ceo-executive-dashboard')).toBeVisible();

  // Verify real storage UI & ZERO billing/NPR/payment/Aarav/tech leaks
  const quotaText = await page.getByTestId('couple-quota-summary').innerText();
  expect(quotaText).toContain('10 GB');
  const studioText = await page.locator('body').innerText();
  expect(studioText).not.toMatch(FORBIDDEN_STUDIO_REGEX);
  expect(studioText).not.toContain('Aarav & Sita');

  // 5. Photos Tab: verify grid renders our photo & Publish All works
  await expect(page.getByTestId('admin-photos-grid')).toBeVisible();
  await expect(page.getByTestId(`couple-photo-card-${photoKeepId}`)).toBeVisible();
  await page.getByTestId('admin-publish-all-btn').click();
  await expect(page.getByTestId('couple-toast-banner')).toBeVisible({ timeout: 10000 });

  // 6. Albums Tab: create a custom album & publish it + verify ThumbnailStudioCard
  await page.getByTestId('couple-tab-albums').click();
  await expect(page.getByTestId('couple-albums-section')).toBeVisible();
  await expect(page.getByTestId('thumbnail-studio-card')).toBeVisible();

  const customAlbumName = `Cocktail ${Date.now().toString().slice(-3)}`;
  await page.getByTestId('create-album-toggle-btn').click();
  await page.getByTestId('new-album-name-input').fill(customAlbumName);
  await page.getByTestId(`new-album-pick-${photoKeepId}`).click();
  await page.getByTestId('create-album-submit-btn').click();

  await expect(page.getByTestId(`couple-album-card-${customAlbumName}`)).toBeVisible({ timeout: 10000 });
  await page.getByTestId(`publish-album-btn-${customAlbumName}`).click();
  await expect(page.getByTestId('couple-toast-banner')).toBeVisible();

  // 7. Guests Tab: verify guest list & delete uploaderToDelete's uploads
  await page.getByTestId('couple-tab-guests').click();
  await expect(page.getByTestId('couple-guests-section')).toBeVisible();
  await expect(page.getByTestId(`couple-guest-row-${uploaderToDelete}`)).toBeVisible();

  await page.getByTestId(`guest-delete-all-btn-${uploaderToDelete}`).click();
  await page.getByTestId(`guest-confirm-delete-btn-${uploaderToDelete}`).click();
  await expect(page.getByTestId(`couple-guest-row-${uploaderToDelete}`)).toHaveCount(0, { timeout: 10000 });

  // 8. Blessings Tab: verify moderation list & delete blessing
  await page.getByTestId('couple-tab-blessings').click();
  await expect(page.getByTestId('couple-blessings-section')).toBeVisible();
  await expect(page.getByTestId(`couple-blessing-row-${blessingId}`)).toBeVisible();

  await page.getByTestId(`delete-blessing-btn-${blessingId}`).click();
  await page.getByTestId(`confirm-delete-blessing-${blessingId}`).click();
  await expect(page.getByTestId(`couple-blessing-row-${blessingId}`)).toHaveCount(0, { timeout: 10000 });

  // 9. Share & QR Tab: verify clean digit-free links & WhatsApp Concierge
  await page.getByTestId('couple-tab-share').click();
  await expect(page.getByTestId('couple-share-section')).toBeVisible();
  const shareText = await page.getByTestId('couple-share-section').innerText();
  expect(shareText).toContain('/camera');
  expect(shareText).toContain('/photos');
  expect(shareText).toContain('/join');
  expect(shareText).toContain('/live');
  await expect(page.getByTestId('couple-studio-whatsapp-support')).toBeVisible();
});
