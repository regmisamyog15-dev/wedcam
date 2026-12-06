import { z } from 'zod';
import { sha256Hex, timingSafeEqualHex } from '../../lib/crypto';
import { findEventByIdOrSlug } from '../../lib/eventLookup';
import {
  CustomAlbumTitleSchema,
  CustomTagsSchema,
  EventTypeSchema,
  normalizeCustomAlbumTitle,
  normalizeEventType,
  parseCustomTags,
  sanitizeCustomTags
} from '../../lib/schemas';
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

const DeleteUploaderSchema = z.object({
  action: z.literal('delete_uploader'),
  uploader_name: z.string().trim().min(1).max(80),
  event_id: z.string().min(1).optional()
});

const HideUploaderSchema = z.object({
  action: z.literal('hide_uploader'),
  uploader_name: z.string().trim().min(1).max(80),
  event_id: z.string().min(1).optional()
});

const RenameUploaderSchema = z.object({
  action: z.literal('rename_uploader'),
  old_name: z.string().trim().min(1).max(80),
  new_name: z.string().trim().min(1).max(60),
  event_id: z.string().min(1).optional()
});

const AssignAlbumSchema = z.object({
  action: z.literal('assign_album'),
  photo_ids: z.array(z.string().min(4)).min(1).max(500),
  album_name: z.string().trim().min(1).max(40)
});

const PublishAlbumSchema = z.object({
  action: z.literal('publish_album'),
  album_name: z.string().trim().min(1).max(40),
  event_id: z.string().min(1).optional()
});

const DeleteBlessingSchema = z.object({
  action: z.literal('delete_blessing'),
  blessing_id: z.string().trim().min(1).max(120)
});

