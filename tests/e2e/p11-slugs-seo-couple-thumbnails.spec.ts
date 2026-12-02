import { test, expect } from '@playwright/test';

const TINY_JPEG_BUF = Buffer.from(
  '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q==',
  'base64'
);

const INFRA_LEAK_REGEX =
  /\b(cloudflare|r2|d1|workers?|free[- ]?tier|cost[- ]?free|zero[- ]?cost|opfs|indexeddb)\b|\$0\b/i;

const FORBIDDEN_COPY_REGEX =
  /\b(cloudflare|r2|d1|workers?|free[- ]?tier|cost[- ]?free|zero[- ]?cost|opfs|indexeddb|aunties?|uncles?)\b|\$0\b|आन्टी|अंकल/i;

test('Wave 2 Sharp Slug URLs (/w/:slug/...) + backwards-compatible /e/:id/... routes', async ({
  page,
  request
}) => {
  const createRes = await request.post('/api/events', {
    data: {
      name: 'Kiran & Anisha Wedding',
      couple_names: 'Kiran & Anisha',
      event_date: '2026-12-18',
      guest_count_expected: 180,
      price_per_guest: 25,
      test_mode: true
    }
  });
  expect(createRes.status()).toBe(201);
  const created = await createRes.json();
  const eventId: string = created.event.id;
  const slug: string = created.event.slug;
  const guestToken: string = created.guest_token;
  const ownerKey: string = created.owner_key;

  expect(slug).toMatch(/^kiran-anisha/);
  expect(created.guest_url).toContain(`/w/${slug}?t=`);
  expect(created.owner_url).toContain(`/w/${slug}/manage?key=`);

  // Upload 1 photo in Party moment using slug endpoint
  const up = await request.post(`/api/events/${slug}/upload`, {
    headers: {
      'Content-Type': 'image/jpeg',
      'X-Guest-Token': guestToken,
      'X-Client-Id': `p11_slug_photo_${Date.now()}`,
      'X-Uploader-Name': encodeURIComponent('Binita Didi'),
      'X-Photo-Source': 'camera',
      'X-Photo-Width': '1080',
      'X-Photo-Height': '1350',
      'X-Blur-Score': '210',
      'X-Captured-At': new Date().toISOString(),
      'X-Photo-Moment': 'Party'
    },
    data: TINY_JPEG_BUF
  });
  expect(up.status()).toBe(201);

  // 1. Sharp slug Guest Entry -> Camera -> Album -> Live -> Manage
  await page.goto(`/w/${slug}?t=${encodeURIComponent(guestToken)}`);
  await expect(page.getByTestId('install-title')).toBeVisible();
  await page.getByTestId('guest-name-input').fill('Binita Didi');
  await page.getByTestId('continue-camera-btn').click();
  await expect(page).toHaveURL(new RegExp(`/w/${slug}/camera`));
  await expect(page.getByTestId('shutter-btn')).toBeVisible();

  await page.goto(`/w/${slug}/album`);
  await expect(page.getByTestId('guest-gallery-grid')).toBeVisible();
  await expect(page.getByTestId('filter-moment-Party')).toBeVisible();

  await page.goto(`/w/${slug}/live`);
  await expect(page).toHaveURL(new RegExp(`/w/${slug}/live`));

  // 2. Backwards-compatible legacy /e/:id/... routes still work seamlessly & preserve permanent device lock
  await page.goto(`/e/${eventId}?t=${encodeURIComponent(guestToken)}`);
  await expect(page.getByTestId('install-title')).toBeVisible();
  await expect(page.getByTestId('device-locked-badge')).toBeVisible();
  await expect(page.getByTestId('guest-name-input')).toHaveValue('Binita Didi');
  await page.getByTestId('continue-camera-btn').click();
  await expect(page.getByTestId('shutter-btn')).toBeVisible();
  await page.goto(`/e/${eventId}/gallery`);
  await expect(page.getByTestId('guest-gallery-grid')).toBeVisible();

  // 3. Sharp slug Owner Manage Dashboard (/w/:slug/manage)
  await page.goto(`/w/${slug}/manage?key=${encodeURIComponent(ownerKey)}`);
  await expect(page).toHaveURL(new RegExp(`/w/${slug}/manage`));
  await expect(page.locator('body')).toContainText('Kiran & Anisha');
});

