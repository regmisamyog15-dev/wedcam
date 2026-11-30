import { AdminToggleEventSchema } from '../../lib/schemas';
import { timingSafeEqualHex, sha256Hex, signGuestToken } from '../../lib/crypto';
import { jsonResponse, errorResponse, parseCookies } from '../../lib/security';
import { Env, EventRow } from '../../lib/types';

async function verifyAdminKey(request: Request, env: Env): Promise<{ valid: boolean; keyUsed: string }> {
  const cookies = parseCookies(request.headers.get('Cookie'));
  const provided =
    request.headers.get('X-Admin-Key') ||
    request.headers.get('ADMIN_KEY') ||
    cookies['wc_admin_session'] ||
    '';
  const expected = env.ADMIN_KEY || 'super-secret-admin-key-nepal-2026';
  if (!provided) return { valid: false, keyUsed: '' };
  const h1 = await sha256Hex(provided);
  const h2 = await sha256Hex(expected);
  const valid = await timingSafeEqualHex(h1, h2);
  return { valid, keyUsed: provided };
}

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const { env, request } = context;
  const auth = await verifyAdminKey(request, env);
  if (!auth.valid) {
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
              SUM(CASE WHEN hd_status = 'done' THEN 1 ELSE 0 END) as hd_total,
              COUNT(DISTINCT uploader_name) as unique_uploaders,
              SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END) as published_cnt,
              SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending_cnt,
              SUM(CASE WHEN status = 'rejected_blur' THEN 1 ELSE 0 END) as blur_cnt,
              SUM(CASE WHEN status = 'hidden' THEN 1 ELSE 0 END) as hidden_cnt,
              SUM(COALESCE(hearts, 0)) as total_hearts
       FROM photos WHERE event_id = ? AND status != 'deleted'`
    )
      .bind(ev.id)
      .first<{
        total: number;
        hd_total: number;
        unique_uploaders: number;
        published_cnt: number;
        pending_cnt: number;
        blur_cnt: number;
        hidden_cnt: number;
        total_hearts: number;
      }>();

    const sessionRow = await env.DB.prepare(
      'SELECT COUNT(*) as cnt FROM sessions WHERE event_id = ?'
    )
      .bind(ev.id)
      .first<{ cnt: number }>();

    const faceRow = await env.DB.prepare(
      'SELECT COUNT(*) as cnt FROM faces WHERE event_id = ?'
    )
      .bind(ev.id)
      .first<{ cnt: number }>();

    const totalPhotos = countRow?.total || 0;
    const hdPhotos = countRow?.hd_total || 0;
    const tier1MB = Math.round(totalPhotos * 1.5 * 10) / 10;
    const hdMB = Math.round(hdPhotos * 5.5 * 10) / 10;
    const estimatedMB = Math.round((tier1MB + hdMB) * 10) / 10;
    const participants = Math.max(
      countRow?.unique_uploaders || 0,
      sessionRow?.cnt || 0
    );

    const expMs = Date.parse(ev.expires_at) || Date.now() + 30 * 86400 * 1000;
    const guestToken = await signGuestToken({ eventId: ev.id, exp: expMs }, ev.token_secret);

    enriched.push({
      id: ev.id,
      name: ev.name,
      couple_names: ev.couple_names,
      event_date: ev.event_date,
      gallery_state: ev.gallery_state,
      guest_count_expected: ev.guest_count_expected,
      participants_active: participants,
      price_per_guest: ev.price_per_guest,
      total_price_npr: ev.guest_count_expected * ev.price_per_guest,
      payment_confirmed: !!ev.payment_confirmed,
      test_mode: !!ev.test_mode,
      photo_count: totalPhotos,
      hd_count: hdPhotos,
      tier1_mb: tier1MB,
      hd_mb: hdMB,
      estimated_mb: estimatedMB,
      published_count: countRow?.published_cnt || 0,
      pending_count: countRow?.pending_cnt || 0,
      blur_count: countRow?.blur_cnt || 0,
      hidden_count: countRow?.hidden_cnt || 0,
      faces_indexed: faceRow?.cnt || 0,
      hearts_count: countRow?.total_hearts || 0,
      created_at: ev.created_at,
      expires_at: ev.expires_at,
      guest_url: `/e/${ev.id}?t=${encodeURIComponent(guestToken)}`,
      gallery_url: `/e/${ev.id}/gallery?t=${encodeURIComponent(guestToken)}`,
      live_url: `/e/${ev.id}/live?t=${encodeURIComponent(guestToken)}`,
      owner_url: `/e/${ev.id}/owner`
    });
  }

  // Global ceremony & blessings telemetry
  const momentRows = await env.DB.prepare(
    `SELECT COALESCE(moment, 'Reception') as moment, COUNT(*) as cnt
     FROM photos WHERE status != 'deleted' GROUP BY COALESCE(moment, 'Reception')`
  ).all<{ moment: string; cnt: number }>();

  const blessingRow = await env.DB.prepare(
    'SELECT COUNT(*) as cnt FROM guestbook'
  ).first<{ cnt: number }>();

  const url = new URL(request.url);
  const cookieAttrs = [
    `wc_admin_session=${encodeURIComponent(auth.keyUsed)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${7 * 86400}`
  ];
  if (url.protocol === 'https:') cookieAttrs.push('Secure');

  return jsonResponse(
    {
      events: enriched,
      telemetry: {
        r2_free_tier_gb: 10,
        moments: momentRows.results || [],
        total_blessings: blessingRow?.cnt || 0
      }
    },
    200,
    { 'Set-Cookie': cookieAttrs.join('; ') }
  );
};

export const onRequestPatch: PagesFunction<Env> = async (context) => {
  const { env, request } = context;
  const auth = await verifyAdminKey(request, env);
  if (!auth.valid) {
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
  const auth = await verifyAdminKey(request, env);
  if (!auth.valid) {
    return errorResponse('Forbidden: invalid ADMIN_KEY', 403, 'FORBIDDEN');
  }

  const url = new URL(request.url);
  if (url.searchParams.get('logout') === '1') {
    return jsonResponse(
      { logged_out: true },
      200,
      { 'Set-Cookie': 'wc_admin_session=; Path=/; HttpOnly; Max-Age=0' }
    );
  }

  const eventId = url.searchParams.get('event_id') || '';
  if (!eventId) return errorResponse('Missing event_id', 400);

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
    env.DB.prepare('DELETE FROM guestbook WHERE event_id = ?').bind(eventId),
    env.DB.prepare('DELETE FROM events WHERE id = ?').bind(eventId)
  ]);

  return jsonResponse({ force_deleted: eventId, deleted_r2_objects: deletedR2 });
};
