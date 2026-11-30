import { SaveFacesSchema } from '../../../lib/schemas';
import { generateId128, verifyGuestToken, sha256Hex, timingSafeEqualHex } from '../../../lib/crypto';
import { jsonResponse, errorResponse, parseCookies } from '../../../lib/security';
import { Env, EventRow } from '../../../lib/types';

interface FaceRow {
  id: string;
  photo_id: string;
  event_id: string;
  embedding: ArrayBuffer;
  box_json: string;
}

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const { env, params, request } = context;
  const eventId = String(params.id || '');
  const event = await env.DB.prepare('SELECT * FROM events WHERE id = ?')
    .bind(eventId)
    .first<EventRow>();

  if (!event) return errorResponse('Event not found', 404);
  if (!event.face_search_enabled) {
    return jsonResponse({ faces: [], face_search_enabled: false });
  }

  const url = new URL(request.url);
  const token = url.searchParams.get('t') || request.headers.get('X-Guest-Token') || '';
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

  const page = Math.max(1, Number(url.searchParams.get('page') || '1'));
  const limit = Math.min(2000, Math.max(1, Number(url.searchParams.get('limit') || '1000')));
  const offset = (page - 1) * limit;

  const rows = await env.DB.prepare(
    `SELECT f.id, f.photo_id, f.event_id, f.embedding, f.box_json
     FROM faces f
     JOIN photos p ON p.id = f.photo_id
     WHERE f.event_id = ? AND p.status != 'deleted'
     LIMIT ? OFFSET ?`
  )
    .bind(eventId, limit, offset)
    .all<FaceRow>();

  const faces = (rows.results || []).map((r) => {
    const int8 = new Int8Array(r.embedding);
    return {
      id: r.id,
      photo_id: r.photo_id,
      event_id: r.event_id,
      embedding: Array.from(int8),
      box: JSON.parse(r.box_json || '{"x":0,"y":0,"width":1,"height":1}')
    };
  });

  return jsonResponse({
    faces,
    page,
    limit
  });
};

export const onRequestPost: PagesFunction<Env> = async (context) => {
  const { env, params, request } = context;
  const eventId = String(params.id || '');
  const event = await env.DB.prepare('SELECT * FROM events WHERE id = ?')
    .bind(eventId)
    .first<EventRow>();

  if (!event) return errorResponse('Event not found', 404);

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

  const body = await request.json().catch(() => null);
  const parsed = SaveFacesSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse(parsed.error.issues[0]?.message || 'Invalid face payload', 400);
  }

  const { photo_id, faces } = parsed.data;

  // Replace existing face rows for this photo_id so re-scans are idempotent
  await env.DB.prepare('DELETE FROM faces WHERE photo_id = ? AND event_id = ?')
    .bind(photo_id, eventId)
    .run();

  if (faces.length > 0) {
    const stmts = faces.map((f) => {
      const id = generateId128();
      const int8 = new Int8Array(f.embedding);
      return env.DB.prepare(
        'INSERT INTO faces (id, photo_id, event_id, embedding, box_json) VALUES (?, ?, ?, ?, ?)'
      ).bind(id, photo_id, eventId, int8.buffer, JSON.stringify(f.box));
    });
    await env.DB.batch(stmts);
  }

  return jsonResponse({ saved: faces.length, photo_id }, 201);
};