test('Wave 2 Nepal & Chitwan/Bharatpur SSR SEO Engine, Promo Banner, robots.txt & sitemap.xml', async ({
  page,
  request
}) => {
  // 1. Check /robots.txt and /sitemap.xml
  const robotsRes = await request.get('/robots.txt');
  expect(robotsRes.status()).toBe(200);
  const robotsText = await robotsRes.text();
  expect(robotsText).toContain('Disallow: /couple');
  expect(robotsText).toContain('Disallow: /admin');
  expect(robotsText).toContain('Sitemap: https://wedcam.pages.dev/sitemap.xml');

  const sitemapRes = await request.get('/sitemap.xml');
  expect(sitemapRes.status()).toBe(200);
  const sitemapText = await sitemapRes.text();
  expect(sitemapText).toContain('/party-palace-near-me');
  expect(sitemapText).toContain('/wedding-venues/chitwan');
  expect(sitemapText).toContain('/wedding-venues/bharatpur');
  expect(sitemapText).toContain('/wedding-photographers/chitwan');

  // 2. Verify raw SSR HTML meta + JSON-LD + zero infra leaks on all core SEO routes
  const seoRoutes = [
    { path: '/party-palace-near-me', titleMatch: /Party Palace Near Me.*Chitwan.*Bharatpur/i },
    { path: '/wedding-venues/chitwan', titleMatch: /Chitwan/i },
    { path: '/wedding-venues/bharatpur', titleMatch: /Bharatpur/i },
    { path: '/wedding-photographers/chitwan', titleMatch: /Wedding Photographer.*Chitwan/i }
  ];

  for (const r of seoRoutes) {
    const res = await request.get(r.path);
    expect(res.status()).toBe(200);
    const html = await res.text();
    expect(html).toMatch(/<title>[^<]+<\/title>/);
    const titleText = html.match(/<title>([^<]+)<\/title>/)?.[1] || '';
    expect(titleText).toMatch(r.titleMatch);
    expect(html).toContain('<meta name="description"');
    expect(html).toContain('application/ld+json');
    expect(html).not.toMatch(FORBIDDEN_COPY_REGEX);
  }

  // 3. Render SEO pages in browser and verify WedCam promo banner right after line 2 + WhatsApp 9768530353 + zero leaks
  for (const route of [
    '/party-palace-near-me',
    '/wedding-venues/chitwan',
    '/wedding-venues/bharatpur',
    '/wedding-photographers/chitwan'
  ]) {
    await page.goto(route);
    const promo = page.getByTestId('seo-wedcam-promo-banner');
    await expect(promo).toBeVisible();
    await expect(promo).toContainText('9768530353');
    const waLink = promo.locator('a[href^="https://wa.me/9779768530353"]');
    await expect(waLink.first()).toBeVisible();

    // Ensure zero Admin/Couple links in navbar
    await expect(page.getByTestId('site-navbar').locator('a[href="/admin"], a[href="/couple"]')).toHaveCount(0);

    const bodyText = await page.locator('body').innerText();
    expect(bodyText).not.toMatch(FORBIDDEN_COPY_REGEX);
  }

  // Verify real Chitwan/Bharatpur venues appear on /party-palace-near-me
  await page.goto('/party-palace-near-me');
  await expect(page.locator('body')).toContainText('Chitwan Midtown Resort');
  await expect(page.locator('body')).toContainText('Hotel Siraichuli');
});

test('Wave 2 Couple Studio (/couple, passcode 676767): 10 GB storage UI + Party & Party Palaces custom thumbnails', async ({
  page,
  request
}) => {
  // Seed a clean event for album thumbnail verification
  const createRes = await request.post('/api/events', {
    data: {
      name: 'Thumbnails QA Wedding',
      couple_names: 'Suman & Kriti',
      event_date: '2026-12-22',
      guest_count_expected: 220,
      price_per_guest: 25,
      test_mode: true
    }
  });
  expect(createRes.status()).toBe(201);
  const created = await createRes.json();
  const slug: string = created.event.slug;
  const guestToken: string = created.guest_token;

  // 1. Open /couple and unlock with couple passcode 676767
  await page.goto('/couple');
  await page.getByTestId('admin-key-input').fill('676767');
  await page.getByTestId('admin-unlock-btn').click();

  await expect(page.getByTestId('couple-studio-title')).toBeVisible();
  await page.getByTestId('couple-tab-albums').click();
  await expect(page.getByTestId('thumbnail-studio-card')).toBeVisible();
  const coupleBody = await page.locator('body').innerText();
  expect(coupleBody).toContain('10 GB');
  expect(coupleBody).not.toMatch(INFRA_LEAK_REGEX);

  // 2. Upload custom thumbnail for "Party" ceremony title
  await page.getByTestId('thumb-file-input-party').setInputFiles({
    name: 'party-cover.jpg',
    mimeType: 'image/jpeg',
    buffer: TINY_JPEG_BUF
  });
  await expect(page.getByTestId('thumb-card-party').locator('img')).toBeVisible();

  // 3. Switch to Venue & Directory group and upload custom thumbnail for "Party Palaces"
  await page.getByTestId('thumb-group-directory').click();
  await page.getByTestId('thumb-file-input-party-palaces').setInputFiles({
    name: 'party-palaces-cover.jpg',
    mimeType: 'image/jpeg',
    buffer: TINY_JPEG_BUF
  });
  await expect(page.getByTestId('thumb-card-party-palaces').locator('img')).toBeVisible();

  // 4. Verify "Party" thumbnail renders in /w/:slug/album
  await page.goto(`/w/${slug}?t=${encodeURIComponent(guestToken)}`);
  await page.goto(`/w/${slug}/album`);
  const partyThumbCard = page.getByTestId('ceremony-thumb-party');
  await expect(partyThumbCard).toBeVisible();
  await expect(partyThumbCard.locator('img')).toBeVisible();

  // 5. Verify "Party Palaces" thumbnail renders on /party-palace-near-me
  await page.goto('/party-palace-near-me');
  const seoThumbBanner = page.getByTestId('seo-custom-thumbnail-party-palaces');
  await expect(seoThumbBanner).toBeVisible();
  await expect
    .poll(async () =>
      seoThumbBanner.locator('img').evaluate((el) => {
        const img = el as HTMLImageElement;
        return img.complete && img.naturalWidth > 0;
      })
    )
    .toBe(true);

  // 6. Clean up uploaded test thumbnails so DB remains clean
  await request.delete('/api/thumbnails', {
    headers: { 'X-Admin-Key': '676767' },
    data: { scope: 'global', slug_key: 'party' }
  });
  await request.delete('/api/thumbnails', {
    headers: { 'X-Admin-Key': '676767' },
    data: { scope: 'seo', slug_key: 'party-palaces' }
  });
});
