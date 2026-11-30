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
