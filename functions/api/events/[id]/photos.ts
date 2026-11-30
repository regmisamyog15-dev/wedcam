import { verifyGuestToken, sha256Hex, timingSafeEqualHex } from '../../../lib/crypto';
import { jsonResponse, errorResponse, parseCookies } from '../../../lib/security';
import { Env, EventRow, PhotoRow } from '../../../lib/types';

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const { env, params, request } = context;
  const eventId = String(params.id || '');
  const event = await env.DB.prepare('SELECT * FROM events WHERE id = ?')
    .bind(eventId)
    .first<EventRow>();

  if (!event) return errorResponse('Event not found', 404);

  const url = new URL(request.url);
  const token = url.searchParams.get('t') || request.headers.get('X-Guest-Token') || '';
  const cookies = parseCookies(request.headers.get('Cookie'));
  const ownerCookie = cookies[`wc_owner_${eventId}`];

  let isOwner = false;
  if (ownerCookie) {
    const cookieHash = await sha256Hex(ownerCookie);
    isOwner = await timingSafeEqualHex(cookieHash, event.owner_key_hash);
  }

  let verifiedGuest = null;
  if (token) {
    verifiedGuest = await verifyGuestToken(token, event.token_secret, eventId);
  }

  if (!isOwner && !verifiedGuest) {
    return errorResponse('Valid guest token required', 401);
  }

  const uploaderFilter = url.searchParams.get('uploader') || '';
  const guestName = verifiedGuest?.name || url.searchParams.get('guest_name') || '';
  const guestSid = verifiedGuest?.sid || '';

  let photos: PhotoRow[] = [];

  if (event.gallery_state === 'published' || isOwner) {
    // When published, return all published photos plus any pending photos uploaded by this guest
    if (uploaderFilter && uploaderFilter !== 'ALL') {
      const res = await env.DB.prepare(
        `SELECT * FROM photos
         WHERE event_id = ? AND status = 'published' AND uploader_name = ?
         ORDER BY captured_at DESC LIMIT 500`
      )
        .bind(eventId, uploaderFilter)
        .all<PhotoRow>();
      photos = res.results || [];
    } else {
      const res = await env.DB.prepare(
        `SELECT * FROM photos
         WHERE event_id = ? AND status = 'published'
         ORDER BY captured_at DESC LIMIT 500`
      )
        .bind(eventId)
        .all<PhotoRow>();
      photos = res.results || [];
    }
  } else {
    // Before publish ('collecting'), a guest sees ONLY their own photos
    const res = await env.DB.prepare(
      `SELECT * FROM photos
       WHERE event_id = ? AND status != 'deleted'
         AND (
           (? != '' AND session_id = ?)
           OR (? != '' AND uploader_name = ?)
         )
       ORDER BY captured_at DESC LIMIT 200`
    )
      .bind(eventId, guestSid, guestSid, guestName, guestName)
      .all<PhotoRow>();
    photos = res.results || [];
  }

  const uploaderSet = new Set<string>();
  for (const p of photos) {
    uploaderSet.add(p.uploader_name);
  }

  return jsonResponse({
    gallery_state: event.gallery_state,
    face_search_enabled: !!event.face_search_enabled,
    hd_enabled: !!event.hd_enabled,
    couple_names: event.couple_names,
    photos,
    uploaders: Array.from(uploaderSet)
  });
};

export const onRequestDelete: PagesFunction<Env> = async (context) => {
  const { env, params, request } = context;
  const eventId = String(params.id || '');
  const event = await env.DB.prepare('SELECT * FROM events WHERE id = ?')
    .bind(eventId)
    .first<EventRow>();

  if (!event) return errorResponse('Event not found', 404);

  const token = request.headers.get('X-Guest-Token') || '';
  const verifiedGuest = token ? await verifyGuestToken(token, event.token_secret, eventId) : null;
  if (!verifiedGuest) {
    return errorResponse('Unauthorized', 401);
  }

  const body = (await request.json().catch(() => ({}))) as {
    photo_id?: string;
    delete_all_mine?: boolean;
    uploader_name?: string;
  };

  const guestName = verifiedGuest.name || body.uploader_name || '';
  const guestSid = verifiedGuest.sid || '';

  if (body.photo_id) {
    const p = await env.DB.prepare('SELECT * FROM photos WHERE id = ? AND event_id = ?')
      .bind(body.photo_id, eventId)
      .first<PhotoRow>();
    if (!p) return errorResponse('Photo not found', 404);
    const isMine =
      (guestSid && p.session_id === guestSid) || (guestName && p.uploader_name === guestName);
    if (!isMine) return errorResponse('Cannot delete another guest’s photo', 403);

    await env.BUCKET.delete(p.r2_key);
    if (p.hd_key) await env.BUCKET.delete(p.hd_key);
    await env.DB.batch([
      env.DB.prepare('DELETE FROM faces WHERE photo_id = ?').bind(p.id),
      env.DB.prepare(`UPDATE photos SET status = 'deleted' WHERE id = ?`).bind(p.id)
    ]);
    return jsonResponse({ deleted: 1 });
  }

  if (body.delete_all_mine) {
    const mine = await env.DB.prepare(
      `SELECT * FROM photos WHERE event_id = ? AND status != 'deleted'
       AND ((? != '' AND session_id = ?) OR (? != '' AND uploader_name = ?))`
    )
      .bind(eventId, guestSid, guestSid, guestName, guestName)
      .all<PhotoRow>();

    const rows = mine.results || [];
    for (const p of rows) {
      await env.BUCKET.delete(p.r2_key);
      if (p.hd_key) await env.BUCKET.delete(p.hd_key);
      await env.DB.batch([
        env.DB.prepare('DELETE FROM faces WHERE photo_id = ?').bind(p.id),
        env.DB.prepare(`UPDATE photos SET status = 'deleted' WHERE id = ?`).bind(p.id)
      ]);
    }
    return jsonResponse({ deleted: rows.length });
  }

  return errorResponse('Specify photo_id or delete_all_mine', 400);
};
