import { test, expect } from '@playwright/test';

test('Phase 0 health check and root page render with strict security headers', async ({ page, request }) => {
  const res = await request.get('/api/health');
  expect(res.status()).toBe(200);
  const body = await res.json();
  expect(body.status).toBe('ok');
  expect(body.db).toBe(true);
  expect(res.headers()['referrer-policy']).toBe('no-referrer');
  expect(res.headers()['x-content-type-options']).toBe('nosniff');

  await page.goto('/');
  await expect(page.locator('h1')).toContainText('Every Guest Is a Photographer');
});

test('Phase 1 event creation, dynamic PWA manifest with signed install token, and bilingual iOS guide', async ({
  page,
  request
}) => {
  await page.goto('/');
  await page.fill('input[placeholder*="Aarav & Sita"]', 'Rohan & Maya');
  await page.click('button[type="submit"]');

  await expect(page.getByTestId('event-created-card')).toBeVisible();
  const ownerUrlText = await page.getByTestId('owner-url').textContent();
  expect(ownerUrlText).toMatch(/\/w\/rohan-maya[^/]*\/manage\?key=/);

  // Navigate to Guest QR Landing
  await page.getByTestId('open-guest-flow-btn').click();
  await expect(page.getByTestId('install-title')).toBeVisible();

  // Verify token was stripped from the visible URL after first load (history.replaceState)
  expect(page.url()).not.toContain('?t=');

  // Toggle language to Nepali and back to English
  await page.click('button[aria-label="Toggle language"]');
  await expect(page.getByTestId('install-title')).toContainText('विवाह क्यामेरा इन्स्टल गर्नुहोस्');
  await page.click('button[aria-label="Toggle language"]');
  await expect(page.getByTestId('install-title')).toContainText('Install Wedding Camera');

  // Enter guest name and click Install button to trigger session token + dynamic manifest update
  await page.getByTestId('guest-name-input').fill('Priya Gurung');
  await page.getByTestId('install-app-btn').click();

  await expect(page.getByTestId('ios-install-guide')).toBeVisible();

  // Check the dynamic manifest link now includes ?it=<signed_token>
  const manifestHref = await page.locator('link#dynamic-manifest').getAttribute('href');
  expect(manifestHref).toContain('/manifest.webmanifest?it=');

  // Fetch the dynamic manifest endpoint directly and validate PWA requirements
  const manifestRes = await request.get(manifestHref!);
  expect(manifestRes.status()).toBe(200);
  const manifest = await manifestRes.json();
  expect(manifest.name).toBe('Rohan & Maya Wedding Camera');
  expect(manifest.short_name.length).toBeLessThanOrEqual(12);
  expect(manifest.display).toBe('standalone');
  expect(manifest.orientation).toBe('portrait');
  expect(manifest.scope).toMatch(/^\/w\/rohan-maya[^/]*\/$/);
  expect(manifest.start_url).toContain('/camera?it=');
  expect(manifest.icons.length).toBeGreaterThanOrEqual(3);
});
