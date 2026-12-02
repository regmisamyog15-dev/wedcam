import { z } from 'zod';
import { generateId128, sha256Hex, timingSafeEqualHex, verifyGuestToken } from '../lib/crypto';
import { findEventByIdOrSlug } from '../lib/eventLookup';
import { errorResponse, jsonResponse, parseCookies } from '../lib/security';
import { Env, MediaThumbnailRow } from '../lib/types';

const MAX_DATA_URL_LENGTH = 480_000; // ~350 KB binary image as base64 data URL

const UpsertThumbnailSchema = z.object({
  scope: z.string().min(1).max(80).default('global'),
  slug_key: z.string().min(1).max(80),
  title: z.string().min(1).max(80),
  image_data: z
    .string()
    .min(20)
    .max(MAX_DATA_URL_LENGTH)
    .refine(
      (v) => /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v),
      'image_data must be a compressed JPEG, PNG, or WebP base64 data URL'
    )
});

const DeleteThumbnailSchema = z.object({
  scope: z.string().min(1).max(80).default('global'),
  slug_key: z.string().min(1).max(80)
});

function normalizeSlugKey(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[&+/]+/g, ' ')
    .replace(/[^a-z0-9\s-]+/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

async function resolveScope(env: Env, rawScope: string): Promise<{ scope: string; eventId: string | null }> {
  const trimmed = rawScope.trim();
  if (!trimmed || trimmed === 'global' || trimmed === 'seo' || trimmed === 'all') {
    return { scope: trimmed || 'global', eventId: null };
  }
  const ev = await findEventByIdOrSlug(env, trimmed);
  if (ev) {
    return { scope: ev.id, eventId: ev.id };
  }
  return { scope: trimmed, eventId: null };
}

async function isAuthorizedForThumbnails(
  request: Request,
  env: Env,
  eventId: string | null
): Promise<boolean> {
  const cookies = parseCookies(request.headers.get('Cookie'));

  // 1. Couple Studio passcode (X-Admin-Key or wc_admin_session cookie)
  const adminKey =
    request.headers.get('X-Admin-Key') ||
    request.headers.get('ADMIN_KEY') ||
    cookies['wc_admin_session'] ||
    '';
  if (adminKey) {
    const expected = env.ADMIN_KEY || 'super-secret-admin-key-nepal-2026';
    const [h1, h2] = await Promise.all([sha256Hex(adminKey), sha256Hex(expected)]);
    if (await timingSafeEqualHex(h1, h2)) return true;
  }

  // 2. Owner cookie or X-Owner-Key header (for target event, or any owned event on this client site)
  const ownerHeader = request.headers.get('X-Owner-Key') || '';
  if (eventId) {
    const ev = await findEventByIdOrSlug(env, eventId);
    if (ev) {
      const candidateOwner = ownerHeader || cookies[`wc_owner_${ev.id}`] || '';
      if (candidateOwner) {
        const h = await sha256Hex(candidateOwner);
        if (await timingSafeEqualHex(h, ev.owner_key_hash)) return true;
      }
      const guestToken = request.headers.get('X-Guest-Token') || '';
      if (guestToken && candidateOwner) {
        const verified = await verifyGuestToken(guestToken, ev.token_secret, ev.id);
        if (verified) return true;
      }
    }
  } else {
    // Check if the caller holds a valid owner cookie for any event on this site
    const ownerCookieKeys = Object.keys(cookies).filter((k) => k.startsWith('wc_owner_'));
    for (const cookieName of ownerCookieKeys) {
      const eid = cookieName.slice('wc_owner_'.length);
      const val = cookies[cookieName];
      if (!eid || !val) continue;
      const ev = await findEventByIdOrSlug(env, eid);
      if (ev) {
        const h = await sha256Hex(val);
        if (await timingSafeEqualHex(h, ev.owner_key_hash)) return true;
      }
    }
  }

  return false;
}

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const { env, request } = context;
  const url = new URL(request.url);
  const rawScope = url.searchParams.get('scope') || 'all';
  const includeGlobal = url.searchParams.get('include_global') === '1';

  const { scope } = await resolveScope(env, rawScope);

  let rows: MediaThumbnailRow[] = [];
  if (scope === 'all') {
    const res = await env.DB.prepare(
      'SELECT id, scope, slug_key, title, image_data, updated_at FROM media_thumbnails ORDER BY updated_at DESC LIMIT 200'
    ).all<MediaThumbnailRow>();
    rows = res.results || [];
  } else if (includeGlobal && scope !== 'global' && scope !== 'seo') {
    const res = await env.DB.prepare(
      `SELECT id, scope, slug_key, title, image_data, updated_at
       FROM media_thumbnails
       WHERE scope = ? OR scope = 'global'
       ORDER BY CASE WHEN scope = ? THEN 0 ELSE 1 END, updated_at DESC
       LIMIT 200`
    )
      .bind(scope, scope)
      .all<MediaThumbnailRow>();
    rows = res.results || [];
  } else {
    const res = await env.DB.prepare(
      'SELECT id, scope, slug_key, title, image_data, updated_at FROM media_thumbnails WHERE scope = ? ORDER BY updated_at DESC LIMIT 200'
    )
      .bind(scope)
      .all<MediaThumbnailRow>();
    rows = res.results || [];
  }

  return jsonResponse({ thumbnails: rows });
};

