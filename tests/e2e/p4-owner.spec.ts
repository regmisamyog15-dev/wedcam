import { test, expect } from '@playwright/test';

test('Phase 4 Owner Dashboard: authenticates via private key, filters blurry photos into Rejected tab, restores, curates, and publishes', async ({
  page,
  request
}) => {
  await page.goto('/');
  await page.click('button[type="submit"]');
  await expect(page.getByTestId('event-created-card')).toBeVisible();

  const ownerUrlText = (await page.getByTestId('owner-url').textContent()) || '';
  const ownerPath = new URL(ownerUrlText.trim()).pathname + new URL(ownerUrlText.trim()).search;
  const eventId = ownerPath.match(/\/[ew]\/([^/?#]+)/)?.[1];

  // Authenticate owner in browser -> sets HttpOnly cookie & strips ?key=
  await page.goto(ownerPath);
  await expect(page.getByTestId('owner-dashboard-title')).toBeVisible();
  expect(page.url()).not.toContain('key=');
  await expect(page.getByTestId('gallery-state-badge')).toHaveText('collecting');

  // Upload one sharp photo (blurScore=180) and one blurry photo (blurScore=12) via API
  const evRes = await request.get(`/api/events/${eventId}/owner`, {
    headers: {
      'X-Owner-Key': new URL(ownerUrlText.trim()).searchParams.get('key') || ''
    }
  });
  const evData = await evRes.json();
  const token = evData.guest_token;

  const validJpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 0xff, 0xd9]);

  // Sharp photo -> goes to Pending
  await request.post(`/api/events/${eventId}/upload`, {
    headers: {
      'Content-Type': 'image/jpeg',
      'X-Guest-Token': token,
      'X-Client-Id': 'sharp-photo-1',
      'X-Uploader-Name': 'Suman KC',
      'X-Blur-Score': '180',
      'X-Captured-At': new Date().toISOString()
    },
    data: validJpeg
  });

  // Blurry photo -> goes to Rejected Blur
  const blurRes = await request.post(`/api/events/${eventId}/upload`, {
    headers: {
      'Content-Type': 'image/jpeg',
      'X-Guest-Token': token,
      'X-Client-Id': 'blurry-photo-1',
      'X-Uploader-Name': 'Suman KC',
      'X-Blur-Score': '12',
      'X-Captured-At': new Date().toISOString()
    },
    data: validJpeg
  });
  const blurPhotoId = (await blurRes.json()).photo.id;

  await page.reload();
  await expect(page.getByTestId('tab-pending')).toContainText('Pending (1)');
  await expect(page.getByTestId('tab-rejected_blur')).toContainText('Rejected Blur (1)');

  // Open Rejected Blur tab and one-tap restore the blurry photo
  await page.getByTestId('tab-rejected_blur').click();
  await page.getByTestId(`restore-blur-btn-${blurPhotoId}`).click();
  await expect(page.getByTestId('tab-published')).toContainText('Published (1)');

  // Publish the gallery (approves remaining pending photos too)
  await page.getByTestId('publish-gallery-btn').click();
  await expect(page.getByTestId('gallery-state-badge')).toHaveText('published');
  await expect(page.getByTestId('tab-published')).toContainText('Published (2)');

  // Check Printable A4 QR Cards tab
  await page.getByTestId('tab-qr').click();
  await expect(page.getByTestId('printable-qr-section')).toBeVisible();
});
