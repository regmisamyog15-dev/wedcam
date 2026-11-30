import { sha256Hex, timingSafeEqualHex } from '../../../lib/crypto';
import { jsonResponse, errorResponse, parseCookies } from '../../../lib/security';
import { Env, EventRow } from '../../../lib/types';

export const onRequestPost: PagesFunction<Env> = async (context) => {
  const { env, params, request } = context;
  const eventId = String(params.id || '');
  const event = await env.DB.prepare('SELECT * FROM events WHERE id = ?')
    .bind(eventId)
    .first<EventRow>();

  if (!event) return errorResponse('Event not found', 404);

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
