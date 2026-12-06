import { z } from 'zod';
import { verifyGuestToken, sha256Hex, timingSafeEqualHex } from '../../../lib/crypto';
import { findEventByIdOrSlug } from '../../../lib/eventLookup';
import {
  normalizeCustomAlbumTitle,
  normalizeEventType,
  parseCustomTags
} from '../../../lib/schemas';
import { jsonResponse, errorResponse, parseCookies } from '../../../lib/security';
import { Env, PhotoRow } from '../../../lib/types';
import { deleteBlob } from '../../../lib/blobStore';

const DeletePhotosSchema = z.object({
  photo_id: z.string().min(8).optional(),
  photo_ids: z.array(z.string().min(8)).min(1).max(200).optional(),
  delete_all_mine: z.boolean().optional(),
  uploader_name: z.string().max(60).optional()
});

export const GUEST_DELETE_WINDOW_MS = 7 * 24 * 60 * 60 * 1000; // Guests may delete own uploads for 7 days only

function normalizeGuestName(name: string): string {
  return name.replace(/&amp;/g, '&').trim();
}

export function isWithinGuestDeleteWindow(
  p: Pick<PhotoRow, 'created_at' | 'captured_at'>,
  nowMs = Date.now()
): boolean {
  const ts = Date.parse(p.created_at || p.captured_at || '');
  if (!Number.isFinite(ts)) return true;
  return nowMs - ts <= GUEST_DELETE_WINDOW_MS;
}

function isPhotoOwnedByGuest(p: PhotoRow, guestSid: string, guestName: string): boolean {
  const normGuest = normalizeGuestName(guestName);
  const normUploader = normalizeGuestName(p.uploader_name || '');
  return Boolean(
    (guestSid && p.session_id && p.session_id === guestSid) ||
      (normGuest && normUploader === normGuest)
  );
}

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const { env, params, request } = context;
  const event = await findEventByIdOrSlug(env, String(params.id || ''));

  if (!event) return errorResponse('Event not found', 404);
  const eventId = event.id;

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
  const guestName = normalizeGuestName(verifiedGuest?.name || url.searchParams.get('guest_name') || '');
  const guestSid = verifiedGuest?.sid || '';

  let photos: PhotoRow[] = [];

  if (event.gallery_state === 'published' || isOwner) {
    if (uploaderFilter && uploaderFilter !== 'ALL') {
      const res = await env.DB.prepare(
        `SELECT * FROM photos
         WHERE event_id = ? AND status = 'published' AND COALESCE(moment, '') != '__PRIVATE_VAULT__' AND uploader_name = ?
         ORDER BY captured_at DESC LIMIT 500`
      )
        .bind(eventId, uploaderFilter)
        .all<PhotoRow>();
      photos = res.results || [];
    } else {
      const res = await env.DB.prepare(
        `SELECT * FROM photos
         WHERE event_id = ? AND status = 'published' AND COALESCE(moment, '') != '__PRIVATE_VAULT__'
         ORDER BY captured_at DESC LIMIT 500`
      )
        .bind(eventId)
        .all<PhotoRow>();
      photos = res.results || [];
    }
  } else {
    const res = await env.DB.prepare(
      `SELECT * FROM photos
       WHERE event_id = ? AND status != 'deleted' AND COALESCE(moment, '') != '__PRIVATE_VAULT__'
         AND (
           (? != '' AND session_id = ?)
           OR (? != '' AND TRIM(REPLACE(uploader_name, '&amp;', '&')) = ?)
         )
       ORDER BY captured_at DESC LIMIT 200`
    )
      .bind(eventId, guestSid, guestSid, guestName, guestName)
      .all<PhotoRow>();
    photos = res.results || [];
  }

  const nowMs = Date.now();
  const uploaderSet = new Set<string>();
  const enrichedPhotos = photos.map((p) => {
    uploaderSet.add(p.uploader_name);
    const isMine = isPhotoOwnedByGuest(p, guestSid, guestName);
    const mediaType: 'image' | 'video' = p.media_type === 'video' ? 'video' : 'image';
    const contentType = p.content_type || (mediaType === 'video' ? 'video/mp4' : 'image/jpeg');
    return {
      ...p,
      media_type: mediaType,
      content_type: contentType,
      is_mine: isMine,
      can_delete: isMine && isWithinGuestDeleteWindow(p, nowMs)
    };
  });

  return jsonResponse({
    event_id: event.id,
    slug: event.slug || null,
    gallery_state: event.gallery_state,
    face_search_enabled: !!event.face_search_enabled,
    hd_enabled: !!event.hd_enabled,
    couple_names: event.couple_names,
    custom_tags: parseCustomTags(event.custom_tags),
    custom_album_title: normalizeCustomAlbumTitle(event.custom_album_title),
    event_type: normalizeEventType(event.event_type),
    photos: enrichedPhotos,
    uploaders: Array.from(uploaderSet)
  });
};

