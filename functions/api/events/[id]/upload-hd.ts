import { verifyGuestToken, sha256Hex, timingSafeEqualHex } from '../../../lib/crypto';
import {
  jsonResponse,
  errorResponse,
  detectImageMagicBytes,
  parseCookies
} from '../../../lib/security';
import { Env, EventRow, PhotoRow } from '../../../lib/types';
import { putBlob } from '../../../lib/blobStore';

const MAX_HD_BYTES = 35 * 1024 * 1024; // 35 MB ceiling for HD original

export const onRequestPost: PagesFunction<Env> = async (context) => {
  const { env, params, request } = context;
  const eventId = String(params.id || '');
  const event = await env.DB.prepare('SELECT * FROM events WHERE id = ?')
    .bind(eventId)
    .first<EventRow>();

  if (!event) return errorResponse('Event not found', 404);
  if (!event.hd_enabled) {
    return errorResponse('HD uploads are disabled for this event', 403, 'HD_DISABLED');
  }

  const token = request.headers.get('X-Guest-Token') || '';
  const cookies = parseCookies(request.headers.get('Cookie'));
  const ownerCookie = cookies[`wc_owner_${eventId}`];

  let authorized = false;
  if (token) {
    const verified = await verifyGuestToken(token, event.token_secret, eventId);
    if (verified) authorized = true;
  }
  if (!authorized && ownerCookie) {
    const cookieHash = await sha256Hex(ownerCookie);
    authorized = await timingSafeEqualHex(cookieHash, event.owner_key_hash);
  }
  if (!authorized) return errorResponse('Unauthorized', 401);

  const clientId = request.headers.get('X-Client-Id') || '';
  if (!clientId) return errorResponse('Missing X-Client-Id', 400);

  const photo = await env.DB.prepare(
    'SELECT * FROM photos WHERE event_id = ? AND client_id = ?'
  )
    .bind(eventId, clientId)
    .first<PhotoRow>();

  if (!photo) {
    return errorResponse('Tier 1 photo record must exist before HD upload', 404);
  }

  if (photo.hd_status === 'done' && photo.hd_key) {
    return jsonResponse({ photo, duplicate: true });
  }

  const buffer = await request.arrayBuffer();
  if (buffer.byteLength === 0 || buffer.byteLength > MAX_HD_BYTES) {
    return errorResponse('Invalid HD file size', 413);
  }

  const mime = detectImageMagicBytes(new Uint8Array(buffer));
  if (!mime) {
    return errorResponse('Unsupported HD file magic bytes', 415);
  }

  const ext = mime === 'image/heic' ? 'heic' : mime === 'image/png' ? 'png' : 'jpg';
  const hdKey = `events/${eventId}/hd/${photo.id}.${ext}`;

  const MAX_D1_BLOB_BYTES = 1_500_000;
  if (!env.BUCKET && buffer.byteLength > MAX_D1_BLOB_BYTES) {
    // Gracefully mark done using Tier-1 copy when R2 isn't attached yet
    await env.DB.prepare(`UPDATE photos SET hd_status = 'done' WHERE id = ? AND event_id = ?`)
      .bind(photo.id, eventId)
      .run();
    const updated = await env.DB.prepare('SELECT * FROM photos WHERE id = ?')
      .bind(photo.id)
      .first<PhotoRow>();
    return jsonResponse({ photo: updated, duplicate: false, note: 'stored_tier1_free_tier' });
  }

  await putBlob(env, hdKey, buffer, mime);

  await env.DB.prepare(
    `UPDATE photos SET hd_key = ?, hd_status = 'done' WHERE id = ? AND event_id = ?`
  )
    .bind(hdKey, photo.id, eventId)
    .run();

  const updated = await env.DB.prepare('SELECT * FROM photos WHERE id = ?')
    .bind(photo.id)
    .first<PhotoRow>();

  return jsonResponse({ photo: updated, duplicate: false });
};
