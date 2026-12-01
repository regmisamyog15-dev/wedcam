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
