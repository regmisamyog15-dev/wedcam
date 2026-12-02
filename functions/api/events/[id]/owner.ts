import {
  UpdateEventSettingsSchema,
  BulkCurateSchema,
  RenameUploaderSchema
} from '../../../lib/schemas';
import { sha256Hex, timingSafeEqualHex, signGuestToken } from '../../../lib/crypto';
import { findEventByIdOrSlug, getEventRouteKey } from '../../../lib/eventLookup';
import { jsonResponse, errorResponse, parseCookies } from '../../../lib/security';
import { Env, EventRow, PhotoRow } from '../../../lib/types';

async function verifyOwner(request: Request, event: EventRow, env: Env): Promise<boolean> {
  const cookies = parseCookies(request.headers.get('Cookie'));
  const key = request.headers.get('X-Owner-Key') || cookies[`wc_owner_${event.id}`] || '';
  if (key) {
    const hash = await sha256Hex(key);
    if (await timingSafeEqualHex(hash, event.owner_key_hash)) return true;
  }
  const adminSession = request.headers.get('X-Admin-Key') || cookies['wc_admin_session'] || '';
  if (adminSession) {
    const expectedAdmin = env.ADMIN_KEY || 'super-secret-admin-key-nepal-2026';
    const h1 = await sha256Hex(adminSession);
    const h2 = await sha256Hex(expectedAdmin);
    if (await timingSafeEqualHex(h1, h2)) return true;
  }
  return false;
}

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const { env, params, request } = context;
  const event = await findEventByIdOrSlug(env, String(params.id || ''));

  if (!event) return errorResponse('Event not found', 404);
  const eventId = event.id;
  if (!(await verifyOwner(request, event, env))) {
    return errorResponse('Owner authentication required', 401);
  }

  const photosResult = await env.DB.prepare(
    `SELECT * FROM photos WHERE event_id = ? AND status != 'deleted' ORDER BY created_at DESC LIMIT 1000`
  )
    .bind(eventId)
    .all<PhotoRow>();

  const photos = photosResult.results || [];

  // Calculate storage estimate (~1.5 MB per Tier 1 photo + ~5.5 MB per HD done photo)
  let estimatedBytes = 0;
  const uploaderStats: Record<string, { count: number; published: number; hidden: number }> = {};

  for (const p of photos) {
    estimatedBytes += 1.5 * 1024 * 1024;
    if (p.hd_status === 'done') {
      estimatedBytes += 5.5 * 1024 * 1024;
    }
    if (!uploaderStats[p.uploader_name]) {
      uploaderStats[p.uploader_name] = { count: 0, published: 0, hidden: 0 };
    }
    uploaderStats[p.uploader_name].count++;
    if (p.status === 'published') uploaderStats[p.uploader_name].published++;
    if (p.status === 'hidden') uploaderStats[p.uploader_name].hidden++;
  }

  const guestToken = await signGuestToken(
    { eventId, exp: Date.parse(event.expires_at) || Date.now() + 30 * 86400 * 1000 },
    event.token_secret
  );

  const routeKey = getEventRouteKey(event);

  return jsonResponse({
    event: {
      id: event.id,
      slug: event.slug || null,
      name: event.name,
      couple_names: event.couple_names,
      event_date: event.event_date,
      gallery_state: event.gallery_state,
      auto_publish: !!event.auto_publish,
      filter_enabled: !!event.filter_enabled,
      face_search_enabled: !!event.face_search_enabled,
      hd_enabled: !!event.hd_enabled,
      guest_count_expected: event.guest_count_expected,
      price_per_guest: event.price_per_guest,
      payment_confirmed: !!event.payment_confirmed,
      test_mode: !!event.test_mode,
      expires_at: event.expires_at
    },
    guest_token: guestToken,
    guest_url: `/w/${routeKey}?t=${guestToken}`,
    camera_url: `/w/${routeKey}/camera`,
    album_url: `/w/${routeKey}/album?t=${guestToken}`,
    live_url: `/w/${routeKey}/live?t=${guestToken}`,
    photos,
    uploaders: Object.entries(uploaderStats).map(([name, s]) => ({
      name,
      ...s
    })),
    storage: {
      estimated_bytes: Math.round(estimatedBytes),
      warning_bytes: 8 * 1024 * 1024 * 1024,
      near_limit: estimatedBytes >= 7.5 * 1024 * 1024 * 1024
    }
  });
};

