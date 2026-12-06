import { jsonResponse, errorResponse, parseCookies } from '../../../lib/security';
import { verifyGuestToken, sha256Hex, timingSafeEqualHex, signGuestToken } from '../../../lib/crypto';
import { findEventByIdOrSlug } from '../../../lib/eventLookup';
import {
  normalizeCustomAlbumTitle,
  normalizeEventType,
  parseCustomTags
} from '../../../lib/schemas';
import { Env } from '../../../lib/types';

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const { env, params, request } = context;
  const rawId = String(params.id || '');
  if (!rawId) return errorResponse('Missing event ID', 400);

  const event = await findEventByIdOrSlug(env, rawId);

  if (!event) {
    return errorResponse('Event not found', 404, 'NOT_FOUND');
  }
  const eventId = event.id;

  const url = new URL(request.url);
  const queryToken = url.searchParams.get('t') || request.headers.get('X-Guest-Token') || '';
  const cookies = parseCookies(request.headers.get('Cookie'));
  const ownerCookie = cookies[`wc_owner_${eventId}`];

  let isOwner = false;
  if (ownerCookie) {
    const cookieHash = await sha256Hex(ownerCookie);
    isOwner = await timingSafeEqualHex(cookieHash, event.owner_key_hash);
  }

  let verifiedPayload = null;
  if (queryToken) {
    verifiedPayload = await verifyGuestToken(queryToken, event.token_secret, eventId);
  }

  // Also issue a fresh guest token if accessed by owner or valid guest
  const freshToken =
    isOwner || verifiedPayload
      ? await signGuestToken(
          {
            eventId,
            exp: Date.parse(event.expires_at) || Date.now() + 30 * 86400 * 1000,
            name: verifiedPayload?.name,
            sid: verifiedPayload?.sid
          },
          event.token_secret
        )
      : null;

  // Check HttpOnly device lock cookie so clearing browser cache/localStorage still restores locked identity
  let lockedDevice: { device_id: string; display_name: string } | null = null;
  const cookieDevId = (cookies.wc_dev_lock || '').trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  if (cookieDevId.length >= 8) {
    const derivedSid = (await sha256Hex(`${eventId}:${cookieDevId}`)).slice(0, 32);
    const lockedRow = await env.DB.prepare('SELECT display_name FROM sessions WHERE id = ? AND event_id = ? LIMIT 1')
      .bind(derivedSid, eventId)
      .first<{ display_name: string }>();
    if (lockedRow?.display_name) {
      lockedDevice = { device_id: cookieDevId, display_name: lockedRow.display_name };
    }
  }

  // Lightweight live social proof counts (active guests & shared moments)
  const statsRow = await env.DB.prepare(
    `SELECT COUNT(*) AS photo_count, COUNT(DISTINCT uploader_name) AS guest_count
     FROM photos WHERE event_id = ? AND status != 'deleted'`
  )
    .bind(eventId)
    .first<{ photo_count: number; guest_count: number }>();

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
      payment_confirmed: !!event.payment_confirmed,
      test_mode: !!event.test_mode,
      expires_at: event.expires_at,
      custom_tags: parseCustomTags(event.custom_tags),
      custom_album_title: normalizeCustomAlbumTitle(event.custom_album_title),
      event_type: normalizeEventType(event.event_type)
    },
    stats: {
      active_guests: Number(statsRow?.guest_count || 0),
      total_photos: Number(statsRow?.photo_count || 0)
    },
    locked_device: lockedDevice,
    session: verifiedPayload
      ? {
          valid: true,
          name: verifiedPayload.name || null,
          sid: verifiedPayload.sid || null,
          token: freshToken
        }
      : isOwner
        ? { valid: true, isOwner: true, token: freshToken }
        : { valid: false }
  });
};
