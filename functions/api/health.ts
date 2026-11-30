import { jsonResponse } from '../lib/security';
import { Env } from '../lib/types';

export const onRequestGet: PagesFunction<Env> = async (context) => {
  let dbOk = false;
  try {
    const row = await context.env.DB.prepare('SELECT 1 as ok').first<{ ok: number }>();
    dbOk = row?.ok === 1;
  } catch {
    dbOk = false;
  }
  return jsonResponse({
    status: 'ok',
    db: dbOk,
    timestamp: new Date().toISOString()
  });
};
