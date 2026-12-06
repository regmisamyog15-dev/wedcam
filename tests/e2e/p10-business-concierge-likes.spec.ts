import { test, expect } from '@playwright/test';

const TINY_JPEG_BASE64 =
  '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q==';

const FORBIDDEN_COPY_REGEX =
  /\b(cloudflare|r2|d1|workers?|free[- ]?tier|cost[- ]?free|zero[- ]?cost|opfs|indexeddb)\b|\$0\b/i;

test('Navbar, Floating AI Concierge, /ask page, and /why AI Voice Visual Explainer with zero tech-stack leaks', async ({
  page,
  request
}) => {
  // 1. Verify EN & NE explainer audio endpoints return 200 audio/mpeg
  for (const audioPath of ['/audio/why-wedcam-en.mp3', '/audio/why-wedcam-ne.mp3']) {
    const res = await request.get(audioPath);
    expect(res.status()).toBe(200);
    expect(res.headers()['content-type']).toContain('audio/mpeg');
    const body = await res.body();
    expect(body.byteLength).toBeGreaterThan(50_000);
  }

  // 2. Home page: verify SiteNavbar contents (WhatsApp 9768530353, Why WedCam, Ask AI, NO Admin in navbar)
  await page.goto('/');
  const navbar = page.getByTestId('site-navbar');
  await expect(navbar).toBeVisible();

  const navWa = navbar.getByTestId('nav-whatsapp-link');
  await expect(navWa).toBeVisible();
  await expect(navWa).toContainText('9768530353');
  await expect(navWa).toHaveAttribute('href', /^https:\/\/wa\.me\/9779768530353/);

  await expect(navbar.getByTestId('nav-why-link')).toHaveAttribute('href', '/why');
  await expect(navbar.getByTestId('nav-ask-link')).toHaveAttribute('href', '/ask');
  await expect(navbar.locator('a[href="/admin"], a[href="/couple"]')).toHaveCount(0);
  await expect(navbar).not.toContainText(/admin/i);

  // Couple Admin stays discreetly in page footer (never in navbar)
  await expect(page.getByTestId('footer-couple-studio-link')).toBeVisible();

  // Zero forbidden copy on Home
  const homeText = await page.locator('body').innerText();
  expect(homeText).not.toMatch(FORBIDDEN_COPY_REGEX);

  // 3. Floating AI Concierge widget: open, tap pre-made Q&A chip, type query, verify WhatsApp + /ask link
  await page.getByTestId('concierge-toggle-btn').click();
  const panel = page.getByTestId('concierge-panel');
  await expect(panel).toBeVisible();

  await panel.getByTestId('concierge-chip-how-it-works').click();
  await expect(panel).toContainText(/table QR card/i);
  // Used chip disappears from quick tray
  await expect(panel.getByTestId('concierge-chip-how-it-works')).toHaveCount(0);

  await panel.getByTestId('concierge-input').fill('What if banquet hall Wi-Fi drops?');
  await panel.getByTestId('concierge-send-btn').click();
  await expect(panel).toContainText(/automatically syncs in full HD/i);

  await expect(panel.getByTestId('concierge-whatsapp-link')).toHaveAttribute(
    'href',
    /^https:\/\/wa\.me\/9779768530353/
  );

  // Follow link to dedicated /ask page
  await panel.getByTestId('concierge-ask-page-link').click();
  await expect(page).toHaveURL(/\/ask$/);

  // 4. Dedicated /ask page verification
  await expect(page.getByTestId('site-navbar')).toBeVisible();
  await expect(page.getByTestId('site-navbar').locator('a[href="/admin"]')).toHaveCount(0);
  await expect(page.getByTestId('ask-whatsapp-primary-btn')).toHaveAttribute(
    'href',
    /^https:\/\/wa\.me\/9779768530353/
  );

  await page.getByTestId('ask-topic-elders').click();
  await page.getByTestId('ask-question-chip-elders-aunties').click();
  await expect(page.getByTestId('ask-chat-feed')).toContainText(/multi-generational weddings/i);

  await page.getByTestId('ask-page-input').fill('booking pricing');
  await page.getByTestId('ask-page-send-btn').click();
  await expect(page.getByTestId('ask-chat-feed')).toContainText(/9768530353/);

  const askText = await page.locator('body').innerText();
  expect(askText).not.toMatch(FORBIDDEN_COPY_REGEX);

  // 5. Navigate via Navbar to /why page & verify synchronized AI Voice + Visual Explainer
  await page.getByTestId('nav-why-link').click();
  await expect(page).toHaveURL(/\/why$/);

  const player = page.getByTestId('why-explainer-player');
  await expect(player).toBeVisible();
  await expect(page.getByTestId('why-explainer-audio')).toHaveAttribute(
    'src',
    '/audio/why-wedcam-en.mp3'
  );

  // Jump across animated story chapters and verify synchronized scene captions update
  await page.getByTestId('explainer-chapter-auntie-camera').click();
  await expect(page.getByTestId('explainer-caption')).toContainText(/vintage film/i);

  await page.getByTestId('explainer-chapter-offline-sync').click();
  await expect(page.getByTestId('explainer-caption')).toContainText(/banquet halls/i);

  // Switch voiceover language to Nepali & verify audio src + Nepali copy update cleanly
  await page.getByTestId('explainer-lang-ne').click();
  await expect(page.getByTestId('why-explainer-audio')).toHaveAttribute(
    'src',
    '/audio/why-wedcam-ne.mp3'
  );
  await expect(page.getByTestId('explainer-caption')).toContainText(/क्यूआर कोड/);

  // Switch back to English and verify distinct conversion selling points + WhatsApp CTA + zero leaks
  await page.getByTestId('explainer-lang-en').click();
  await expect(page.getByTestId('why-whatsapp-book-btn')).toHaveAttribute(
    'href',
    /^https:\/\/wa\.me\/9779768530353/
  );
  await expect(page.locator('body')).toContainText(/Traditional Photographer/i);
  await expect(page.locator('body')).toContainText(/Simple 3-Step Booking/i);

  const whyText = await page.locator('body').innerText();
  expect(whyText).not.toMatch(FORBIDDEN_COPY_REGEX);
});

