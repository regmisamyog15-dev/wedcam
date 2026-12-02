import { z } from 'zod';
import { generateId128, verifyGuestToken, sha256Hex, timingSafeEqualHex } from '../../../lib/crypto';
import { findEventByIdOrSlug } from '../../../lib/eventLookup';
import {
  jsonResponse,
  errorResponse,
  detectImageMagicBytes,
  parseCookies
} from '../../../lib/security';
import { Env, PhotoRow } from '../../../lib/types';
import { putBlob } from '../../../lib/blobStore';

const UploadHeadersSchema = z.object({
  clientId: z.string().min(4).max(80),
  uploaderName: z.string().min(1).max(60),
  source: z.enum(['camera', 'gallery']).default('camera'),
  width: z.number().int().min(0).max(20000).default(0),
  height: z.number().int().min(0).max(20000).default(0),
  blurScore: z.number().min(0).max(100000).default(150),
  capturedAt: z.string().min(10).max(40),
  hasHdPending: z.boolean().default(false),
  moment: z.string().trim().min(1).max(40).default('Reception'),
  caption: z.string().max(140).default('')
});

const MAX_TIER1_BYTES = 12 * 1024 * 1024; // 12 MB ceiling for Tier 1

export const onRequestPost: PagesFunction<Env> = async (context) => {
  const { env, params, request } = context;
  const event = await findEventByIdOrSlug(env, String(params.id || ''));

  if (!event) return errorResponse('Event not found', 404, 'NOT_FOUND');
  const eventId = event.id;

  // Payment gate check: requires payment_confirmed OR test_mode
  if (!event.payment_confirmed && !event.test_mode) {
    return errorResponse('Uploads are paused until event payment is confirmed', 402, 'PAYMENT_REQUIRED');
  }

  // Verify guest token or owner cookie
  const token = request.headers.get('X-Guest-Token') || '';
  const cookies = parseCookies(request.headers.get('Cookie'));
  const ownerCookie = cookies[`wc_owner_${eventId}`];

  let authorized = false;
  let sessionId: string | null = null;
  if (token) {
    const verified = await verifyGuestToken(token, event.token_secret, eventId);
    if (verified) {
      authorized = true;
      sessionId = verified.sid || null;
    }
  }
  if (!authorized && ownerCookie) {
    const cookieHash = await sha256Hex(ownerCookie);
    authorized = await timingSafeEqualHex(cookieHash, event.owner_key_hash);
  }
  if (!authorized) {
    return errorResponse('Unauthorized guest token', 401, 'UNAUTHORIZED');
  }

  const contentLength = Number(request.headers.get('Content-Length') || '0');
  if (contentLength > MAX_TIER1_BYTES) {
    return errorResponse('Payload too large', 413, 'PAYLOAD_TOO_LARGE');
  }

  let rawName = request.headers.get('X-Uploader-Name') || 'Guest';
  try {
    rawName = decodeURIComponent(rawName);
  } catch {
    // Keep raw
  }

  let rawMoment = request.headers.get('X-Photo-Moment') || 'Reception';
  try {
    rawMoment = decodeURIComponent(rawMoment);
  } catch {
    // Keep raw
  }

  const parsedMeta = UploadHeadersSchema.safeParse({
    clientId: request.headers.get('X-Client-Id') || '',
    uploaderName: rawName.trim() || 'Guest',
    source: request.headers.get('X-Photo-Source') || 'camera',
    width: Number(request.headers.get('X-Photo-Width') || '0'),
    height: Number(request.headers.get('X-Photo-Height') || '0'),
    blurScore: Number(request.headers.get('X-Blur-Score') || '150'),
    capturedAt: request.headers.get('X-Captured-At') || new Date().toISOString(),
    hasHdPending: request.headers.get('X-Hd-Pending') === '1',
    moment: rawMoment.trim() || 'Reception',
    caption: decodeURIComponent(request.headers.get('X-Photo-Caption') || '')
  });

  if (!parsedMeta.success) {
    return errorResponse(parsedMeta.error.issues[0]?.message || 'Invalid upload headers', 400);
  }

  const meta = parsedMeta.data;

  // Idempotency check BEFORE reading body if photo already exists
  const existing = await env.DB.prepare(
    'SELECT * FROM photos WHERE event_id = ? AND client_id = ?'
  )
    .bind(eventId, meta.clientId)
    .first<PhotoRow>();

  if (existing) {
    return jsonResponse({
      photo: existing,
      duplicate: true
    });
  }

  const buffer = await request.arrayBuffer();
  if (buffer.byteLength === 0 || buffer.byteLength > MAX_TIER1_BYTES) {
    return errorResponse('Invalid image size', 400, 'INVALID_SIZE');
  }

  const bytes = new Uint8Array(buffer);
  const mime = detectImageMagicBytes(bytes);
  if (!mime) {
    return errorResponse('Unsupported file format (magic bytes rejected)', 415, 'UNSUPPORTED_MEDIA_TYPE');
  }

  const photoId = generateId128();
  const r2Key = `events/${eventId}/tier1/${photoId}.jpg`;
  const thumbKey = `events/${eventId}/thumb/${photoId}.jpg`;

  await putBlob(env, r2Key, buffer, mime);

  // Determine initial curation status:
  // If blur filter is ON and blurScore < 35, mark as 'rejected_blur'.
  // Else if auto_publish is ON, mark as 'published'. Otherwise 'pending'.
  let status: PhotoRow['status'] = 'pending';
  if (event.filter_enabled && meta.blurScore < 35) {
    status = 'rejected_blur';
  } else if (event.auto_publish) {
    status = 'published';
  }

  const hdStatus: PhotoRow['hd_status'] =
    event.hd_enabled && meta.hasHdPending ? 'pending' : 'none';
  const nowIso = new Date().toISOString();

  await env.DB.prepare(
    `INSERT INTO photos (
      id, event_id, client_id, r2_key, thumb_key, hd_key, hd_status,
      width, height, content_hash, captured_at, source, status,
      blur_score, uploader_name, session_id, created_at, moment, caption, hearts
    ) VALUES (?, ?, ?, ?, ?, NULL, ?, ?, ?, '', ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
    ON CONFLICT(event_id, client_id) DO NOTHING`
  )
    .bind(
      photoId,
      eventId,
      meta.clientId,
      r2Key,
      thumbKey,
      hdStatus,
      meta.width,
      meta.height,
      meta.capturedAt,
      meta.source,
      status,
      meta.blurScore,
      meta.uploaderName,
      sessionId,
      nowIso,
      meta.moment,
      meta.caption.trim()
    )
    .run();

  const saved = await env.DB.prepare(
    'SELECT * FROM photos WHERE event_id = ? AND client_id = ?'
  )
    .bind(eventId, meta.clientId)
    .first<PhotoRow>();

  return jsonResponse(
    {
      photo: saved,
      duplicate: saved?.id !== photoId
    },
    201
  );
};
