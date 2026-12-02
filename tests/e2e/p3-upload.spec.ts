import { test, expect } from '@playwright/test';

test('Phase 3 Upload Engine: auto-uploads Tier 1, enforces idempotency on duplicate client_id, and syncs Tier 2 HD originals', async ({
  page,
  request
}) => {
  await page.goto('/');
  await page.click('button[type="submit"]');
  await expect(page.getByTestId('event-created-card')).toBeVisible();
  await page.getByTestId('open-guest-flow-btn').click();

  await page.getByTestId('guest-name-input').fill('Binod Adhikari');
  await page.getByTestId('continue-camera-btn').click();

  await expect(page.getByTestId('shutter-btn')).toBeVisible();
  await page.getByTestId('shutter-btn').click();

  // Wait for auto-upload to complete
  await expect(page.getByTestId('upload-status-pill')).toContainText('All uploaded (1)', {
    timeout: 15000
  });

  // Open the Send HD sheet from the upload status pill and upload Tier 2 HD original
  await page.getByTestId('upload-status-pill').click();
  await expect(page.getByTestId('send-hd-sheet')).toBeVisible();
  await expect(page.getByTestId('hd-pending-summary')).toContainText('1 photos');

  await page.getByTestId('trigger-send-hd-btn').click();
  await expect(page.getByTestId('hd-pending-summary')).toContainText('0 photos', {
    timeout: 10000
  });

  // Verify idempotency directly against /api/events/:id/upload with same client_id
  const eventId = page.url().match(/\/[ew]\/([^/?#]+)/)?.[1];
  expect(eventId).toBeTruthy();

  const storedSession = await page.evaluate((id) => {
    const raw = localStorage.getItem(`wc_session_${id}`);
    return raw ? JSON.parse(raw) : null;
  }, eventId);

  const validJpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 0xff, 0xd9]);
  const clientId = 'idempotent-test-client-id-001';

  const res1 = await request.post(`/api/events/${eventId}/upload`, {
    headers: {
      'Content-Type': 'image/jpeg',
      'X-Guest-Token': storedSession.token,
      'X-Client-Id': clientId,
      'X-Uploader-Name': 'Binod Adhikari',
      'X-Captured-At': new Date().toISOString()
    },
    data: validJpeg
  });
  expect(res1.status()).toBe(201);
  const body1 = await res1.json();
  expect(body1.duplicate).toBe(false);

  // Second request with identical (event_id, client_id) must be idempotent and return duplicate: true
  const res2 = await request.post(`/api/events/${eventId}/upload`, {
    headers: {
      'Content-Type': 'image/jpeg',
      'X-Guest-Token': storedSession.token,
      'X-Client-Id': clientId,
      'X-Uploader-Name': 'Binod Adhikari',
      'X-Captured-At': new Date().toISOString()
    },
    data: validJpeg
  });
  expect(res2.status()).toBe(200);
  const body2 = await res2.json();
  expect(body2.duplicate).toBe(true);
  expect(body2.photo.id).toBe(body1.photo.id);

  // Verify non-image magic bytes are rejected with 415
  const badRes = await request.post(`/api/events/${eventId}/upload`, {
    headers: {
      'Content-Type': 'image/jpeg',
      'X-Guest-Token': storedSession.token,
      'X-Client-Id': 'malicious-client-id',
      'X-Uploader-Name': 'Binod Adhikari',
      'X-Captured-At': new Date().toISOString()
    },
    data: Buffer.from('<!DOCTYPE html><script>alert(1)</script>')
  });
  expect(badRes.status()).toBe(415);
});
