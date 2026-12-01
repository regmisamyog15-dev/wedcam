import { Env } from './types';

export async function putBlob(env: Env, key: string, data: ArrayBuffer, contentType: string): Promise<void> {
  if (env.BUCKET) {
    await env.BUCKET.put(key, data, { httpMetadata: { contentType } });
    return;
  }
  // D1 fallback for zero-card Cloudflare free tier when R2 is not enabled yet
  await env.DB.prepare(
    'INSERT OR REPLACE INTO photo_blobs (key, content_type, data, created_at) VALUES (?, ?, ?, ?)'
  )
    .bind(key, contentType, new Uint8Array(data), new Date().toISOString())
    .run();
}

export async function getBlob(
  env: Env,
  key: string
): Promise<{ body: ReadableStream | ArrayBuffer; contentType: string } | null> {
  if (env.BUCKET) {
    const obj = await env.BUCKET.get(key);
    if (!obj) return null;
    return {
      body: obj.body,
      contentType: obj.httpMetadata?.contentType || 'application/octet-stream'
    };
  }
  const row = await env.DB.prepare('SELECT content_type, data FROM photo_blobs WHERE key = ?')
    .bind(key)
    .first<{ content_type: string; data: number[] | ArrayBuffer | Uint8Array }>();
  if (!row || !row.data) return null;
  const bytes =
    row.data instanceof Uint8Array
      ? new Uint8Array(row.data)
      : row.data instanceof ArrayBuffer
        ? new Uint8Array(row.data)
        : new Uint8Array(row.data);
  return { body: bytes.buffer, contentType: row.content_type || 'application/octet-stream' };
}

export async function deleteBlob(env: Env, keys: string | string[]): Promise<void> {
  if (env.BUCKET) {
    await env.BUCKET.delete(keys);
    return;
  }
  const list = Array.isArray(keys) ? keys : [keys];
  if (list.length === 0) return;
  await env.DB.batch(list.map((k) => env.DB.prepare('DELETE FROM photo_blobs WHERE key = ?').bind(k)));
}

export async function deleteBlobPrefix(env: Env, prefix: string): Promise<number> {
  if (env.BUCKET) {
    let cursor: string | undefined;
    let deleted = 0;
    do {
      const listed = await env.BUCKET.list({ prefix, cursor, limit: 100 });
      if (listed.objects.length > 0) {
        const keys = listed.objects.map((o) => o.key);
        await env.BUCKET.delete(keys);
        deleted += keys.length;
      }
      cursor = listed.truncated ? listed.cursor : undefined;
    } while (cursor);
    return deleted;
  }
  const res = await env.DB.prepare('DELETE FROM photo_blobs WHERE key LIKE ?')
    .bind(`${prefix}%`)
    .run();
  return res.meta?.changes || 0;
}
