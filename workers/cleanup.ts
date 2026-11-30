// Scheduled Cleanup Worker (Cron Triggers run here, bound to the same D1 and R2 as Pages)
// Full implementation completed in Phase 7; scaffolded in Phase 0 for unified typecheck & lint.

export interface CleanupEnv {
  DB: D1Database;
  BUCKET: R2Bucket;
}

export async function runCleanupBatch(env: CleanupEnv, nowIso = new Date().toISOString()): Promise<{
  deletedEvents: number;
  deletedR2Objects: number;
  warningsLogged: number;
}> {
  let deletedEvents = 0;
  let deletedR2Objects = 0;
  let warningsLogged = 0;

  // 1. Warn owners 7 days before expiry (23 to 30 days after event_date)
  const sevenDaysAhead = new Date(Date.now() + 7 * 86400 * 1000).toISOString();
  const warningEvents = await env.DB.prepare(
    `SELECT id, name, couple_names, expires_at FROM events WHERE expires_at > ? AND expires_at <= ? LIMIT 25`
  )
    .bind(nowIso, sevenDaysAhead)
    .all<{ id: string; name: string; couple_names: string; expires_at: string }>();

  for (const ev of warningEvents.results || []) {
    console.log(
      JSON.stringify({
        level: 'info',
        type: 'EXPIRY_7_DAY_ZIP_REMINDER',
        eventId: ev.id,
        coupleNames: ev.couple_names,
        expiresAt: ev.expires_at
      })
    );
    warningsLogged++;
  }

  // 2. Delete expired events (30 days after event_date => expires_at <= nowIso), batched & resumable
  const expiredEvents = await env.DB.prepare(
    `SELECT id FROM events WHERE expires_at <= ? LIMIT 10`
  )
    .bind(nowIso)
    .all<{ id: string }>();

  for (const ev of expiredEvents.results || []) {
    const prefix = `events/${ev.id}/`;
    let cursor: string | undefined;
    do {
      const listed = await env.BUCKET.list({ prefix, cursor, limit: 100 });
      if (listed.objects.length > 0) {
        const keys = listed.objects.map((o) => o.key);
        await env.BUCKET.delete(keys);
        deletedR2Objects += keys.length;
      }
      cursor = listed.truncated ? listed.cursor : undefined;
    } while (cursor);

    await env.DB.batch([
      env.DB.prepare('DELETE FROM faces WHERE event_id = ?').bind(ev.id),
      env.DB.prepare('DELETE FROM photos WHERE event_id = ?').bind(ev.id),
      env.DB.prepare('DELETE FROM sessions WHERE event_id = ?').bind(ev.id),
      env.DB.prepare('DELETE FROM events WHERE id = ?').bind(ev.id)
    ]);
    deletedEvents++;
  }

  return { deletedEvents, deletedR2Objects, warningsLogged };
}

export default {
  async scheduled(_controller: ScheduledController, env: CleanupEnv, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(runCleanupBatch(env));
  }
};
