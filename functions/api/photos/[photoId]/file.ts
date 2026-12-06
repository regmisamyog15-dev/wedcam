import { verifyGuestToken, sha256Hex, timingSafeEqualHex } from '../../../lib/crypto';
import { errorResponse, parseCookies, SECURITY_HEADERS } from '../../../lib/security';
import { Env, EventRow, PhotoRow } from '../../../lib/types';
import { getBlob } from '../../../lib/blobStore';

function normalizeGuestName(name: string): string {
  return name.replace(/&amp;/g, '&').trim();
}

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const { env, params, request } = context;
  const photoId = String(params.photoId || '');
  const photo = await env.DB.prepare('SELECT * FROM photos WHERE id = ?')
    .bind(photoId)
    .first<PhotoRow>();

  if (!photo || photo.status === 'deleted') {
    return errorResponse('Photo not found', 404);
  }

  const event = await env.DB.prepare('SELECT * FROM events WHERE id = ?')
    .bind(photo.event_id)
    .first<EventRow>();

  if (!event) return errorResponse('Event not found', 404);

  const url = new URL(request.url);
  const token = url.searchParams.get('t') || request.headers.get('X-Guest-Token') || '';
  const cookies = parseCookies(request.headers.get('Cookie'));
  const ownerCookie = cookies[`wc_owner_${event.id}`];

  let isOwner = false;
  if (ownerCookie) {
    const cookieHash = await sha256Hex(ownerCookie);
    isOwner = await timingSafeEqualHex(cookieHash, event.owner_key_hash);
  }

  // Also allow authenticated Couple Admin session (cookie or header) to view/download every photo
  if (!isOwner) {
    const adminCandidate =
      request.headers.get('X-Admin-Key') ||
      request.headers.get('ADMIN_KEY') ||
      cookies['wc_admin_session'] ||
      '';
    if (adminCandidate) {
      const expectedAdmin = env.ADMIN_KEY || 'super-secret-admin-key-nepal-2026';
      const [h1, h2] = await Promise.all([sha256Hex(adminCandidate), sha256Hex(expectedAdmin)]);
      if (await timingSafeEqualHex(h1, h2)) {
        isOwner = true;
      }
    }
  }

  let verifiedGuest = null;
  if (token) {
    verifiedGuest = await verifyGuestToken(token, event.token_secret, event.id);
  }

  if (!isOwner && !verifiedGuest) {
    return errorResponse('Unauthorized photo access', 401);
  }

  // Enforce photo visibility: Private Vault is strictly owner/admin only; guests can only view published photos (or their own uploads)
  if (!isOwner) {
    if (photo.moment === '__PRIVATE_VAULT__') {
      return errorResponse('Private vault media is owner-only', 403);
    }
    const guestName = normalizeGuestName(verifiedGuest?.name || url.searchParams.get('guest_name') || '');
    const uploaderName = normalizeGuestName(photo.uploader_name || '');
    const isOwnUpload = Boolean(
      (verifiedGuest?.sid && photo.session_id && photo.session_id === verifiedGuest.sid) ||
        (guestName && uploaderName === guestName)
    );
    const isPublished = event.gallery_state === 'published' && photo.status === 'published';
    if (!isPublished && !isOwnUpload) {
      return errorResponse('Photo not published yet', 403);
    }
  }

  const tier = url.searchParams.get('tier');
  const targetKey = tier === 'hd' && photo.hd_key ? photo.hd_key : photo.r2_key;
  const obj = await getBlob(env, targetKey);
  if (!obj) {
    return errorResponse('File object missing in storage', 404);
  }

  const contentType = photo.content_type || obj.contentType || 'image/jpeg';
  const rangeHeader = request.headers.get('Range');

  // Support HTTP byte ranges (required by Safari & Chrome <video> playback)
  if (rangeHeader) {
    const fullBuffer =
      obj.body instanceof ArrayBuffer
        ? obj.body
        : await new Response(obj.body).arrayBuffer();
    const totalLength = fullBuffer.byteLength;
    const match = /^bytes=(\d*)-(\d*)$/i.exec(rangeHeader.trim());

    if (match && totalLength > 0) {
      let start = match[1] ? Number(match[1]) : 0;
      let end = match[2] ? Number(match[2]) : totalLength - 1;

      if (!match[1] && match[2]) {
        const suffixLen = Number(match[2]);
        start = Math.max(0, totalLength - suffixLen);
        end = totalLength - 1;
      }

      end = Math.min(end, totalLength - 1);

      if (Number.isNaN(start) || Number.isNaN(end) || start < 0 || start >= totalLength || start > end) {
        return new Response(null, {
          status: 416,
          headers: {
            'Content-Range': `bytes */${totalLength}`,
            'Accept-Ranges': 'bytes',
            ...SECURITY_HEADERS
          }
        });
      }

      const slice = fullBuffer.slice(start, end + 1);
      return new Response(slice, {
        status: 206,
        headers: {
          'Content-Type': contentType,
          'Accept-Ranges': 'bytes',
          'Content-Range': `bytes ${start}-${end}/${totalLength}`,
          'Content-Length': String(slice.byteLength),
          'Cache-Control': 'private, max-age=86400',
          ...SECURITY_HEADERS
        }
      });
    }

    return new Response(fullBuffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Accept-Ranges': 'bytes',
        'Content-Length': String(totalLength),
        'Cache-Control': 'private, max-age=86400',
        ...SECURITY_HEADERS
      }
    });
  }

  const headers: Record<string, string> = {
    'Content-Type': contentType,
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'private, max-age=86400',
    ...SECURITY_HEADERS
  };
  if (obj.body instanceof ArrayBuffer) {
    headers['Content-Length'] = String(obj.body.byteLength);
  }

  return new Response(obj.body, {
    status: 200,
    headers
  });
};