export const onRequestPatch: PagesFunction<Env> = async (context) => {
  const { env, params, request } = context;
  const event = await findEventByIdOrSlug(env, String(params.id || ''));

  if (!event) return errorResponse('Event not found', 404);
  const eventId = event.id;
  if (!(await verifyOwner(request, event, env))) {
    return errorResponse('Owner authentication required', 401);
  }

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const action = String(body.action || 'settings');

  if (action === 'settings') {
    const parsed = UpdateEventSettingsSchema.safeParse(body);
    if (!parsed.success) return errorResponse('Invalid settings payload', 400);
    const d = parsed.data;

    const nextGalleryState = d.gallery_state ?? event.gallery_state;
    const nextAutoPublish = d.auto_publish !== undefined ? (d.auto_publish ? 1 : 0) : event.auto_publish;
    const nextFilter = d.filter_enabled !== undefined ? (d.filter_enabled ? 1 : 0) : event.filter_enabled;
    const nextFace =
      d.face_search_enabled !== undefined ? (d.face_search_enabled ? 1 : 0) : event.face_search_enabled;
    const nextHd = d.hd_enabled !== undefined ? (d.hd_enabled ? 1 : 0) : event.hd_enabled;

    await env.DB.prepare(
      `UPDATE events SET
        gallery_state = ?,
        auto_publish = ?,
        filter_enabled = ?,
        face_search_enabled = ?,
        hd_enabled = ?
       WHERE id = ?`
    )
      .bind(nextGalleryState, nextAutoPublish, nextFilter, nextFace, nextHd, eventId)
      .run();

    // When owner clicks PUBLISH, also approve any currently pending photos if requested
    if (d.gallery_state === 'published' && body.approve_all_pending) {
      await env.DB.prepare(
        `UPDATE photos SET status = 'published' WHERE event_id = ? AND status = 'pending'`
      )
        .bind(eventId)
        .run();
    }

    return jsonResponse({ updated: true, gallery_state: nextGalleryState });
  }

  if (action === 'curate') {
    const parsed = BulkCurateSchema.safeParse(body);
    if (!parsed.success) return errorResponse('Invalid curate payload', 400);
    const { photo_ids, status } = parsed.data;

    const stmts = photo_ids.map((pid) =>
      env.DB.prepare('UPDATE photos SET status = ? WHERE id = ? AND event_id = ?').bind(
        status,
        pid,
        eventId
      )
    );
    await env.DB.batch(stmts);
    return jsonResponse({ updated: photo_ids.length, status });
  }

  if (action === 'rename_uploader') {
    const parsed = RenameUploaderSchema.safeParse(body);
    if (!parsed.success) return errorResponse('Invalid rename payload', 400);
    const { old_name, new_name } = parsed.data;
    await env.DB.prepare(
      'UPDATE photos SET uploader_name = ? WHERE event_id = ? AND uploader_name = ?'
    )
      .bind(new_name.trim(), eventId, old_name)
      .run();
    return jsonResponse({ renamed: true });
  }

  if (action === 'hide_uploader') {
    const uploaderName = String(body.uploader_name || '');
    if (!uploaderName) return errorResponse('Missing uploader_name', 400);
    await env.DB.prepare(
      `UPDATE photos SET status = 'hidden' WHERE event_id = ? AND uploader_name = ?`
    )
      .bind(eventId, uploaderName)
      .run();
    return jsonResponse({ hidden_uploader: uploaderName });
  }

  return errorResponse('Unknown owner action', 400);
};
