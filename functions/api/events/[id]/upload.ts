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

const MAX_TIER1_BYTES = 12 * 1024 * 1024; // 12 MB ceiling for untouched original photos
const MAX_VIDEO_BYTES = 45 * 1024 * 1024; // 45 MB ceiling for full-quality 60s HD guest videos

type VideoMimeType = 'video/mp4' | 'video/webm' | 'video/quicktime';

const HEIF_BRANDS = new Set(['heic', 'heix', 'hevc', 'hevx', 'mif1', 'msf1']);

function detectVideoMagicBytes(bytes: Uint8Array, declaredHeader: string): VideoMimeType | null {
  const normalizedDeclared = declaredHeader.split(';')[0].trim().toLowerCase();

  // WebM / Matroska EBML header: 1A 45 DF A3
  if (
    bytes.length >= 4 &&
    bytes[0] === 0x1a &&
    bytes[1] === 0x45 &&
    bytes[2] === 0xdf &&
    bytes[3] === 0xa3
  ) {
    return 'video/webm';
  }

  // ISO BMFF (MP4 / QuickTime MOV): 'ftyp' at bytes 4..7
  if (
    bytes.length >= 12 &&
    bytes[4] === 0x66 &&
    bytes[5] === 0x74 &&
    bytes[6] === 0x79 &&
    bytes[7] === 0x70
  ) {
    const brand = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]).toLowerCase();
    if (HEIF_BRANDS.has(brand)) return null;
    if (brand === 'qt  ' || normalizedDeclared === 'video/quicktime') {
      return 'video/quicktime';
    }
    return 'video/mp4';
  }

  // QuickTime MOV variants starting with moov/mdat/wide/free atom
  if (bytes.length >= 8 && normalizedDeclared === 'video/quicktime') {
    const atom = String.fromCharCode(bytes[4], bytes[5], bytes[6], bytes[7]).toLowerCase();
    if (atom === 'moov' || atom === 'mdat' || atom === 'wide' || atom === 'free') {
      return 'video/quicktime';
    }
  }

  return null;
}

function extensionForMime(mime: string): string {
  switch (mime) {
    case 'video/mp4':
      return 'mp4';
    case 'video/webm':
      return 'webm';
    case 'video/quicktime':
      return 'mov';
    case 'image/png':
      return 'png';
    case 'image/webp':
      return 'webp';
    case 'image/heic':
      return 'heic';
    default:
      return 'jpg';
  }
}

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
  let isOwnerOrAdmin = false;
  let sessionId: string | null = null;
  if (token) {
    const verified = await verifyGuestToken(token, event.token_secret, eventId);
    if (verified) {
      authorized = true;
      sessionId = verified.sid || null;
    }
  }
  if (ownerCookie) {
    const cookieHash = await sha256Hex(ownerCookie);
    if (await timingSafeEqualHex(cookieHash, event.owner_key_hash)) {
      authorized = true;
      isOwnerOrAdmin = true;
    }
  }
  if (!isOwnerOrAdmin) {
    const adminCandidate =
      request.headers.get('X-Admin-Key') ||
      request.headers.get('ADMIN_KEY') ||
      cookies['wc_admin_session'] ||
      '';
    if (adminCandidate) {
      const expectedAdmin = env.ADMIN_KEY || 'super-secret-admin-key-nepal-2026';
      const [h1, h2] = await Promise.all([sha256Hex(adminCandidate), sha256Hex(expectedAdmin)]);
      if (await timingSafeEqualHex(h1, h2)) {
        authorized = true;
        isOwnerOrAdmin = true;
      }
    }
  }
  if (!authorized) {
    return errorResponse('Unauthorized guest token', 401, 'UNAUTHORIZED');
  }

  const contentLength = Number(request.headers.get('Content-Length') || '0');
  if (contentLength > MAX_VIDEO_BYTES) {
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
  if (buffer.byteLength === 0 || buffer.byteLength > MAX_VIDEO_BYTES) {
    return errorResponse('Invalid media size', 400, 'INVALID_SIZE');
  }

  const bytes = new Uint8Array(buffer);
  const declaredContentType = request.headers.get('Content-Type') || '';
  const imageMime = detectImageMagicBytes(bytes);
  const videoMime = imageMime ? null : detectVideoMagicBytes(bytes, declaredContentType);
  const mime = imageMime || videoMime;
  if (!mime) {
    return errorResponse('Unsupported file format (magic bytes rejected)', 415, 'UNSUPPORTED_MEDIA_TYPE');
  }

  const isVideo = Boolean(videoMime);
  if (!isVideo && buffer.byteLength > MAX_TIER1_BYTES) {
    return errorResponse('Image payload too large (max 12 MB)', 413, 'PAYLOAD_TOO_LARGE');
  }

  const mediaType: 'image' | 'video' = isVideo ? 'video' : 'image';
  const ext = extensionForMime(mime);
  const photoId = generateId128();
  const r2Key = `events/${eventId}/tier1/${photoId}.${ext}`;
  const thumbKey = `events/${eventId}/thumb/${photoId}.${ext}`;

  await putBlob(env, r2Key, buffer, mime);

  const isPrivateVault = meta.moment === '__PRIVATE_VAULT__';
  if (isPrivateVault && !isOwnerOrAdmin) {
    return errorResponse('Private Vault is owner-only', 403, 'FORBIDDEN');
  }

  // Determine initial curation status:
  // Private Vault items are ALWAYS kept hidden from public guests.
  // If blur filter is ON and blurScore < 35 (images only), mark as 'rejected_blur'.
  // Else if auto_publish is ON, mark as 'published'. Otherwise 'pending'.
  let status: PhotoRow['status'] = 'pending';
  if (isPrivateVault) {
    status = 'hidden';
  } else if (!isVideo && event.filter_enabled && meta.blurScore < 35) {
    status = 'rejected_blur';
  } else if (event.auto_publish) {
    status = 'published';
  }

  const effectiveUploaderName = isPrivateVault ? 'Private Vault' : meta.uploaderName;
  const effectiveSessionId = isPrivateVault ? null : sessionId;

  const hdStatus: PhotoRow['hd_status'] =
    !isVideo && event.hd_enabled && meta.hasHdPending ? 'pending' : 'none';
  const nowIso = new Date().toISOString();

  await env.DB.prepare(
    `INSERT INTO photos (
      id, event_id, client_id, r2_key, thumb_key, hd_key, hd_status,
      width, height, content_hash, captured_at, source, status,
      blur_score, uploader_name, session_id, created_at, moment, caption, hearts,
      media_type, content_type
    ) VALUES (?, ?, ?, ?, ?, NULL, ?, ?, ?, '', ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)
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
      effectiveUploaderName,
      effectiveSessionId,
      nowIso,
      meta.moment,
      meta.caption.trim(),
      mediaType,
      mime
    )
    .run();

  const saved = await env.DB.prepare(
    'SELECT * FROM photos WHERE event_id = ? AND client_id = ?'
  )
    .bind(eventId, meta.clientId)
    .first<PhotoRow>();

  return jsonResponse(
    {
      photo: saved
        ? {
            ...saved,
            media_type: saved.media_type === 'video' ? 'video' : 'image',
            content_type: saved.content_type || mime
          }
        : saved,
      duplicate: saved?.id !== photoId
    },
    201
  );
};
