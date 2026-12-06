import { z } from 'zod';
import {
  AdminToggleEventSchema,
  normalizeCustomAlbumTitle,
  normalizeEventType,
  parseCustomTags
} from '../../lib/schemas';
import { timingSafeEqualHex, sha256Hex, signGuestToken } from '../../lib/crypto';
import { getEventRouteKey } from '../../lib/eventLookup';
import { jsonResponse, errorResponse, parseCookies } from '../../lib/security';
import { Env, EventRow } from '../../lib/types';
import { deleteBlobPrefix } from '../../lib/blobStore';

const CoupleStudioPatchSchema = AdminToggleEventSchema.extend({
  gallery_state: z.enum(['collecting', 'published']).optional(),
  auto_publish: z.boolean().optional()
});

async function verifyAdminKey(request: Request, env: Env): Promise<{ valid: boolean; keyUsed: string }> {
  const cookies = parseCookies(request.headers.get('Cookie'));
  const provided =
    request.headers.get('X-Admin-Key') ||
    request.headers.get('ADMIN_KEY') ||
    cookies['wc_admin_session'] ||
    '';
  const expected = env.ADMIN_KEY || 'super-secret-admin-key-nepal-2026';
  if (!provided) return { valid: false, keyUsed: '' };
  const h1 = await sha256Hex(provided);
  const h2 = await sha256Hex(expected);
  const valid = await timingSafeEqualHex(h1, h2);
  return { valid, keyUsed: provided };
}

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const { env, request } = context;
  const auth = await verifyAdminKey(request, env);
  if (!auth.valid) {
    return errorResponse('Forbidden: invalid ADMIN_KEY', 403, 'FORBIDDEN');
  }

  const eventsRes = await env.DB.prepare(
    'SELECT * FROM events ORDER BY created_at DESC LIMIT 200'
  ).all<EventRow>();

  const events = eventsRes.results || [];
  const enriched = [];

  for (const ev of events) {
    const countRow = await env.DB.prepare(
      `SELECT COUNT(*) as total,
              SUM(CASE WHEN hd_status = 'done' THEN 1 ELSE 0 END) as hd_total,
              COUNT(DISTINCT uploader_name) as unique_uploaders,
              SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END) as published_cnt,
              SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending_cnt,
              SUM(CASE WHEN status = 'rejected_blur' THEN 1 ELSE 0 END) as blur_cnt,
              SUM(CASE WHEN status = 'hidden' THEN 1 ELSE 0 END) as hidden_cnt,
              SUM(COALESCE(hearts, 0)) as total_hearts
       FROM photos WHERE event_id = ? AND status != 'deleted'`
    )
      .bind(ev.id)
      .first<{
        total: number;
        hd_total: number;
        unique_uploaders: number;
        published_cnt: number;
        pending_cnt: number;
        blur_cnt: number;
        hidden_cnt: number;
        total_hearts: number;
      }>();

    const sessionRow = await env.DB.prepare(
      'SELECT COUNT(*) as cnt FROM sessions WHERE event_id = ?'
    )
      .bind(ev.id)
      .first<{ cnt: number }>();

    const faceRow = await env.DB.prepare(
      'SELECT COUNT(*) as cnt FROM faces WHERE event_id = ?'
    )
      .bind(ev.id)
      .first<{ cnt: number }>();

    const tier1BytesRow = await env.DB.prepare(
      `SELECT COALESCE(SUM(LENGTH(b.data)), 0) AS bytes
       FROM photos p
       INNER JOIN photo_blobs b ON b.key = p.r2_key
       WHERE p.event_id = ? AND p.status != 'deleted'`
    )
      .bind(ev.id)
      .first<{ bytes: number }>();

    const hdBytesRow = await env.DB.prepare(
      `SELECT COALESCE(SUM(LENGTH(b.data)), 0) AS bytes
       FROM photos p
       INNER JOIN photo_blobs b ON b.key = p.hd_key
       WHERE p.event_id = ? AND p.status != 'deleted' AND p.hd_key IS NOT NULL`
    )
      .bind(ev.id)
      .first<{ bytes: number }>();

    const totalPhotos = countRow?.total || 0;
    const hdPhotos = countRow?.hd_total || 0;
    const tier1Bytes = Number(tier1BytesRow?.bytes || 0);
    const hdBytes = Number(hdBytesRow?.bytes || 0);
    const totalBytes = tier1Bytes + hdBytes;
    const tier1MB = Math.round((tier1Bytes / 1048576) * 100) / 100;
    const hdMB = Math.round((hdBytes / 1048576) * 100) / 100;
    const estimatedMB = Math.round((totalBytes / 1048576) * 100) / 100;
    const participants = Math.max(
      countRow?.unique_uploaders || 0,
      sessionRow?.cnt || 0
    );

    const expMs = Date.parse(ev.expires_at) || Date.now() + 30 * 86400 * 1000;
    const guestToken = await signGuestToken({ eventId: ev.id, exp: expMs }, ev.token_secret);
    const routeKey = getEventRouteKey(ev);

    enriched.push({
      id: ev.id,
      slug: ev.slug || null,
      name: ev.name,
      couple_names: ev.couple_names,
      event_date: ev.event_date,
      gallery_state: ev.gallery_state,
      auto_publish: !!ev.auto_publish,
      guest_count_expected: ev.guest_count_expected,
      participants_active: participants,
      price_per_guest: ev.price_per_guest,
      total_price_npr: ev.guest_count_expected * ev.price_per_guest,
      payment_confirmed: !!ev.payment_confirmed,
      test_mode: !!ev.test_mode,
      photo_count: totalPhotos,
      hd_count: hdPhotos,
      tier1_bytes: tier1Bytes,
      hd_bytes: hdBytes,
      total_bytes: totalBytes,
      tier1_mb: tier1MB,
      hd_mb: hdMB,
      estimated_mb: estimatedMB,
      published_count: countRow?.published_cnt || 0,
      pending_count: countRow?.pending_cnt || 0,
      blur_count: countRow?.blur_cnt || 0,
      hidden_count: countRow?.hidden_cnt || 0,
      faces_indexed: faceRow?.cnt || 0,
      hearts_count: countRow?.total_hearts || 0,
      created_at: ev.created_at,
      expires_at: ev.expires_at,
      custom_tags: parseCustomTags(ev.custom_tags),
      custom_album_title: normalizeCustomAlbumTitle(ev.custom_album_title),
      event_type: normalizeEventType(ev.event_type),
      guest_url: `/w/${routeKey}?t=${encodeURIComponent(guestToken)}`,
      camera_url: `/w/${routeKey}/camera?t=${encodeURIComponent(guestToken)}`,
      gallery_url: `/w/${routeKey}/album?t=${encodeURIComponent(guestToken)}`,
      live_url: `/w/${routeKey}/live?t=${encodeURIComponent(guestToken)}`,
      owner_url: `/w/${routeKey}/manage`
    });
  }

  // Global storage, ceremony, guests, albums & blessings telemetry
  const globalTier1BytesRow = await env.DB.prepare(
    `SELECT COALESCE(SUM(LENGTH(b.data)), 0) AS bytes
     FROM photos p
     INNER JOIN photo_blobs b ON b.key = p.r2_key
     WHERE p.status != 'deleted'`
  ).first<{ bytes: number }>();

  const globalHdBytesRow = await env.DB.prepare(
    `SELECT COALESCE(SUM(LENGTH(b.data)), 0) AS bytes
     FROM photos p
     INNER JOIN photo_blobs b ON b.key = p.hd_key
     WHERE p.status != 'deleted' AND p.hd_key IS NOT NULL`
  ).first<{ bytes: number }>();

  const globalTier1Bytes = Number(globalTier1BytesRow?.bytes || 0);
  const globalHdBytes = Number(globalHdBytesRow?.bytes || 0);
  const globalTotalBytes = globalTier1Bytes + globalHdBytes;

  const momentRows = await env.DB.prepare(
    `SELECT COALESCE(moment, 'Reception') as moment, COUNT(*) as cnt
     FROM photos WHERE status != 'deleted' GROUP BY COALESCE(moment, 'Reception')`
  ).all<{ moment: string; cnt: number }>();

  const albumRows = await env.DB.prepare(
    `SELECT COALESCE(moment, 'Reception') AS name,
            COUNT(*) AS photo_count,
            SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END) AS published_count
     FROM photos
     WHERE status != 'deleted'
     GROUP BY COALESCE(moment, 'Reception')
     ORDER BY photo_count DESC`
  ).all<{ name: string; photo_count: number; published_count: number }>();

  const guestRows = await env.DB.prepare(
    `SELECT uploader_name AS name,
            COUNT(*) AS photo_count,
            SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END) AS published_count,
            SUM(CASE WHEN status = 'hidden' THEN 1 ELSE 0 END) AS hidden_count,
            SUM(COALESCE(hearts, 0)) AS hearts_count,
            MAX(created_at) AS last_upload_at
     FROM photos
     WHERE status != 'deleted'
     GROUP BY uploader_name
     ORDER BY photo_count DESC, last_upload_at DESC`
  ).all<{
    name: string;
    photo_count: number;
    published_count: number;
    hidden_count: number;
    hearts_count: number;
    last_upload_at: string;
  }>();

  const blessingRow = await env.DB.prepare(
    'SELECT COUNT(*) as cnt FROM guestbook'
  ).first<{ cnt: number }>();

  const blessingRows = await env.DB.prepare(
    `SELECT id, event_id, author_name, message, theme, tag, hearts, created_at
     FROM guestbook
     ORDER BY created_at DESC
     LIMIT 200`
  ).all<{
    id: string;
    event_id: string;
    author_name: string;
    message: string;
    theme: string;
    tag: string;
    hearts: number;
    created_at: string;
  }>();

  const url = new URL(request.url);
  const cookieAttrs = [
    `wc_admin_session=${encodeURIComponent(auth.keyUsed)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${30 * 86400}`
  ];
  if (url.protocol === 'https:') cookieAttrs.push('Secure');

  return jsonResponse(
    {
      events: enriched,
      telemetry: {
        package_quota_gb: 10,
        total_bytes: globalTotalBytes,
        tier1_bytes: globalTier1Bytes,
        hd_bytes: globalHdBytes,
        moments: momentRows.results || [],
        albums: (albumRows.results || []).map((a) => ({
          name: a.name,
          photo_count: Number(a.photo_count || 0),
          published_count: Number(a.published_count || 0)
        })),
        guests: (guestRows.results || []).map((g) => ({
          name: g.name,
          photo_count: Number(g.photo_count || 0),
          published_count: Number(g.published_count || 0),
          hidden_count: Number(g.hidden_count || 0),
          hearts_count: Number(g.hearts_count || 0),
          last_upload_at: g.last_upload_at
        })),
        blessings: blessingRows.results || [],
        total_blessings: blessingRow?.cnt || 0
      }
    },
    200,
    { 'Set-Cookie': cookieAttrs.join('; ') }
  );
};