const UpdateWeddingSchema = z.object({
  action: z.literal('update_wedding'),
  event_id: z.string().trim().min(1).max(120),
  couple_names: z.string().trim().min(1).max(80).optional(),
  name: z.string().trim().min(1).max(80).optional(),
  event_date: z.string().trim().min(4).max(32).optional(),
  custom_tags: CustomTagsSchema.optional(),
  custom_album_title: CustomAlbumTitleSchema.optional(),
  event_type: EventTypeSchema.optional()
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

  const normalizedRows = rows.map((p) => {
    const mediaType: 'image' | 'video' = p.media_type === 'video' ? 'video' : 'image';
    return {
      ...p,
      media_type: mediaType,
      content_type: p.content_type || (mediaType === 'video' ? 'video/mp4' : 'image/jpeg')
    };
  });

  return jsonResponse({ photos: normalizedRows }, 200, buildAdminCookieHeader(request, auth.keyUsed));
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
          `UPDATE photos SET status = 'published' WHERE event_id = ? AND status IN ('pending', 'rejected_blur') AND COALESCE(moment, '') != '__PRIVATE_VAULT__'`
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
      env.DB.prepare(
        `UPDATE photos SET status = 'published' WHERE status IN ('pending', 'rejected_blur') AND COALESCE(moment, '') != '__PRIVATE_VAULT__'`
      )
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

  if (action === 'delete_uploader') {
    const parsed = DeleteUploaderSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse('Invalid delete_uploader payload', 400);
    }

    const { uploader_name, event_id } = parsed.data;
    const rawEventId = event_id?.trim();
    let resolvedEventId: string | null = null;
    if (rawEventId && rawEventId !== 'ALL') {
      const ev = await findEventByIdOrSlug(env, rawEventId);
      if (!ev) return errorResponse('Event not found', 404);
      resolvedEventId = ev.id;
    }

    const targetRes = resolvedEventId
      ? await env.DB.prepare(
          `SELECT id, r2_key, hd_key FROM photos WHERE uploader_name = ? AND event_id = ? AND status != 'deleted'`
        )
          .bind(uploader_name, resolvedEventId)
          .all<{ id: string; r2_key: string; hd_key: string | null }>()
      : await env.DB.prepare(
          `SELECT id, r2_key, hd_key FROM photos WHERE uploader_name = ? AND status != 'deleted'`
        )
          .bind(uploader_name)
          .all<{ id: string; r2_key: string; hd_key: string | null }>();

    const targets = targetRes.results || [];
    for (const p of targets) {
      await deleteBlob(env, p.hd_key ? [p.r2_key, p.hd_key] : p.r2_key);
    }

    if (targets.length > 0) {
      const stmts = targets.flatMap((p) => [
        env.DB.prepare('DELETE FROM faces WHERE photo_id = ?').bind(p.id),
        env.DB.prepare(`UPDATE photos SET status = 'deleted' WHERE id = ?`).bind(p.id)
      ]);
      await env.DB.batch(stmts);
    }

    return jsonResponse(
      { deleted: true, uploader_name, deleted_count: targets.length },
      200,
      buildAdminCookieHeader(request, auth.keyUsed)
    );
  }

  if (action === 'hide_uploader') {
    const parsed = HideUploaderSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse('Invalid hide_uploader payload', 400);
    }

    const { uploader_name, event_id } = parsed.data;
    const rawEventId = event_id?.trim();
    let resolvedEventId: string | null = null;
    if (rawEventId && rawEventId !== 'ALL') {
      const ev = await findEventByIdOrSlug(env, rawEventId);
      if (!ev) return errorResponse('Event not found', 404);
      resolvedEventId = ev.id;
    }

    const res = resolvedEventId
      ? await env.DB.prepare(
          `UPDATE photos SET status = 'hidden' WHERE uploader_name = ? AND event_id = ? AND status != 'deleted'`
        )
          .bind(uploader_name, resolvedEventId)
          .run()
      : await env.DB.prepare(
          `UPDATE photos SET status = 'hidden' WHERE uploader_name = ? AND status != 'deleted'`
        )
          .bind(uploader_name)
          .run();

    return jsonResponse(
      { hidden: true, uploader_name, updated_count: Number(res.meta?.changes || 0) },
      200,
      buildAdminCookieHeader(request, auth.keyUsed)
    );
  }

  if (action === 'rename_uploader') {
    const parsed = RenameUploaderSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse('Invalid rename_uploader payload', 400);
    }

    const { old_name, new_name, event_id } = parsed.data;
    const rawEventId = event_id?.trim();
    let resolvedEventId: string | null = null;
    if (rawEventId && rawEventId !== 'ALL') {
      const ev = await findEventByIdOrSlug(env, rawEventId);
      if (!ev) return errorResponse('Event not found', 404);
      resolvedEventId = ev.id;
    }

    const res = resolvedEventId
      ? await env.DB.prepare(
          `UPDATE photos SET uploader_name = ? WHERE uploader_name = ? AND event_id = ? AND status != 'deleted'`
        )
          .bind(new_name, old_name, resolvedEventId)
          .run()
      : await env.DB.prepare(
          `UPDATE photos SET uploader_name = ? WHERE uploader_name = ? AND status != 'deleted'`
        )
          .bind(new_name, old_name)
          .run();

    return jsonResponse(
      { renamed: true, old_name, new_name, updated_count: Number(res.meta?.changes || 0) },
      200,
      buildAdminCookieHeader(request, auth.keyUsed)
    );
  }

  if (action === 'assign_album') {
    const parsed = AssignAlbumSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse('Invalid assign_album payload', 400);
    }

    const { photo_ids, album_name } = parsed.data;
    const stmts = photo_ids.map((pid) =>
      env.DB.prepare(`UPDATE photos SET moment = ? WHERE id = ? AND status != 'deleted'`).bind(
        album_name,
        pid
      )
    );
    await env.DB.batch(stmts);

    return jsonResponse(
      { assigned: true, album_name, updated: photo_ids.length },
      200,
      buildAdminCookieHeader(request, auth.keyUsed)
    );
  }

  if (action === 'publish_album') {
    const parsed = PublishAlbumSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse('Invalid publish_album payload', 400);
    }

    const { album_name, event_id } = parsed.data;
    const rawEventId = event_id?.trim();
    let resolvedEventId: string | null = null;
    if (rawEventId && rawEventId !== 'ALL') {
      const ev = await findEventByIdOrSlug(env, rawEventId);
      if (!ev) return errorResponse('Event not found', 404);
      resolvedEventId = ev.id;
    }

    const res = resolvedEventId
      ? await env.DB.prepare(
          `UPDATE photos SET status = 'published' WHERE COALESCE(moment, 'Reception') = ? AND event_id = ? AND status != 'deleted'`
        )
          .bind(album_name, resolvedEventId)
          .run()
      : await env.DB.prepare(
          `UPDATE photos SET status = 'published' WHERE COALESCE(moment, 'Reception') = ? AND status != 'deleted'`
        )
          .bind(album_name)
          .run();

    return jsonResponse(
      { published: true, album_name, updated_count: Number(res.meta?.changes || 0) },
      200,
      buildAdminCookieHeader(request, auth.keyUsed)
    );
  }

  if (action === 'delete_blessing') {
    const parsed = DeleteBlessingSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse('Invalid delete_blessing payload', 400);
    }

    const { blessing_id } = parsed.data;
    const res = await env.DB.prepare('DELETE FROM guestbook WHERE id = ?').bind(blessing_id).run();

    return jsonResponse(
      { deleted: true, blessing_id, deleted_count: Number(res.meta?.changes || 0) },
      200,
      buildAdminCookieHeader(request, auth.keyUsed)
    );
  }

  if (action === 'update_wedding') {
    const parsed = UpdateWeddingSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse('Invalid update_wedding payload', 400);
    }

    const {
      event_id,
      couple_names,
      name,
      event_date,
      custom_tags,
      custom_album_title,
      event_type
    } = parsed.data;
    const ev = await findEventByIdOrSlug(env, event_id);
    if (!ev) return errorResponse('Event not found', 404);

    const nextCoupleNames = couple_names || ev.couple_names;
    const nextName = name || couple_names || ev.name;
    const nextDate = event_date || ev.event_date;
    const nextTags =
      custom_tags !== undefined ? sanitizeCustomTags(custom_tags) : parseCustomTags(ev.custom_tags);
    const nextAlbumTitle =
      custom_album_title !== undefined
        ? normalizeCustomAlbumTitle(custom_album_title)
        : normalizeCustomAlbumTitle(ev.custom_album_title);
    const nextEventType =
      event_type !== undefined ? normalizeEventType(event_type) : normalizeEventType(ev.event_type);

    await env.DB.prepare(
      'UPDATE events SET couple_names = ?, name = ?, event_date = ?, custom_tags = ?, custom_album_title = ?, event_type = ? WHERE id = ?'
    )
      .bind(
        nextCoupleNames,
        nextName,
        nextDate,
        JSON.stringify(nextTags),
        nextAlbumTitle,
        nextEventType,
        ev.id
      )
      .run();

    return jsonResponse(
      {
        updated: true,
        event: {
          id: ev.id,
          couple_names: nextCoupleNames,
          name: nextName,
          event_date: nextDate,
          custom_tags: nextTags,
          custom_album_title: nextAlbumTitle,
          event_type: nextEventType
        }
      },
      200,
      buildAdminCookieHeader(request, auth.keyUsed)
    );
  }

  return errorResponse('Unsupported action', 400);
};
