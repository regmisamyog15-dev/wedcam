import { z } from 'zod';
import { GuestbookPostSchema, PhotoHeartSchema } from '../../../lib/schemas';
import { generateId128, verifyGuestToken, sha256Hex, timingSafeEqualHex } from '../../../lib/crypto';
import { jsonResponse, errorResponse, parseCookies } from '../../../lib/security';
import { Env, EventRow, GuestbookRow } from '../../../lib/types';

const HeartDeltaSchema = z.union([z.literal(1), z.literal(-1)]).optional().default(1);

const PhotoHeartToggleSchema = PhotoHeartSchema.extend({
  delta: HeartDeltaSchema
});

const NoteHeartSchema = z.object({
  note_id: z.string().min(8),
  delta: HeartDeltaSchema
});

async function isAuthorized(request: Request, event: EventRow): Promise<boolean> {
  const url = new URL(request.url);
  const token = url.searchParams.get('t') || request.headers.get('X-Guest-Token') || '';
  if (token) {
    const v = await verifyGuestToken(token, event.token_secret, event.id);
    if (v) return true;
  }
  const cookies = parseCookies(request.headers.get('Cookie'));
  const ownerCookie = cookies[`wc_owner_${event.id}`];
  if (ownerCookie) {
    const h = await sha256Hex(ownerCookie);
    return timingSafeEqualHex(h, event.owner_key_hash);
  }
  return false;
}

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const { env, params, request } = context;
  const eventId = String(params.id || '');
  const event = await env.DB.prepare('SELECT * FROM events WHERE id = ?')
    .bind(eventId)
    .first<EventRow>();
  if (!event) return errorResponse('Event not found', 404);
  if (!(await isAuthorized(request, event))) return errorResponse('Unauthorized', 401);

  const notes = await env.DB.prepare(
    'SELECT * FROM guestbook WHERE event_id = ? ORDER BY created_at DESC LIMIT 200'
  )
    .bind(eventId)
    .all<GuestbookRow>();

  return jsonResponse({ notes: notes.results || [] });
};

export const onRequestPost: PagesFunction<Env> = async (context) => {
  const { env, params, request } = context;
  const eventId = String(params.id || '');
  const event = await env.DB.prepare('SELECT * FROM events WHERE id = ?')
    .bind(eventId)
    .first<EventRow>();
  if (!event) return errorResponse('Event not found', 404);
  if (!(await isAuthorized(request, event))) return errorResponse('Unauthorized', 401);

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;

  if (body.action === 'heart') {
    const parsed = PhotoHeartToggleSchema.safeParse(body);
    if (!parsed.success) return errorResponse('Invalid heart request', 400);
    await env.DB.prepare(
      'UPDATE photos SET hearts = MAX(0, COALESCE(hearts, 0) + ?) WHERE id = ? AND event_id = ?'
    )
      .bind(parsed.data.delta, parsed.data.photo_id, eventId)
      .run();
    const row = await env.DB.prepare('SELECT hearts FROM photos WHERE id = ? AND event_id = ?')
      .bind(parsed.data.photo_id, eventId)
      .first<{ hearts: number }>();
    return jsonResponse({ photo_id: parsed.data.photo_id, hearts: Math.max(0, row?.hearts ?? 0) });
  }

  if (body.action === 'heart_note') {
    const parsed = NoteHeartSchema.safeParse(body);
    if (!parsed.success) return errorResponse('Invalid note heart request', 400);
    await env.DB.prepare(
      'UPDATE guestbook SET hearts = MAX(0, COALESCE(hearts, 0) + ?) WHERE id = ? AND event_id = ?'
    )
      .bind(parsed.data.delta, parsed.data.note_id, eventId)
      .run();
    const row = await env.DB.prepare('SELECT hearts FROM guestbook WHERE id = ? AND event_id = ?')
      .bind(parsed.data.note_id, eventId)
      .first<{ hearts: number }>();
    return jsonResponse({ note_id: parsed.data.note_id, hearts: Math.max(0, row?.hearts ?? 0) });
  }

  const parsed = GuestbookPostSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse(parsed.error.issues[0]?.message || 'Invalid guestbook note', 400);
  }
  const id = generateId128();
  const createdAt = new Date().toISOString();
  const theme = parsed.data.theme || 'heirloom';
  const tag = (parsed.data.tag || 'Eternal Blessing').trim() || 'Eternal Blessing';

  await env.DB.prepare(
    'INSERT INTO guestbook (id, event_id, author_name, message, theme, tag, hearts, created_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?)'
  )
    .bind(id, eventId, parsed.data.author_name.trim(), parsed.data.message.trim(), theme, tag, createdAt)
    .run();

  return jsonResponse(
    {
      note: {
        id,
        event_id: eventId,
        author_name: parsed.data.author_name.trim(),
        message: parsed.data.message.trim(),
        theme,
        tag,
        hearts: 0,
        created_at: createdAt
      }
    },
    201
  );
};