test('Like/Heart toggle on photos + Eternal Blessings (0->1->0->1, never 2) & Auntie TikTok Reel CTA', async ({
  page,
  request
}) => {
  // 1. Create event & upload 2 photos
  const createRes = await request.post('/api/events', {
    data: {
      name: 'Likes & Reel QA Wedding',
      couple_names: 'Rohan & Priya',
      event_date: '2026-12-10',
      guest_count_expected: 150,
      price_per_guest: 25,
      test_mode: true
    }
  });
  expect(createRes.ok()).toBeTruthy();
  const created = await createRes.json();
  const eventId: string = created.event.id;
  const guestToken: string = created.guest_token;

  const jpegBuf = Buffer.from(TINY_JPEG_BASE64, 'base64');
  const uploadedIds: string[] = [];
  for (let i = 1; i <= 2; i++) {
    const up = await request.post(`/api/events/${eventId}/upload`, {
      headers: {
        'Content-Type': 'image/jpeg',
        'X-Guest-Token': guestToken,
        'X-Client-Id': `p10_like_${i}_${Date.now()}`,
        'X-Uploader-Name': encodeURIComponent('Sunita Kaki'),
        'X-Photo-Source': 'camera',
        'X-Photo-Width': '1080',
        'X-Photo-Height': '1350',
        'X-Blur-Score': '210',
        'X-Captured-At': new Date().toISOString(),
        'X-Photo-Moment': 'Reception'
      },
      data: jpegBuf
    });
    expect(up.status()).toBe(201);
    const upData = await up.json();
    uploadedIds.push(upData.photo.id);
  }

  // 2. Seed local session & open Gallery
  await page.goto(`/e/${eventId}?t=${encodeURIComponent(guestToken)}`);
  await page.evaluate(
    ({ eid, tok }) => {
      localStorage.setItem(
        `wc_session_${eid}`,
        JSON.stringify({
          eventId: eid,
          token: tok,
          displayName: 'Sunita Kaki',
          sessionId: 'local',
          consentFace: false
        })
      );
    },
    { eid: eventId, tok: guestToken }
  );

  await page.goto(`/e/${eventId}/gallery`);
  await page.getByTestId('album-box-full').click();
  await expect(page.getByTestId('guest-gallery-grid')).toBeVisible();

  // 3. Verify Photo Heart toggle: 0 -> 1 -> 0 -> 1 (and persists across reload)
  const firstPhotoId = uploadedIds[0];
  const gridHeart = page.getByTestId(`heart-btn-${firstPhotoId}`);
  await expect(gridHeart).toBeVisible();
  await expect(gridHeart).toHaveAttribute('data-liked', 'false');
  await expect(gridHeart).toContainText('0');

  // Click 1: 0 -> 1
  await gridHeart.click();
  await expect(gridHeart).toHaveAttribute('data-liked', 'true');
  await expect(gridHeart).toContainText('1');

  // Reload to verify server & localStorage persistence
  await page.reload();
  await page.getByTestId('album-box-full').click();
  await expect(page.getByTestId(`heart-btn-${firstPhotoId}`)).toHaveAttribute('data-liked', 'true');
  await expect(page.getByTestId(`heart-btn-${firstPhotoId}`)).toContainText('1');

  // Click 2: 1 -> 0
  await page.getByTestId(`heart-btn-${firstPhotoId}`).click();
  await expect(page.getByTestId(`heart-btn-${firstPhotoId}`)).toHaveAttribute('data-liked', 'false');
  await expect(page.getByTestId(`heart-btn-${firstPhotoId}`)).toContainText('0');

  // Click 3: 0 -> 1 (never 2!)
  await page.getByTestId(`heart-btn-${firstPhotoId}`).click();
  await expect(page.getByTestId(`heart-btn-${firstPhotoId}`)).toHaveAttribute('data-liked', 'true');
  await expect(page.getByTestId(`heart-btn-${firstPhotoId}`)).toContainText('1');

  // 3b. Verify Glowing Likes Circle ("See your likes here") + Most Popular Leaderboard (#1 Crown) + Nepali copy
  await page.getByTestId('back-to-albums-btn').click();
  await expect(page.getByTestId('your-likes-glow-btn')).toBeVisible();
  await expect(page.getByTestId('your-likes-count')).toHaveText('1');
  await page.getByTestId('most-popular-btn').click();
  await expect(page.getByTestId('popular-rank-badge-1')).toBeVisible();
  await page.getByTestId('back-to-albums-btn').click();
  await page.getByTestId('your-likes-glow-btn').click();

  // Verify live New Like notification toast when another guest likes our photo
  await request.post(`/api/events/${eventId}/guestbook`, {
    headers: { 'Content-Type': 'application/json', 'X-Guest-Token': guestToken },
    data: { action: 'heart', photo_id: firstPhotoId, delta: 1 }
  });
  await page.reload();
  await expect(page.getByTestId('new-like-toast')).toBeVisible();
  await expect(page.getByTestId('your-likes-count')).toHaveText('2');
  // Toggle Nepali to confirm exact Nepali prompt text, then switch back to English for downstream assertions
  await page.getByRole('button', { name: 'Toggle language' }).click();
  await expect(page.getByTestId('your-likes-glow-btn')).toContainText('यहाँ हजुरको फोटोमा आएको लाइकहरू हेर्न सकिन्छ');
  await page.getByRole('button', { name: 'Toggle language' }).click();
  // Reset extra simulated heart so downstream Reel assertion sees 1 cleanly
  await request.post(`/api/events/${eventId}/guestbook`, {
    headers: { 'Content-Type': 'application/json', 'X-Guest-Token': guestToken },
    data: { action: 'heart', photo_id: firstPhotoId, delta: -1 }
  });
  await page.reload();

  // 4. Verify prominent Auntie Reel CTA opens TikTok Reel cleanly
  const auntieReelCta = page.getByTestId('auntie-reel-cta-btn');
  await expect(auntieReelCta).toBeVisible();
  await expect(auntieReelCta).toContainText(/Swipe photos like TikTok/i);
  await auntieReelCta.click();

  const reelFeed = page.getByTestId('tiktok-reel-feed');
  await expect(reelFeed).toBeVisible();

  // Inside Reel: check first photo's heart state is synced to liked (1), double-tap does NOT inflate to 2
  const reelHeart = page.getByTestId(`reel-heart-${firstPhotoId}`);
  await expect(reelHeart).toHaveAttribute('data-liked', 'true');
  await expect(reelHeart).toContainText('1');

  // Double-tap stage on already-liked photo -> count MUST remain 1 (never 2!)
  const reelSlide = page.getByTestId(`reel-slide-${firstPhotoId}`);
  await reelSlide.click({ position: { x: 180, y: 320 } });
  await reelSlide.click({ position: { x: 180, y: 320 } });
  await expect(reelHeart).toHaveAttribute('data-liked', 'true');
  await expect(reelHeart).toContainText('1');

  // Toggle inside Reel: 1 -> 0 -> 1
  await reelHeart.click();
  await expect(reelHeart).toHaveAttribute('data-liked', 'false');
  await expect(reelHeart).toContainText('0');

  await reelHeart.click();
  await expect(reelHeart).toHaveAttribute('data-liked', 'true');
  await expect(reelHeart).toContainText('1');

  // Return to Grid & also test header Watch Reel CTA
  await page.getByTestId('reel-back-to-grid-btn').click();
  await expect(reelFeed).toHaveCount(0);
  await expect(page.getByTestId('open-tiktok-reel-btn')).toBeVisible();
  await page.getByTestId('open-tiktok-reel-btn').click();
  await expect(page.getByTestId('tiktok-reel-feed')).toBeVisible();
  await page.getByTestId('reel-back-to-grid-btn').click();

  // 5. Switch to Eternal Blessings & verify Like/Heart toggle (0 -> 1 -> 0 -> 1, never 2, persists reload)
  await page.getByTestId('gallery-tab-blessings').click();
  await expect(page.getByTestId('guestbook-section')).toBeVisible();
  await page.getByTestId('guestbook-message-input').fill('Wishing you endless joy and love forever!');
  await page.getByTestId('guestbook-submit-btn').click();

  const notesList = page.getByTestId('guestbook-notes-list');
  await expect(notesList).toContainText('Wishing you endless joy and love forever!');

  const noteHeart = notesList.locator('[data-testid^="keepsake-heart-"]').first();
  await expect(noteHeart).toHaveAttribute('data-liked', 'false');
  await expect(noteHeart).toContainText('0');

  // 0 -> 1
  await noteHeart.click();
  await expect(noteHeart).toHaveAttribute('data-liked', 'true');
  await expect(noteHeart).toContainText('1');

  // 1 -> 0
  await noteHeart.click();
  await expect(noteHeart).toHaveAttribute('data-liked', 'false');
  await expect(noteHeart).toContainText('0');

  // 0 -> 1
  await noteHeart.click();
  await expect(noteHeart).toHaveAttribute('data-liked', 'true');
  await expect(noteHeart).toContainText('1');

  // Reload and confirm blessing heart persisted as 1 (never 2)
  await page.reload();
  await page.getByTestId('gallery-tab-blessings').click();
  const reloadedNoteHeart = page
    .getByTestId('guestbook-notes-list')
    .locator('[data-testid^="keepsake-heart-"]')
    .first();
  await expect(reloadedNoteHeart).toHaveAttribute('data-liked', 'true');
  await expect(reloadedNoteHeart).toContainText('1');
});
