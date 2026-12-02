import { z } from 'zod';
import { sha256Hex, timingSafeEqualHex } from '../../lib/crypto';
import { findEventByIdOrSlug } from '../../lib/eventLookup';
import { errorResponse, jsonResponse, parseCookies } from '../../lib/security';
import { deleteBlob } from '../../lib/blobStore';
import { Env, PhotoRow } from '../../lib/types';

interface AdminPhotoRow extends PhotoRow {
  couple_names?: string;
  event_slug?: string | null;
  gallery_state?: string;
}

const PublishAllSchema = z.object({
  action: z.literal('publish_all'),
  event_id: z.string().min(1).optional()
});

const CuratePhotosSchema = z.object({
  action: z.literal('curate'),
  photo_ids: z.array(z.string().min(4)).min(1).max(500),
  status: z.enum(['published', 'hidden', 'deleted'])
});

async function verifyAdminKey(request: Request, env: Env): Promise<{ valid: boolean; keyUsed: string }> {
  const cookies = parseCookies(request.headers.get('Cookie'));
  const provided =
    request.headers.get('X-Admin-Key') ||
    request.headers.get('ADMIN_KEY') ||
    cookies['wc_admin_session'] ||
    '';
  const expected = env.ADMIN_KEY || 'super-secret-admin-key-nepal-2026';
  if (!provided) return { valid: false, keyUsed: '' };
  const [h1, h2] = await Promise.all([sha256Hex(provided), sha256Hex(expected)]);
  const valid = await timingSafeEqualHex(h1, h2);
  return { valid, keyUsed: provided };
}

function buildAdminCookieHeader(request: Request, keyUsed: string): Record<string, string> {
  const url = new URL(request.url);
  const attrs = [
    `wc_admin_session=${encodeURIComponent(keyUsed)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${30 * 86400}`
  ];
  if (url.protocol === 'https:') attrs.push('Secure');
  return { 'Set-Cookie': attrs.join('; ') };
}

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const { env, request } = context;
  const auth = await verifyAdminKey(request, env);
  if (!auth.valid) {
    return errorResponse('Forbidden: invalid ADMIN_KEY', 403, 'FORBIDDEN');
  }

  const url = new URL(request.url);
  const rawEventId = (url.searchParams.get('event_id') || '').trim();

  let rows: AdminPhotoRow[] = [];
  if (rawEventId && rawEventId !== 'ALL') {
    const ev = await findEventByIdOrSlug(env, rawEventId);
    const resolvedId = ev ? ev.id : rawEventId;
    const res = await env.DB.prepare(
      `SELECT p.*, e.couple_names, e.slug AS event_slug, e.gallery_state
       FROM photos p
       LEFT JOIN events e ON e.id = p.event_id
       WHERE p.event_id = ? AND p.status != 'deleted'
       ORDER BY p.created_at DESC
       LIMIT 500`
    )
      .bind(resolvedId)
      .all<AdminPhotoRow>();
    rows = res.results || [];
  } else {
    const res = await env.DB.prepare(
      `SELECT p.*, e.couple_names, e.slug AS event_slug, e.gallery_state
       FROM photos p
       LEFT JOIN events e ON e.id = p.event_id
       WHERE p.status != 'deleted'
       ORDER BY p.created_at DESC
       LIMIT 500`
    ).all<AdminPhotoRow>();
    rows = res.results || [];
  }

  return jsonResponse({ photos: rows }, 200, buildAdminCookieHeader(request, auth.keyUsed));
};

export const onRequestPost: PagesFunction<Env> = async (context) => {
  const { env, request } = context;
  const auth = await verifyAdminKey(request, env);
  if (!auth.valid) {
    return errorResponse('Forbidden: invalid ADMIN_KEY', 403, 'FORBIDDEN');
  }

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') {
    return errorResponse('Invalid JSON payload', 400);
  }

  const action = (body as { action?: unknown }).action;

  if (action === 'publish_all') {
    const parsed = PublishAllSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse('Invalid publish_all payload', 400);
    }

    const rawEventId = parsed.data.event_id?.trim();
    if (rawEventId && rawEventId !== 'ALL') {
      const ev = await findEventByIdOrSlug(env, rawEventId);
      if (!ev) return errorResponse('Event not found', 404);
      await env.DB.batch([
        env.DB.prepare(
          `UPDATE events SET gallery_state = 'published', auto_publish = 1 WHERE id = ?`
        ).bind(ev.id),
        env.DB.prepare(
          `UPDATE photos SET status = 'published' WHERE event_id = ? AND status IN ('pending', 'rejected_blur')`
        ).bind(ev.id)
      ]);
      return jsonResponse(
        { published: true, event_id: ev.id },
        200,
        buildAdminCookieHeader(request, auth.keyUsed)
      );
    }

    await env.DB.batch([
      env.DB.prepare(`UPDATE events SET gallery_state = 'published', auto_publish = 1`),
      env.DB.prepare(`UPDATE photos SET status = 'published' WHERE status IN ('pending', 'rejected_blur')`)
    ]);

    return jsonResponse(
      { published: true, event_id: 'ALL' },
      200,
      buildAdminCookieHeader(request, auth.keyUsed)
    );
  }

  if (action === 'curate') {
    const parsed = CuratePhotosSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse('Invalid curate payload', 400);
    }

    const { photo_ids, status } = parsed.data;

    if (status === 'deleted') {
      for (const pid of photo_ids) {
        const p = await env.DB.prepare('SELECT id, r2_key, hd_key FROM photos WHERE id = ?')
          .bind(pid)
          .first<{ id: string; r2_key: string; hd_key: string | null }>();
        if (p) {
          await deleteBlob(env, p.hd_key ? [p.r2_key, p.hd_key] : p.r2_key);
        }
      }
      const stmts = photo_ids.flatMap((pid) => [
        env.DB.prepare('DELETE FROM faces WHERE photo_id = ?').bind(pid),
        env.DB.prepare(`UPDATE photos SET status = 'deleted' WHERE id = ?`).bind(pid)
      ]);
      await env.DB.batch(stmts);
      return jsonResponse(
        { updated: photo_ids.length, status },
        200,
        buildAdminCookieHeader(request, auth.keyUsed)
      );
    }

    const stmts = photo_ids.map((pid) =>
      env.DB.prepare('UPDATE photos SET status = ? WHERE id = ?').bind(status, pid)
    );
    await env.DB.batch(stmts);

    return jsonResponse(
      { updated: photo_ids.length, status },
      200,
      buildAdminCookieHeader(request, auth.keyUsed)
    );
  }

  return errorResponse('Unsupported action', 400);
};
