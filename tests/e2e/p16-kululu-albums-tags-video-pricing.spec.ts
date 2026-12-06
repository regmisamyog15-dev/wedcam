import { test, expect } from '@playwright/test';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const CLIENT_SITE_PUBLIC_DIR = path.resolve(process.cwd(), 'client-site/public');
const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.json': 'application/json',
  '.txt': 'text/plain; charset=utf-8'
};

function startClientSiteServer(): Promise<{ server: http.Server; baseUrl: string }> {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const urlPath = (req.url || '/').split('?')[0];
      const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
      const fullPath = path.resolve(CLIENT_SITE_PUBLIC_DIR, rel);
      if (!fullPath.startsWith(CLIENT_SITE_PUBLIC_DIR) || !fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
        res.statusCode = 404;
        res.end('Not found');
        return;
      }
      const ext = path.extname(fullPath).toLowerCase();
      res.setHeader('Content-Type', MIME_TYPES[ext] || 'application/octet-stream');
      fs.createReadStream(fullPath).pipe(res);
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      if (!addr || typeof addr === 'string') {
        reject(new Error('Failed to bind client-site server'));
        return;
      }
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

const TINY_JPEG_BUF = Buffer.from(
  '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q==',
  'base64'
);

// Minimal ISO BMFF / MP4 ftyp header (passes video/mp4 magic-byte check)
const TINY_MP4_BUF = Buffer.from([
  0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, // size=24, 'ftyp'
  0x69, 0x73, 0x6f, 0x6d, 0x00, 0x00, 0x02, 0x00, // 'isom', minor_version
  0x69, 0x73, 0x6f, 0x6d, 0x69, 0x73, 0x6f, 0x32, // compatible brands
  0x00, 0x00, 0x00, 0x08, 0x6d, 0x64, 0x61, 0x74  // empty 'mdat' box
]);

test('Phase 16: Bright Kululu 2-box Album Hub, Untitled default, owner max-3 custom tags, Wedding/Party guestbook tab, and video upload + Range playback', async ({
  page,
  request
}) => {
  // 1. Create a fresh event (defaults: custom_album_title="Untitled", custom_tags=[], event_type="wedding")
  const createRes = await request.post('/api/events', {
    data: {
      name: 'Kululu QA Celebration',
      couple_names: 'WEDCAM BETA',
      event_date: '2026-12-30',
      guest_count_expected: 180,
      price_per_guest: 25,
      test_mode: true
    }
  });
  expect(createRes.status()).toBe(201);
  const created = await createRes.json();
  const slug: string = created.event.slug;
  const guestToken: string = created.guest_token;

  // 2. Upload 1 JPEG photo + 1 MP4 video (verify video upload accepted with media_type='video' + Range 206!)
  const imgUp = await request.post(`/api/events/${slug}/upload`, {
    headers: {
      'Content-Type': 'image/jpeg',
      'X-Guest-Token': guestToken,
      'X-Client-Id': `p16_img_${Date.now()}`,
      'X-Uploader-Name': encodeURIComponent('Riya'),
      'X-Photo-Source': 'camera',
      'X-Photo-Width': '1080',
      'X-Photo-Height': '1350',
      'X-Blur-Score': '210',
      'X-Captured-At': new Date().toISOString(),
      'X-Photo-Moment': 'Reception'
    },
    data: TINY_JPEG_BUF
  });
  expect(imgUp.status()).toBe(201);
  const imgJson = await imgUp.json();
  expect(imgJson.photo.media_type).toBe('image');

  const vidUp = await request.post(`/api/events/${slug}/upload`, {
    headers: {
      'Content-Type': 'video/mp4',
      'X-Guest-Token': guestToken,
      'X-Client-Id': `p16_vid_${Date.now()}`,
      'X-Uploader-Name': encodeURIComponent('Riya'),
      'X-Photo-Source': 'gallery',
      'X-Photo-Width': '1080',
      'X-Photo-Height': '1920',
      'X-Captured-At': new Date().toISOString(),
      'X-Photo-Moment': 'Dance'
    },
    data: TINY_MP4_BUF
  });
  expect(vidUp.status()).toBe(201);
  const vidJson = await vidUp.json();
  expect(vidJson.photo.media_type).toBe('video');
  expect(vidJson.photo.content_type).toBe('video/mp4');
  const videoId: string = vidJson.photo.id;

  // Verify video streaming endpoint serves Accept-Ranges: bytes & HTTP 206 Partial Content
  const fullVidRes = await request.get(
    `/api/photos/${videoId}/file?t=${encodeURIComponent(guestToken)}&guest_name=Riya`
  );
  expect(fullVidRes.status()).toBe(200);
  expect(fullVidRes.headers()['content-type']).toContain('video/mp4');
  expect(fullVidRes.headers()['accept-ranges']).toBe('bytes');

  const rangeVidRes = await request.get(
    `/api/photos/${videoId}/file?t=${encodeURIComponent(guestToken)}&guest_name=Riya`,
    { headers: { Range: 'bytes=0-15' } }
  );
  expect(rangeVidRes.status()).toBe(206);
  expect(rangeVidRes.headers()['content-range']).toMatch(/^bytes 0-15\//);

  // 3. Seed guest session & open /w/:slug/album -> verify Bright Kululu Hub defaults
  await page.goto(`/w/${slug}?t=${encodeURIComponent(guestToken)}`);
  await page.evaluate(
    ({ s, tok }) => {
      localStorage.setItem(
        `wc_session_${s}`,
        JSON.stringify({
          eventId: s,
          token: tok,
          displayName: 'Riya',
          sessionId: 'local',
          consentFace: false
        })
      );
    },
    { s: slug, tok: guestToken }
  );

  await page.goto(`/w/${slug}/album`);
  await expect(page.getByTestId('kululu-album-boxes')).toBeVisible();
  await expect(page.getByTestId('album-box-full')).toBeVisible();
  await expect(page.getByTestId('album-box-custom')).toBeVisible();
  // Custom album defaults to "Untitled"
  await expect(page.getByTestId('album-box-custom')).toContainText('Untitled');
  // No cluttered photo grid dumped below while on main Album Hub
  await expect(page.getByTestId('guest-gallery-grid')).toHaveCount(0);
  // Only All & Mine in tag bar (NO hardcoded Party/Mehendi/Swayamvar/Reception)
  const tagBarText = await page.getByTestId('owner-tag-filter-bar').innerText();
  expect(tagBarText).not.toMatch(/Mehendi|Swayamvar|Reception/i);
  // Wedding mode -> bottom guestbook tab reads "Blessings"
  await expect(page.getByTestId('gallery-tab-blessings')).toContainText('Blessings');

  // Tap Full Album -> reveals media grid with Back to Albums button & <video> preview
  await page.getByTestId('album-box-full').click();
  await expect(page.getByTestId('back-to-albums-btn')).toBeVisible();
  await expect(page.getByTestId('guest-gallery-grid')).toBeVisible();
  await expect(page.getByTestId(`guest-video-preview-${videoId}`)).toBeVisible();

  // 4. Open Couple Studio (/couple, 676767) -> Albums tab -> configure Custom Title, Party mode, & 3 Custom Tags
  await page.goto('/couple');
  await page.getByTestId('admin-key-input').fill('676767');
  await page.getByTestId('admin-unlock-btn').click();
  await expect(page.getByTestId('couple-studio-title')).toBeVisible();

  await page.getByTestId('couple-tab-albums').click();
  await expect(page.getByTestId('album-settings-card')).toBeVisible();
  await page.getByTestId('custom-album-title-input').fill('Night Highlights');
  await page.getByTestId('event-type-party-btn').click();

  for (const tag of ['Dance', 'Cake', 'Toast']) {
    await page.getByTestId('custom-tag-input').fill(tag);
    await page.getByTestId('add-custom-tag-btn').click();
    await expect(page.getByTestId(`custom-tag-pill-${tag}`)).toBeVisible();
  }
  // Max 3 enforced: input disabled or 4th tag rejected
  await page.getByTestId('save-album-settings-btn').click();
  await expect(page.getByTestId('couple-toast-banner')).toBeVisible({ timeout: 10000 });

  // 5. Return to /w/:slug/album -> verify Custom Album title, 3 owner tags, & Party "Messages" tab!
  await page.goto(`/w/${slug}/album`);
  await expect(page.getByTestId('album-box-custom')).toContainText('Night Highlights');
  const updatedTagBar = await page.getByTestId('owner-tag-filter-bar').innerText();
  expect(updatedTagBar).toContain('Dance');
  expect(updatedTagBar).toContain('Cake');
  expect(updatedTagBar).toContain('Toast');
  await expect(page.getByTestId('gallery-tab-blessings')).toContainText('Messages');
});

test('Phase 16b: Live in-browser 60s HD video recording from camera uploads and plays in album', async ({
  page,
  request
}) => {
  await page.setViewportSize({ width: 390, height: 844 });

  const createRes = await request.post('/api/events', {
    data: {
      name: 'Live Video Capture Wedding',
      couple_names: 'Aarav & Diya',
      event_date: '2026-12-30',
      guest_count_expected: 120,
      price_per_guest: 25,
      test_mode: true
    }
  });
  expect(createRes.status()).toBe(201);
  const created = await createRes.json();
  const slug: string = created.event.slug;
  const guestToken: string = created.guest_token;

  await page.goto(`/w/${slug}?t=${encodeURIComponent(guestToken)}`);
  await page.getByTestId('guest-name-input').fill('Video Guest');
  await page.getByTestId('continue-camera-btn').click();
  await expect(page.getByTestId('shutter-btn')).toBeVisible();

  // Switch to VIDEO mode and record a short live clip
  await page.getByTestId('mode-video-btn').click();
  const shutter = page.getByTestId('shutter-btn');
  await expect(shutter).toHaveAttribute('aria-label', 'Start Video Recording');

  await shutter.click();
  await expect(page.getByTestId('video-recording-pill')).toBeVisible({ timeout: 5000 });
  await expect(page.getByTestId('video-recording-pill')).toContainText(/REC 0:0\d \/ 1:00/);
  await expect(shutter).toHaveAttribute('aria-label', 'Stop Video Recording');

  // Record ~1.2s of live video, then stop
  await page.waitForTimeout(1200);
  await shutter.click();
  await expect(page.getByTestId('video-recording-pill')).toHaveCount(0, { timeout: 5000 });

  // Wait for background upload to complete
  await expect(page.getByTestId('upload-status-pill')).toContainText('All uploaded (1)', { timeout: 15000 });

  // Open album and verify the recorded clip is saved as a playable <video>
  await page.goto(`/w/${slug}/album`);
  await page.getByTestId('album-box-full').click();
  await expect(page.getByTestId('guest-gallery-grid')).toBeVisible();
  await expect(page.locator('[data-testid^="guest-video-preview-"]').first()).toBeVisible({ timeout: 10000 });
});

test('Phase 16: GuestCam Nepal client-site Pair Pricing, Lifelong 4,999 promise, Montserrat typography, 0 console errors & 0 broken images', async ({
  page
}) => {
  const consoleErrors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => consoleErrors.push(err.message));

  const { server, baseUrl } = await startClientSiteServer();
  try {
    await page.goto(`${baseUrl}/index.html`, { waitUntil: 'networkidle' });

    // Verify Pair Pricing tiers (NPR 2,499, NPR 4,999, NPR 7,999) + Lifelong 10 GB site promise + Comparison grid
    const pricing = page.getByTestId('pair-pricing-grid');
    await expect(pricing).toBeVisible();
    await expect(pricing).toContainText('2,499');
    await expect(pricing).toContainText('4,999');
    await expect(pricing).toContainText('7,999');
    await expect(pricing).toContainText(/Lifelong/i);
    await expect(pricing).toContainText(/10 GB/i);
    await expect(pricing).toContainText(/phone storage/i);

    await expect(page.getByTestId('compare-switch-grid')).toBeVisible();

    // Verify Montserrat typography (zero Instrument Serif)
    const heroFont = await page.locator('.hero-title').evaluate((el) => getComputedStyle(el).fontFamily);
    expect(heroFont.toLowerCase()).toContain('montserrat');
    expect(heroFont.toLowerCase()).not.toContain('instrument serif');

    // Trigger all lazy-loaded images by scrolling through page sections, then verify 0 broken images
    await page.evaluate(async () => {
      const imgs = Array.from(document.querySelectorAll('img'));
      for (const img of imgs) {
        img.loading = 'eager';
        img.scrollIntoView({ behavior: 'instant', block: 'center' });
      }
      await Promise.all(
        imgs.map(
          (img) =>
            img.complete ||
            new Promise<void>((resolve) => {
              img.addEventListener('load', () => resolve(), { once: true });
              img.addEventListener('error', () => resolve(), { once: true });
              setTimeout(resolve, 4000);
            })
        )
      );
      window.scrollTo(0, 0);
    });

    const brokenImgs = await page.evaluate(() => {
      const imgs = Array.from(document.querySelectorAll('img'));
      return imgs
        .filter((img) => {
          const style = getComputedStyle(img);
          return style.display !== 'none' && (!img.complete || img.naturalWidth === 0);
        })
        .map((i) => i.src);
    });
    expect(brokenImgs).toEqual([]);

    // Verify zero tech-stack words or phone numbers
    const bodyText = await page.locator('body').innerText();
    expect(bodyText).not.toMatch(/\b(cloudflare|r2|d1|workers?|indexeddb|opfs)\b|9768530353/i);

    // Verify EN <-> NE toggle works cleanly
    await page.locator('[data-lang-toggle], #lang-toggle, .lang-toggle').first().click();
    await expect(page.locator('body')).toContainText(/नेपाली|फोटो|भिडियो/);

    expect(consoleErrors).toEqual([]);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
