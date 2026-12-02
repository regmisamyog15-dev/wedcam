import { sha256Hex, timingSafeEqualHex } from '../../../lib/crypto';
import { findEventByIdOrSlug } from '../../../lib/eventLookup';
import { jsonResponse, errorResponse, parseCookies } from '../../../lib/security';
import { Env } from '../../../lib/types';

export const onRequestPost: PagesFunction<Env> = async (context) => {
  const { env, params, request } = context;
  const event = await findEventByIdOrSlug(env, String(params.id || ''));

  if (!event) return errorResponse('Event not found', 404);
  const eventId = event.id;

  let body: { key?: string } = {};
  try {
    body = (await request.json()) as { key?: string };
  } catch {
    // Allow cookie check
  }

  const cookies = parseCookies(request.headers.get('Cookie'));
  const candidateKey = body.key || cookies[`wc_owner_${eventId}`] || '';
  if (!candidateKey) {
    return errorResponse('Owner key required', 401, 'UNAUTHORIZED');
  }

  const candidateHash = await sha256Hex(candidateKey);
  const match = await timingSafeEqualHex(candidateHash, event.owner_key_hash);
  if (!match) {
    return errorResponse('Invalid owner key', 403, 'FORBIDDEN');
  }

  const url = new URL(request.url);
  const isSecure = url.protocol === 'https:';
  const cookieAttrs = [
    `wc_owner_${eventId}=${encodeURIComponent(candidateKey)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${30 * 86400}`
  ];
  if (isSecure) cookieAttrs.push('Secure');

  return jsonResponse(
    { authenticated: true, event_id: eventId },
    200,
    { 'Set-Cookie': cookieAttrs.join('; ') }
  );
};
