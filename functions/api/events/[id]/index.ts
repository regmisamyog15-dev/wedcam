import { jsonResponse, errorResponse, parseCookies } from '../../../lib/security';
import { verifyGuestToken, sha256Hex, timingSafeEqualHex, signGuestToken } from '../../../lib/crypto';
import { Env, EventRow } from '../../../lib/types';

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const { env, params, request } = context;
  const eventId = String(params.id || '');
  if (!eventId) return errorResponse('Missing event ID', 400);

  const event = await env.DB.prepare('SELECT * FROM events WHERE id = ?')
    .bind(eventId)
    .first<EventRow>();

  if (!event) {
    return errorResponse('Event not found', 404, 'NOT_FOUND');
  }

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

  return jsonResponse({
    event: {
      id: event.id,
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
      expires_at: event.expires_at
    },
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
