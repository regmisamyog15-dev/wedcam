import { describe, it, expect } from 'vitest';
import { runCleanupBatch, CleanupEnv } from '../../workers/cleanup';

describe('Phase 7 Scheduled Cleanup Worker: 7-day ZIP reminder & 30-day R2 + D1 deletion', () => {
  it('logs 7-day expiry reminders and deletes R2 objects + D1 rows for events past 30 days', async () => {
    const deletedR2Keys: string[] = [];
    const executedSql: string[] = [];

    const mockEnv: CleanupEnv = {
      DB: {
        prepare: (sql: string) => ({
          bind: (..._args: unknown[]) => ({
            all: async () => {
              if (sql.includes('expires_at > ? AND expires_at <= ?')) {
                return {
                  results: [
                    {
                      id: 'evt_warn_7d',
                      name: 'Warning Wedding',
                      couple_names: 'Kabir & Tara',
                      expires_at: new Date(Date.now() + 3 * 86400 * 1000).toISOString()
                    }
                  ]
                };
              }
              if (sql.includes('expires_at <= ?')) {
                return {
                  results: [{ id: 'evt_expired_30d' }]
                };
              }
              return { results: [] };
            },
            sql
          })
        }),
        batch: async (stmts: Array<{ sql?: string }>) => {
          for (const s of stmts) {
            if (s.sql) executedSql.push(s.sql);
          }
          return [];
        }
      } as unknown as D1Database,
      BUCKET: {
        list: async ({ prefix }: { prefix: string }) => ({
          objects: [
            { key: `${prefix}tier1/p1.jpg` },
            { key: `${prefix}hd/p1.jpg` }
          ],
          truncated: false
        }),
        delete: async (keys: string[]) => {
          deletedR2Keys.push(...keys);
        }
      } as unknown as R2Bucket
    };

    const result = await runCleanupBatch(mockEnv);
    expect(result.warningsLogged).toBe(1);
    expect(result.deletedEvents).toBe(1);
    expect(result.deletedR2Objects).toBe(2);
    expect(deletedR2Keys).toEqual([
      'events/evt_expired_30d/tier1/p1.jpg',
      'events/evt_expired_30d/hd/p1.jpg'
    ]);
    expect(executedSql.length).toBe(4);
  });
});
