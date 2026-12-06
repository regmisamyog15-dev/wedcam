import { test, expect } from '@playwright/test';

const TINY_JPEG_BUF = Buffer.from(
  '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q==',
  'base64'
);

test('Mobile upload -> Mac Desktop Couple Admin (/couple) sees photo immediately -> Publish All -> Mac Home Active Wedding Album renders photo cleanly', async ({
  browser,
  request
}) => {
  // 1. Create a fresh wedding event (simulating this wedding's active site)
  const createRes = await request.post('/api/events', {
    data: {
      name: 'Mac Sync QA Wedding',
      couple_names: 'Kabir & Meera',
      event_date: '2026-12-25',
      guest_count_expected: 200,
      price_per_guest: 25,
      test_mode: true
    }
  });
  expect(createRes.status()).toBe(201);
  const created = await createRes.json();
  const slug: string = created.event.slug;
  const guestToken: string = created.guest_token;

  // 2. Upload a photo from a Mobile guest (in default Private / collecting mode)
  const mobileCtx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
    hasTouch: true,
    isMobile: true
  });
  const uploadRes = await mobileCtx.request.post(`/api/events/${slug}/upload`, {
    headers: {
      'Content-Type': 'image/jpeg',
      'X-Guest-Token': guestToken,
      'X-Client-Id': `p12_mobile_up_${Date.now()}`,
      'X-Uploader-Name': encodeURIComponent('Sujata'),
      'X-Photo-Source': 'camera',
      'X-Photo-Width': '1080',
      'X-Photo-Height': '1350',
      'X-Blur-Score': '210',
      'X-Captured-At': new Date().toISOString(),
      'X-Photo-Moment': 'Reception'
    },
    data: TINY_JPEG_BUF
  });
  expect(uploadRes.status()).toBe(201);
  const uploaded = await uploadRes.json();
  const photoId: string = uploaded.photo.id;
  await mobileCtx.close();

  // 3. Open Mac Desktop browser (1280x800 macOS UA)
  const macCtx = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    userAgent:
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
    hasTouch: false,
    isMobile: false
  });
  const macPage = await macCtx.newPage();

  // Verify "Couple Admin" link exists in Home footer and opens /couple
  await macPage.goto('/');
  const footerCoupleLink = macPage.getByTestId('footer-couple-studio-link');
  await expect(footerCoupleLink).toBeVisible();
  await expect(footerCoupleLink).toContainText(/Couple Admin/i);
  await footerCoupleLink.click();
  await expect(macPage).toHaveURL(/\/couple$/);

  // Unlock Couple Admin with 676767
  await macPage.getByTestId('admin-key-input').fill('676767');
  await macPage.getByTestId('admin-unlock-btn').click();
  await expect(macPage.getByTestId('couple-studio-title')).toBeVisible();

  // Verify uploaded photo is IMMEDIATELY visible inside /couple with naturalWidth > 0 (cookie auth!)
  const adminPhotosGrid = macPage.getByTestId('couple-admin-photos-grid');
  await expect(adminPhotosGrid).toBeVisible();
  const adminPhotoImg = adminPhotosGrid.locator(`img[src*="/api/photos/${photoId}/file"]`).first();
  await expect(adminPhotoImg).toBeVisible();
  await expect
    .poll(async () =>
      adminPhotoImg.evaluate((el) => {
        const img = el as HTMLImageElement;
        return img.complete && img.naturalWidth > 0;
      })
    )
    .toBe(true);

  // Click "Publish All Photos Live" button
  const publishAllBtn = macPage.getByTestId('admin-publish-all-btn');
  await expect(publishAllBtn).toBeVisible();
  await publishAllBtn.click();
  await expect(macPage.getByTestId('couple-toast-banner')).toBeVisible({ timeout: 10000 });

  // Open "/" on Mac -> verify Active Wedding card appears -> click Open Wedding Album -> photo renders cleanly!
  await macPage.goto('/');
  const activeCard = macPage.getByTestId('active-wedding-card');
  await expect(activeCard).toBeVisible();
  await expect(activeCard).toContainText('Kabir & Meera');

  await macPage.getByTestId('join-active-album-btn').click();
  await macPage.getByTestId('album-box-full').click();
  await expect(macPage.getByTestId('guest-gallery-grid')).toBeVisible();

  const galleryPhotoImg = macPage
    .getByTestId(`guest-photo-card-${photoId}`)
    .locator('img');
  await expect(galleryPhotoImg).toBeVisible();
  await expect
    .poll(async () =>
      galleryPhotoImg.evaluate((el) => {
        const img = el as HTMLImageElement;
        return img.complete && img.naturalWidth > 0;
      })
    )
    .toBe(true);

  // Verify Couple Admin footer link is present on Gallery page too
  await expect(macPage.getByTestId('footer-couple-admin-link')).toBeVisible();

  await macCtx.close();
});

test('Flagship v2 Home Screen icon returns 200 image/png + GuestInstallPage shows Add to Home Screen & fast camera launch', async ({
  page,
  request
}) => {
  // 1. Verify /icons/icon-512.png?v=2 returns 200 image/png
  const iconRes = await request.get('/icons/icon-512.png?v=2');
  expect(iconRes.status()).toBe(200);
  expect(iconRes.headers()['content-type']).toContain('image/png');
  expect((await iconRes.body()).byteLength).toBeGreaterThan(5_000);

  // 2. Create event & visit GuestInstallPage on mobile
  const createRes = await request.post('/api/events', {
    data: {
      name: 'Fast PWA QA Wedding',
      couple_names: 'Niraj & Shreya',
      event_date: '2026-12-26',
      guest_count_expected: 120,
      price_per_guest: 25,
      test_mode: true
    }
  });
  expect(createRes.status()).toBe(201);
  const created = await createRes.json();

  await page.goto(`/w/${created.event.slug}?t=${encodeURIComponent(created.guest_token)}`);
  await expect(page.getByTestId('install-title')).toBeVisible();
  await expect(page.getByTestId('install-app-btn')).toBeVisible();
  await expect(page.getByTestId('footer-couple-admin-link')).toBeVisible();

  // Clicking Start Taking Photos opens the camera screen immediately
  await page.getByTestId('guest-name-input').fill('Prakash');
  await page.getByTestId('continue-camera-btn').click();
  await expect(page.getByTestId('shutter-btn')).toBeVisible({ timeout: 5000 });
});