export const onRequestPost: PagesFunction<Env> = async (context) => {
  const { env, request } = context;
  const body = await request.json().catch(() => null);
  const parsed = UpsertThumbnailSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse(parsed.error.issues[0]?.message || 'Invalid thumbnail payload', 400);
  }

  const { scope, eventId } = await resolveScope(env, parsed.data.scope);
  if (!(await isAuthorizedForThumbnails(request, env, eventId))) {
    return errorResponse('Unauthorized thumbnail upload', 401, 'UNAUTHORIZED');
  }

  const slugKey = normalizeSlugKey(parsed.data.slug_key);
  if (!slugKey) return errorResponse('Invalid slug_key', 400);

  const id = generateId128();
  const title = parsed.data.title.trim();
  const updatedAt = new Date().toISOString();

  await env.DB.prepare(
    `INSERT INTO media_thumbnails (id, scope, slug_key, title, image_data, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(scope, slug_key) DO UPDATE SET
       title = excluded.title,
       image_data = excluded.image_data,
       updated_at = excluded.updated_at`
  )
    .bind(id, scope, slugKey, title, parsed.data.image_data, updatedAt)
    .run();

  const saved = await env.DB.prepare(
    'SELECT id, scope, slug_key, title, image_data, updated_at FROM media_thumbnails WHERE scope = ? AND slug_key = ?'
  )
    .bind(scope, slugKey)
    .first<MediaThumbnailRow>();

  return jsonResponse({ thumbnail: saved }, 200);
};

export const onRequestDelete: PagesFunction<Env> = async (context) => {
  const { env, request } = context;
  const url = new URL(request.url);
  const jsonBody = await request.json().catch(() => null);
  const rawPayload =
    jsonBody && typeof jsonBody === 'object'
      ? jsonBody
      : {
          scope: url.searchParams.get('scope') || 'global',
          slug_key: url.searchParams.get('slug_key') || ''
        };

  const parsed = DeleteThumbnailSchema.safeParse(rawPayload);
  if (!parsed.success) {
    return errorResponse('Missing scope or slug_key', 400);
  }

  const { scope, eventId } = await resolveScope(env, parsed.data.scope);
  if (!(await isAuthorizedForThumbnails(request, env, eventId))) {
    return errorResponse('Unauthorized thumbnail delete', 401, 'UNAUTHORIZED');
  }

  const slugKey = normalizeSlugKey(parsed.data.slug_key);
  await env.DB.prepare('DELETE FROM media_thumbnails WHERE scope = ? AND slug_key = ?')
    .bind(scope, slugKey)
    .run();

  return jsonResponse({ deleted: true, scope, slug_key: slugKey });
};
