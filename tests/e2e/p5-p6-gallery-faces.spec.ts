import { test, expect } from '@playwright/test';

test('Phase 5 & 6 Guest Gallery + Face Search: isolates guest photos before publish, shows full gallery after publish, and matches faces in My Photos & Family profiles', async ({
  page,
  request
}) => {
  await page.goto('/');
  await page.click('button[type="submit"]');
  await expect(page.getByTestId('event-created-card')).toBeVisible();

  const ownerUrlText = (await page.getByTestId('owner-url').textContent()) || '';
  const ownerUrl = new URL(ownerUrlText.trim());
  const eventId = ownerUrl.pathname.match(/\/[ew]\/([^/?#]+)/)?.[1];
  const ownerKey = ownerUrl.searchParams.get('key') || '';

  const ownerRes = await request.get(`/api/events/${eventId}/owner`, {
    headers: { 'X-Owner-Key': ownerKey }
  });
  const ownerData = await ownerRes.json();
  const baseToken = ownerData.guest_token;

  const validJpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 0xff, 0xd9]);

  // Upload Photo A by "Anिल" and Photo B by "Deepa"
  const resA = await request.post(`/api/events/${eventId}/upload`, {
    headers: {
      'Content-Type': 'image/jpeg',
      'X-Guest-Token': baseToken,
      'X-Client-Id': 'anil-photo-1',
      'X-Uploader-Name': 'Anil',
      'X-Blur-Score': '210',
      'X-Captured-At': new Date().toISOString()
    },
    data: validJpeg
  });
  const photoA = (await resA.json()).photo;

  const resB = await request.post(`/api/events/${eventId}/upload`, {
    headers: {
      'Content-Type': 'image/jpeg',
      'X-Guest-Token': baseToken,
      'X-Client-Id': 'deepa-photo-1',
      'X-Uploader-Name': 'Deepa',
      'X-Blur-Score': '220',
      'X-Captured-At': new Date().toISOString()
    },
    data: validJpeg
  });
  const photoB = (await resB.json()).photo;

  // Store 128-d int8 face embedding on Photo A
  const embA = Array.from({ length: 128 }, (_, i) => (i % 2 === 0 ? 45 : -30));
  const faceSaveRes = await request.post(`/api/events/${eventId}/faces`, {
    headers: {
      'Content-Type': 'application/json',
      'X-Guest-Token': baseToken
    },
    data: {
      photo_id: photoA.id,
      faces: [{ embedding: embA, box: { x: 0.1, y: 0.1, width: 0.5, height: 0.5 } }]
    }
  });
  expect(faceSaveRes.status()).toBe(201);

  // 1. Before publish ('collecting'), guest Anil only sees his own photo (Photo A), NOT Deepa's (Photo B)
  const anilSessionRes = await request.post(`/api/events/${eventId}/session`, {
    data: { display_name: 'Anil', token: baseToken, consent_face: false }
  });
  const anilToken = (await anilSessionRes.json()).install_token;

  await page.goto(`/e/${eventId}/gallery?t=${encodeURIComponent(anilToken)}`);
  await expect(page.getByTestId('collecting-state-banner')).toBeVisible();
  await expect(page.getByTestId(`guest-photo-card-${photoA.id}`)).toBeVisible();
  await expect(page.getByTestId('instagram-stories-strip')).toBeVisible();
  await page.getByTestId('my-story-ring-btn').click();
  await expect(page.getByTestId('instant-story-viewer')).toBeVisible();
  await expect(page.getByTestId('story-upload-status')).toContainText('Uploaded');
  await page.getByTestId('close-story-btn').click();
  await expect(page.getByTestId(`guest-photo-card-${photoB.id}`)).toHaveCount(0);

  // 2. Owner publishes gallery and approves all pending photos
  await request.patch(`/api/events/${eventId}/owner`, {
    headers: { 'X-Owner-Key': ownerKey, 'Content-Type': 'application/json' },
    data: { action: 'settings', gallery_state: 'published', approve_all_pending: true }
  });

  await page.reload();
  await expect(page.getByTestId(`guest-photo-card-${photoA.id}`)).toBeVisible();
  await expect(page.getByTestId(`guest-photo-card-${photoB.id}`)).toBeVisible();

  // 3. Open Full-Screen Viewer and tag face as "Mom" into Family & Friends
  await page.getByTestId(`guest-photo-card-${photoA.id}`).click();
  await expect(page.getByTestId('fullscreen-photo-viewer')).toBeVisible();

  // First grant face consent on My Photos tab
  await page.getByTestId('close-viewer-btn').click();
  await page.getByTestId('gallery-tab-my').click();
  await expect(page.getByTestId('face-consent-card')).toBeVisible();
  await page.getByTestId('accept-face-consent-btn').click();
  await expect(page.getByTestId('my-photos-controls')).toBeVisible();

  // Go back to Main Gallery, open Photo A in viewer, and tag face as "Mom"
  await page.getByTestId('gallery-tab-main').click();
  await page.getByTestId(`guest-photo-card-${photoA.id}`).click();
  await page.getByTestId('tag-face-in-photo-btn').click();

  // Should switch to Family & Friends tab with "Mom" profile chip and match Photo A!
  await expect(page.getByTestId('family-chip-Mom')).toBeVisible();
  await expect(page.getByTestId(`guest-photo-card-${photoA.id}`)).toBeVisible();

  // 4. Test Heart reaction on Photo A and Digital Guestbook Blessings tab
  await page.getByTestId('gallery-tab-main').click();
  await page.getByTestId(`heart-btn-${photoA.id}`).click();
  await expect(page.getByTestId(`heart-btn-${photoA.id}`)).toContainText('1');

  await page.getByTestId('gallery-tab-blessings').click();
  await expect(page.getByTestId('guestbook-section')).toBeVisible();
  await page.getByTestId('guestbook-message-input').fill('Wishing you both a lifetime of love and joy!');
  await page.getByTestId('guestbook-submit-btn').click();
  await expect(page.getByTestId('guestbook-notes-list')).toContainText('Wishing you both a lifetime of love and joy!');

  // 5. Test Live Venue Projector Wall (/e/:id/live)
  await page.getByTestId('open-live-wall-btn').click();
  await expect(page.getByTestId('live-projector-wall')).toBeVisible();

  // 6. Test per-photo guest deletion & IDOR protection (Anil can delete Photo A, cannot delete Deepa's Photo B)
  await page.goto(`/e/${eventId}/gallery?t=${encodeURIComponent(anilToken)}`);
  await expect(page.getByTestId(`delete-photo-btn-${photoA.id}`)).toBeVisible();
  await expect(page.getByTestId(`delete-photo-btn-${photoB.id}`)).toHaveCount(0);

  // Server-side IDOR check: Anil trying to delete Deepa's photo directly returns 403
  const idorDeleteRes = await request.delete(`/api/events/${eventId}/photos`, {
    headers: { 'Content-Type': 'application/json', 'X-Guest-Token': anilToken },
    data: { photo_id: photoB.id }
  });
  expect(idorDeleteRes.status()).toBe(403);

  // Anil deletes his own Photo A via card button -> confirmation pill -> Photo A disappears
  await page.getByTestId(`delete-photo-btn-${photoA.id}`).click();
  await page.getByTestId(`confirm-delete-photo-${photoA.id}`).click();
  await expect(page.getByTestId(`guest-photo-card-${photoA.id}`)).toHaveCount(0);
  await expect(page.getByTestId(`guest-photo-card-${photoB.id}`)).toBeVisible();
});