export const onRequestPost: PagesFunction<Env> = async (context) => {
  const { request } = context;
  const body = (await request.json().catch(() => ({}))) as { action?: string };
  if (body.action === 'logout') {
    const url = new URL(request.url);
    const clearAttrs = ['wc_admin_session=', 'Path=/', 'HttpOnly', 'SameSite=Lax', 'Max-Age=0'];
    if (url.protocol === 'https:') clearAttrs.push('Secure');
    return jsonResponse({ logged_out: true }, 200, { 'Set-Cookie': clearAttrs.join('; ') });
  }
  return errorResponse('Unsupported action', 400);
};

export const onRequestPatch: PagesFunction<Env> = async (context) => {
  const { env, request } = context;
  const auth = await verifyAdminKey(request, env);
  if (!auth.valid) {
    return errorResponse('Forbidden: invalid ADMIN_KEY', 403, 'FORBIDDEN');
  }

  const body = await request.json().catch(() => null);
  const parsed = CoupleStudioPatchSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse('Invalid studio update payload', 400);
  }

  const { event_id, payment_confirmed, test_mode, gallery_state, auto_publish } = parsed.data;
  const ev = await env.DB.prepare('SELECT * FROM events WHERE id = ?')
    .bind(event_id)
    .first<EventRow>();
  if (!ev) return errorResponse('Event not found', 404);

  const nextPayment =
    payment_confirmed !== undefined ? (payment_confirmed ? 1 : 0) : ev.payment_confirmed;
  const nextTest = test_mode !== undefined ? (test_mode ? 1 : 0) : ev.test_mode;
  const nextGalleryState = gallery_state ?? ev.gallery_state;
  const nextAutoPublish = auto_publish !== undefined ? (auto_publish ? 1 : 0) : ev.auto_publish;

  await env.DB.prepare(
    'UPDATE events SET payment_confirmed = ?, test_mode = ?, gallery_state = ?, auto_publish = ? WHERE id = ?'
  )
    .bind(nextPayment, nextTest, nextGalleryState, nextAutoPublish, event_id)
    .run();

  return jsonResponse({
    event_id,
    payment_confirmed: !!nextPayment,
    test_mode: !!nextTest,
    gallery_state: nextGalleryState,
    auto_publish: !!nextAutoPublish
  });
};