async function purgePhotoRow(env: Env, p: PhotoRow): Promise<void> {
  await deleteBlob(env, p.hd_key ? [p.r2_key, p.hd_key] : p.r2_key);
  await env.DB.batch([
    env.DB.prepare('DELETE FROM faces WHERE photo_id = ?').bind(p.id),
    env.DB.prepare(`UPDATE photos SET status = 'deleted' WHERE id = ?`).bind(p.id)
  ]);
}

export const onRequestDelete: PagesFunction<Env> = async (context) => {
  const { env, params, request } = context;
  const event = await findEventByIdOrSlug(env, String(params.id || ''));

  if (!event) return errorResponse('Event not found', 404);
  const eventId = event.id;

  const token = request.headers.get('X-Guest-Token') || '';
  const verifiedGuest = token ? await verifyGuestToken(token, event.token_secret, eventId) : null;
  if (!verifiedGuest) return errorResponse('Unauthorized', 401);

  const rawBody = await request.json().catch(() => null);
  const parsed = DeletePhotosSchema.safeParse(rawBody);
  if (!parsed.success) return errorResponse('Invalid delete payload', 400);

  const body = parsed.data;
  const guestName = normalizeGuestName(verifiedGuest.name || body.uploader_name || '');
  const guestSid = verifiedGuest.sid || '';

  const nowMs = Date.now();

  if (body.photo_id) {
    const p = await env.DB.prepare('SELECT * FROM photos WHERE id = ? AND event_id = ?')
      .bind(body.photo_id, eventId)
      .first<PhotoRow>();
    if (!p || p.status === 'deleted') return errorResponse('Photo not found', 404);
    if (!isPhotoOwnedByGuest(p, guestSid, guestName)) {
      return errorResponse('Cannot delete another guest’s photo', 403, 'FORBIDDEN');
    }
    if (!isWithinGuestDeleteWindow(p, nowMs)) {
      return errorResponse(
        'Uploads older than 7 days are permanently preserved in the wedding archive and cannot be deleted by guests.',
        403,
        'DELETE_WINDOW_EXPIRED'
      );
    }
    await purgePhotoRow(env, p);
    return jsonResponse({ deleted: 1, deleted_ids: [p.id] });
  }

  if (body.photo_ids && body.photo_ids.length > 0) {
    const deletedIds: string[] = [];
    let skippedLocked = 0;
    for (const pid of body.photo_ids) {
      const p = await env.DB.prepare('SELECT * FROM photos WHERE id = ? AND event_id = ?')
        .bind(pid, eventId)
        .first<PhotoRow>();
      if (p && p.status !== 'deleted' && isPhotoOwnedByGuest(p, guestSid, guestName)) {
        if (!isWithinGuestDeleteWindow(p, nowMs)) {
          skippedLocked++;
          continue;
        }
        await purgePhotoRow(env, p);
        deletedIds.push(p.id);
      }
    }
    if (deletedIds.length === 0) {
      if (skippedLocked > 0) {
        return errorResponse(
          'Uploads older than 7 days are permanently preserved in the wedding archive and cannot be deleted by guests.',
          403,
          'DELETE_WINDOW_EXPIRED'
        );
      }
      return errorResponse('No matching photos owned by this guest were found', 403, 'FORBIDDEN');
    }
    return jsonResponse({ deleted: deletedIds.length, deleted_ids: deletedIds, skipped_locked: skippedLocked });
  }

  if (body.delete_all_mine) {
    const mine = await env.DB.prepare(
      `SELECT * FROM photos WHERE event_id = ? AND status != 'deleted'
       AND ((? != '' AND session_id = ?) OR (? != '' AND TRIM(REPLACE(uploader_name, '&amp;', '&')) = ?))`
    )
      .bind(eventId, guestSid, guestSid, guestName, guestName)
      .all<PhotoRow>();

    const rows = mine.results || [];
    const deletable = rows.filter((p) => isWithinGuestDeleteWindow(p, nowMs));
    const skippedLocked = rows.length - deletable.length;
    for (const p of deletable) {
      await purgePhotoRow(env, p);
    }
    return jsonResponse({
      deleted: deletable.length,
      deleted_ids: deletable.map((r) => r.id),
      skipped_locked: skippedLocked
    });
  }

  return errorResponse('Specify photo_id, photo_ids, or delete_all_mine', 400);
};
