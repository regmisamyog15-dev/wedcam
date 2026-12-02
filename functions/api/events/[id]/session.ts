import { GuestSessionSchema } from '../../../lib/schemas';
import { generateId128, sha256Hex, signGuestToken, verifyGuestToken } from '../../../lib/crypto';
import { findEventByIdOrSlug } from '../../../lib/eventLookup';
import { jsonResponse, errorResponse, parseCookies } from '../../../lib/security';
import { Env } from '../../../lib/types';

export const onRequestPost: PagesFunction<Env> = async (context) => {
  const { env, params, request } = context;
  const rawId = String(params.id || '');
  const event = await findEventByIdOrSlug(env, rawId);

  if (!event) return errorResponse('Event not found', 404, 'NOT_FOUND');
  const eventId = event.id;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse('Invalid JSON', 400);
  }

  const parsed = GuestSessionSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse(parsed.error.issues[0]?.message || 'Invalid session input', 400);
  }

  const { display_name, token, consent_face, device_id } = parsed.data;
  const verified = await verifyGuestToken(token, event.token_secret, eventId);
  if (!verified) {
    return errorResponse('Invalid or expired event token', 401, 'INVALID_TOKEN');
  }

  // Prefer server-set HttpOnly device cookie so clearing browser cache / localStorage
  // still resolves to the exact same locked device ID on this browser.
  const cookies = parseCookies(request.headers.get('Cookie'));
  const cookieDevId = (cookies.wc_dev_lock || '').trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  const bodyDevId = device_id ? device_id.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) : '';
  const effectiveDeviceId = cookieDevId.length >= 8 ? cookieDevId : bodyDevId;

  // Derive a constant, deterministic per-event session ID from device_id so a device keeps its
  // locked ID forever on this event without colliding with other events.
  const derivedSessionId = effectiveDeviceId ? (await sha256Hex(`${eventId}:${effectiveDeviceId}`)).slice(0, 32) : '';
  const sessionId = verified.sid || derivedSessionId || generateId128();

  // If this device already locked a session row on this event, preserve its locked display_name
  const existingRow = await env.DB.prepare('SELECT display_name FROM sessions WHERE id = ? AND event_id = ?')
    .bind(sessionId, eventId)
    .first<{ display_name: string }>();

  const cleanName = existingRow?.display_name || display_name.trim().replace(/[<>]/g, '').slice(0, 60) || 'Guest';
  const exp = Date.parse(event.expires_at) || Date.now() + 30 * 86400 * 1000;

  const installToken = await signGuestToken(
    {
      eventId,
      exp,
      name: cleanName,
      sid: sessionId
    },
    event.token_secret
  );

  const tokenHash = await sha256Hex(installToken);
  const nowIso = new Date().toISOString();

  await env.DB.prepare(
    `INSERT INTO sessions (id, event_id, token_hash, display_name, consent_face, upload_count, created_at)
     VALUES (?, ?, ?, ?, ?, 0, ?)
     ON CONFLICT(id) DO UPDATE SET
       token_hash = excluded.token_hash,
       consent_face = excluded.consent_face`
  )
    .bind(sessionId, eventId, tokenHash, cleanName, consent_face ? 1 : 0, nowIso)
    .run();

  const headers: Record<string, string> = {};
  if (effectiveDeviceId && effectiveDeviceId.length >= 8) {
    const isHttps = new URL(request.url).protocol === 'https:';
    headers['Set-Cookie'] = `wc_dev_lock=${encodeURIComponent(effectiveDeviceId)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000${isHttps ? '; Secure' : ''}`;
  }

  return jsonResponse(
    {
      session_id: sessionId,
      device_id: effectiveDeviceId || sessionId,
      display_name: cleanName,
      consent_face: !!consent_face,
      install_token: installToken,
      manifest_url: `/api/events/${rawId}/manifest.webmanifest?it=${encodeURIComponent(installToken)}`
    },
    200,
    headers
  );
};
