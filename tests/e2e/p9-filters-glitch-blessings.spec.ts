import { test, expect } from '@playwright/test';

// Minimal valid 1x1 JPEG bytes for direct API upload regression testing
const TINY_JPEG_BASE64 =
  '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q==';

test('Glitch regression: private collecting gallery + Story ring render guest uploads with zero broken images', async ({
  page,
  request
}) => {
  // 1. Create a fresh event in default Private (collecting) mode
  const createRes = await request.post('/api/events', {
    data: {
      name: 'Glitch Regression Wedding',
      couple_names: 'Aarav & Sita',
      event_date: '2026-12-01',
      guest_count_expected: 100,
      price_per_guest: 25,
      test_mode: true
    }
  });
  expect(createRes.ok()).toBeTruthy();
  const created = await createRes.json();
  const eventId: string = created.event.id;
  const sharedGuestToken: string = created.guest_token;

  // 2. Upload 3 photos using the shared event token (reproduces session_id: null!)
  const jpegBuf = Buffer.from(TINY_JPEG_BASE64, 'base64');
  const uploadedPhotoIds: string[] = [];
  for (let i = 1; i <= 3; i++) {
    const up = await request.post(`/api/events/${eventId}/upload`, {
      headers: {
        'Content-Type': 'image/jpeg',
        'X-Guest-Token': sharedGuestToken,
        'X-Client-Id': `glitch_repro_${i}_${Date.now()}`,
        'X-Uploader-Name': encodeURIComponent('Auntie & Family'),
        'X-Photo-Source': 'camera',
        'X-Photo-Width': '1280',
        'X-Photo-Height': '720',
        'X-Blur-Score': '180',
        'X-Captured-At': new Date().toISOString(),
        'X-Photo-Moment': 'Reception'
      },
      data: jpegBuf
    });
    expect(up.status()).toBe(201);
    const upJson = await up.json();
    uploadedPhotoIds.push(upJson.photo.id);
  }

  // Verify legacy HTML-escaped guest_name ("Auntie &amp; Family") normalizes to "Auntie & Family" -> 200 OK
  const ampFileRes = await request.get(
    `/api/photos/${uploadedPhotoIds[0]}/file?t=${encodeURIComponent(sharedGuestToken)}&guest_name=${encodeURIComponent('Auntie &amp; Family')}`
  );
  expect(ampFileRes.status()).toBe(200);

  // 3. Seed local guest session with displayName = 'Auntie & Family' & shared token (no sid)
  await page.goto(`/e/${eventId}?t=${encodeURIComponent(sharedGuestToken)}`);
  await page.evaluate(
    ({ eid, tok }) => {
      localStorage.setItem(
        `wc_session_${eid}`,
        JSON.stringify({
          eventId: eid,
          token: tok,
          displayName: 'Auntie & Family',
          sessionId: 'local',
          consentFace: false
        })
      );
    },
    { eid: eventId, tok: sharedGuestToken }
  );

  // 4. Open Gallery and verify EVERY gallery photo + Story ring loads with naturalWidth > 0 (ZERO broken images!)
  await page.goto(`/e/${eventId}/gallery`);
  await expect(page.getByTestId('guest-gallery-grid')).toBeVisible();
  const gridImgs = page.locator('[data-testid="guest-gallery-grid"] img');
  await expect(gridImgs).toHaveCount(3);

  await expect
    .poll(async () => {
      return gridImgs.evaluateAll((els) =>
        els.every((el) => {
          const img = el as HTMLImageElement;
          return img.complete && img.naturalWidth > 0;
        })
      );
    })
    .toBe(true);

  const storyImg = page.locator('[data-testid="my-story-ring-btn"] img');
  await expect(storyImg).toBeVisible();
  await expect
    .poll(async () =>
      storyImg.evaluate((el) => {
        const img = el as HTMLImageElement;
        return img.complete && img.naturalWidth > 0;
      })
    )
    .toBe(true);
});

test('All 4 camera filters capture cleanly & Eternal Blessings capsule seals, hearts, and saves keepsakes', async ({
  page
}) => {
  await page.goto('/');
  await page.click('button[type="submit"]');
  await expect(page.getByTestId('event-created-card')).toBeVisible();
  await page.getByTestId('open-guest-flow-btn').click();
  await page.getByTestId('guest-name-input').fill('Maya Kaki');
  await page.getByTestId('continue-camera-btn').click();

  await expect(page.getByTestId('shutter-btn')).toBeVisible();
  await expect(page.getByTestId('use-vintage-popup')).toBeVisible();

  // 1. Activate Vintage via Use Vintage popup -> capture shot with live 7-segment quartz timestamp
  await page.getByTestId('use-vintage-popup-btn').click();
  await expect(page.getByTestId('retro-date-stamp')).toBeVisible();
  await page.getByTestId('shutter-btn').click();

  // 2. Capture in Dog, Vivid, and B&W filters
  await page.getByTestId('filter-chip-dog').click();
  await expect(page.getByTestId('dog-filter-canvas')).toBeVisible();
  await page.getByTestId('shutter-btn').click();

  await page.getByTestId('filter-chip-vivid').click();
  await page.getByTestId('shutter-btn').click();

  await page.getByTestId('filter-chip-bw').click();
  await page.getByTestId('shutter-btn').click();

  await expect(page.getByTestId('captured-count-badge')).toHaveText('4');

  // Wait for uploads to complete & verify all 4 render cleanly in Gallery
  await expect(page.getByTestId('upload-status-pill')).toContainText('(4)', { timeout: 15000 });
  await page.getByTestId('camera-thumbnail-btn').click();
  await page.getByTestId('story-open-album-btn').click();

  await expect(page.getByTestId('guest-gallery-grid')).toBeVisible();
  const allImgs = page.locator('[data-testid="guest-gallery-grid"] img');
  await expect(allImgs).toHaveCount(4);
  await expect
    .poll(async () =>
      allImgs.evaluateAll((els) =>
        els.every((el) => {
          const img = el as HTMLImageElement;
          return img.complete && img.naturalWidth > 0;
        })
      )
    )
    .toBe(true);

  // 3. Switch to Eternal Blessings capsule, pick Marigold Silk stationery, write custom eternal message, seal & heart
  await page.getByTestId('gallery-tab-blessings').click();
  await expect(page.getByTestId('guestbook-section')).toBeVisible();
  await page.getByTestId('keepsake-theme-marigold').click();
  await page
    .getByTestId('guestbook-message-input')
    .fill('May your laughter echo through every decade together.\nForever in our hearts!');
  await page.getByTestId('guestbook-submit-btn').click();

  const notesList = page.getByTestId('guestbook-notes-list');
  await expect(notesList).toContainText('May your laughter echo through every decade together.');
  await expect(notesList).toContainText('Preserved forever');

  // Heart the sealed eternal memory & confirm count increments to 1
  const heartBtn = notesList.locator('[data-testid^="keepsake-heart-"]').first();
  await heartBtn.click();
  await expect(heartBtn).toContainText('1');
});