export const onRequestDelete: PagesFunction<Env> = async (context) => {
  const { env, request } = context;
  const auth = await verifyAdminKey(request, env);
  if (!auth.valid) {
    return errorResponse('Forbidden: invalid ADMIN_KEY', 403, 'FORBIDDEN');
  }

  const url = new URL(request.url);
  if (url.searchParams.get('logout') === '1') {
    return jsonResponse(
      { logged_out: true },
      200,
      { 'Set-Cookie': 'wc_admin_session=; Path=/; HttpOnly; Max-Age=0' }
    );
  }

  const eventId = url.searchParams.get('event_id') || '';
  if (!eventId) return errorResponse('Missing event_id', 400);

  const prefix = `events/${eventId}/`;
  const deletedR2 = await deleteBlobPrefix(env, prefix);

  await env.DB.batch([
    env.DB.prepare('DELETE FROM faces WHERE event_id = ?').bind(eventId),
    env.DB.prepare('DELETE FROM photos WHERE event_id = ?').bind(eventId),
    env.DB.prepare('DELETE FROM sessions WHERE event_id = ?').bind(eventId),
    env.DB.prepare('DELETE FROM guestbook WHERE event_id = ?').bind(eventId),
    env.DB.prepare('DELETE FROM events WHERE id = ?').bind(eventId)
  ]);

  return jsonResponse({ force_deleted: eventId, deleted_r2_objects: deletedR2 });
};
