import { AdminToggleEventSchema } from '../../lib/schemas';
import { timingSafeEqualHex, sha256Hex } from '../../lib/crypto';
import { jsonResponse, errorResponse } from '../../lib/security';
import { Env, EventRow } from '../../lib/types';

async function verifyAdminKey(request: Request, env: Env): Promise<boolean> {
  const provided = request.headers.get('X-Admin-Key') || request.headers.get('ADMIN_KEY') || '';
  const expected = env.ADMIN_KEY || 'super-secret-admin-key-nepal-2026';
  if (!provided) return false;
  const h1 = await sha256Hex(provided);
  const h2 = await sha256Hex(expected);
  return timingSafeEqualHex(h1, h2);
}

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const { env, request } = context;
  if (!(await verifyAdminKey(request, env))) {
    return errorResponse('Forbidden: invalid ADMIN_KEY', 403, 'FORBIDDEN');
  }

  const eventsRes = await env.DB.prepare(
    'SELECT * FROM events ORDER BY created_at DESC LIMIT 200'
  ).all<EventRow>();

  const events = eventsRes.results || [];
  const enriched = [];

  for (const ev of events) {
    const countRow = await env.DB.prepare(
      `SELECT COUNT(*) as total,
              SUM(CASE WHEN hd_status = 'done' THEN 1 ELSE 0 END) as hd_total
       FROM photos WHERE event_id = ? AND status != 'deleted'`
    )
      .bind(ev.id)
      .first<{ total: number; hd_total: number }>();

    const totalPhotos = countRow?.total || 0;
    const hdPhotos = countRow?.hd_total || 0;
    const estimatedMB = Math.round((totalPhotos * 1.5 + hdPhotos * 5.5) * 10) / 10;

    enriched.push({
      id: ev.id,
      name: ev.name,
      couple_names: ev.couple_names,
      event_date: ev.event_date,
      gallery_state: ev.gallery_state,
      guest_count_expected: ev.guest_count_expected,
      price_per_guest: ev.price_per_guest,
      total_price_npr: ev.guest_count_expected * ev.price_per_guest,
      payment_confirmed: !!ev.payment_confirmed,
      test_mode: !!ev.test_mode,
      photo_count: totalPhotos,
      hd_count: hdPhotos,
      estimated_mb: estimatedMB,
      created_at: ev.created_at,
      expires_at: ev.expires_at
    });
  }

  return jsonResponse({ events: enriched });
};

export const onRequestPatch: PagesFunction<Env> = async (context) => {
  const { env, request } = context;
  if (!(await verifyAdminKey(request, env))) {
    return errorResponse('Forbidden: invalid ADMIN_KEY', 403, 'FORBIDDEN');
  }

  const body = await request.json().catch(() => null);
  const parsed = AdminToggleEventSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse('Invalid admin toggle payload', 400);
  }

  const { event_id, payment_confirmed, test_mode } = parsed.data;
  const ev = await env.DB.prepare('SELECT * FROM events WHERE id = ?')
    .bind(event_id)
    .first<EventRow>();
  if (!ev) return errorResponse('Event not found', 404);

  const nextPayment =
    payment_confirmed !== undefined ? (payment_confirmed ? 1 : 0) : ev.payment_confirmed;
  const nextTest = test_mode !== undefined ? (test_mode ? 1 : 0) : ev.test_mode;

  await env.DB.prepare('UPDATE events SET payment_confirmed = ?, test_mode = ? WHERE id = ?')
    .bind(nextPayment, nextTest, event_id)
    .run();

  return jsonResponse({
    event_id,
    payment_confirmed: !!nextPayment,
    test_mode: !!nextTest
  });
};

export const onRequestDelete: PagesFunction<Env> = async (context) => {
  const { env, request } = context;
  if (!(await verifyAdminKey(request, env))) {
    return errorResponse('Forbidden: invalid ADMIN_KEY', 403, 'FORBIDDEN');
  }

  const url = new URL(request.url);
  const eventId = url.searchParams.get('event_id') || '';
  if (!eventId) return errorResponse('Missing event_id', 400);

  // Batched R2 deletion under events/{eventId}/
  const prefix = `events/${eventId}/`;
  let cursor: string | undefined;
  let deletedR2 = 0;
  do {
    const listed = await env.BUCKET.list({ prefix, cursor, limit: 100 });
    if (listed.objects.length > 0) {
      const keys = listed.objects.map((o) => o.key);
      await env.BUCKET.delete(keys);
      deletedR2 += keys.length;
    }
    cursor = listed.truncated ? listed.cursor : undefined;
  } while (cursor);

  await env.DB.batch([
    env.DB.prepare('DELETE FROM faces WHERE event_id = ?').bind(eventId),
    env.DB.prepare('DELETE FROM photos WHERE event_id = ?').bind(eventId),
    env.DB.prepare('DELETE FROM sessions WHERE event_id = ?').bind(eventId),
    env.DB.prepare('DELETE FROM events WHERE id = ?').bind(eventId)
  ]);

  return jsonResponse({ force_deleted: eventId, deleted_r2_objects: deletedR2 });
};
