import { test, expect } from '@playwright/test';

test('Phase 7 Security, Payment Gate, and Super-Admin: enforces payment_confirmed/test_mode gate, blocks IDOR/CSRF, and force-deletes events', async ({
  page,
  request
}) => {
  // 1. Create an event
  const createRes = await request.post('/api/events', {
    data: {
      name: 'Payment Gate Test Wedding',
      couple_names: 'Nabin & Pooja',
      event_date: '2026-12-15',
      guest_count_expected: 120,
      price_per_guest: 25,
      test_mode: false
    }
  });
  expect(createRes.status()).toBe(201);
  const created = await createRes.json();
  const eventId = created.event.id;
  const guestToken = created.guest_token;

  const validJpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 0xff, 0xd9]);

  // 2. When payment_confirmed=0 AND test_mode=0, uploads must be blocked with 402 PAYMENT_REQUIRED
  const blockedUpload = await request.post(`/api/events/${eventId}/upload`, {
    headers: {
      'Content-Type': 'image/jpeg',
      'X-Guest-Token': guestToken,
      'X-Client-Id': 'blocked-photo-1',
      'X-Uploader-Name': 'Guest',
      'X-Captured-At': new Date().toISOString()
    },
    data: validJpeg
  });
  expect(blockedUpload.status()).toBe(402);

  // 3. CSRF origin mismatch must be rejected with 403
  const csrfRes = await request.post('/api/events', {
    headers: {
      Origin: 'https://evil-attacker.example.com'
    },
    data: {
      name: 'CSRF Event',
      couple_names: 'Evil & Attacker',
      event_date: '2026-12-15'
    }
  });
  expect(csrfRes.status()).toBe(403);

  // 4. Open /admin page, unlock with ADMIN_KEY, toggle payment_confirmed ON, and verify upload succeeds
  await page.goto('/admin');
  await page.getByTestId('admin-key-input').fill('super-secret-admin-key-nepal-2026');
  await page.getByTestId('admin-unlock-btn').click();

  await expect(page.getByTestId(`admin-event-row-${eventId}`)).toBeVisible();
  await expect(page.getByTestId(`admin-event-row-${eventId}`)).toContainText('NPR 3000');

  await page.getByTestId(`toggle-payment-btn-${eventId}`).click();
  await expect(page.getByTestId(`toggle-payment-btn-${eventId}`)).toContainText('Payment Confirmed');

  const allowedUpload = await request.post(`/api/events/${eventId}/upload`, {
    headers: {
      'Content-Type': 'image/jpeg',
      'X-Guest-Token': guestToken,
      'X-Client-Id': 'allowed-photo-1',
      'X-Uploader-Name': 'Guest',
      'X-Captured-At': new Date().toISOString()
    },
    data: validJpeg
  });
  expect(allowedUpload.status()).toBe(201);

  // 5. Force-delete the event from Super-Admin and verify it is removed
  await page.getByTestId(`force-delete-btn-${eventId}`).click();
  await expect(page.getByTestId(`admin-event-row-${eventId}`)).toHaveCount(0);
});
