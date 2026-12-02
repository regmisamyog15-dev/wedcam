import { signGuestToken } from '../../lib/crypto';
import { generateUniqueSlug, getEventRouteKey } from '../../lib/eventLookup';
import { jsonResponse } from '../../lib/security';
import { Env, EventRow } from '../../lib/types';

interface FeaturedEventRow extends EventRow {
  photo_count: number;
  guest_count: number;
}

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const { env } = context;

  const row = await env.DB.prepare(
    `SELECT e.*,
            (SELECT COUNT(*) FROM photos p WHERE p.event_id = e.id AND p.status IN ('pending', 'published')) AS photo_count,
            (SELECT COUNT(DISTINCT p.uploader_name) FROM photos p WHERE p.event_id = e.id AND p.status != 'deleted') AS guest_count
     FROM events e
     ORDER BY
       (CASE WHEN (SELECT COUNT(*) FROM photos p WHERE p.event_id = e.id AND p.status IN ('pending', 'published')) > 0 THEN 1 ELSE 0 END) DESC,
       COALESCE(
         (SELECT MAX(p.created_at) FROM photos p WHERE p.event_id = e.id AND p.status IN ('pending', 'published')),
         e.created_at
       ) DESC,
       e.created_at DESC
     LIMIT 1`
  ).first<FeaturedEventRow>();

  if (!row) {
    return jsonResponse({ event: null });
  }

  const expiresMs = Date.parse(row.expires_at);
  const exp = Math.max(Date.now() + 7 * 86400 * 1000, Number.isNaN(expiresMs) ? 0 : expiresMs);
  const guestToken = await signGuestToken({ eventId: row.id, exp }, row.token_secret);

  // Auto-backfill a clean human slug if an older DB event had no slug yet
  if (!row.slug || !row.slug.trim()) {
    try {
      const freshSlug = await generateUniqueSlug(env, row.couple_names, row.id);
      await env.DB.prepare('UPDATE events SET slug = ? WHERE id = ?').bind(freshSlug, row.id).run();
      row.slug = freshSlug;
    } catch {
      // Non-fatal fallback
    }
  }
  const routeKey = getEventRouteKey(row);

  return jsonResponse({
    event: {
      id: row.id,
      slug: row.slug || null,
      route_key: routeKey,
      name: row.name,
      couple_names: row.couple_names,
      event_date: row.event_date,
      gallery_state: row.gallery_state,
      photo_count: Number(row.photo_count || 0),
      guest_count: Number(row.guest_count || 0),
      guest_token: guestToken
    }
  });
};
