import { generateId128 } from './crypto';
import { Env, EventRow } from './types';

const RESERVED_SLUGS = new Set([
  'api',
  'admin',
  'couple',
  'why',
  'ask',
  'debug',
  'create',
  'party-palace-near-me',
  'party-palaces',
  'wedding-venues',
  'wedding-photographers',
  'new',
  'event',
  'events'
]);

export function slugifyCoupleNames(coupleNames: string): string {
  const cleaned = coupleNames
    .toLowerCase()
    .replace(/[&+/]+/g, ' ')
    .replace(/[^a-z0-9\s-]+/g, '')
    .trim()
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
    .replace(/-+$/g, '');

  if (!cleaned) return '';
  if (RESERVED_SLUGS.has(cleaned)) return `${cleaned}-wedding`;
  return cleaned;
}

export async function generateUniqueSlug(
  env: Env,
  coupleNames: string,
  fallbackId?: string
): Promise<string> {
  const shortFallback = (fallbackId || generateId128()).slice(0, 6).toLowerCase();
  const base = slugifyCoupleNames(coupleNames) || shortFallback;

  let candidate = base;
  for (let attempt = 1; attempt <= 50; attempt++) {
    const existing = await env.DB.prepare('SELECT id FROM events WHERE slug = ? LIMIT 1')
      .bind(candidate)
      .first<{ id: string }>();
    if (!existing) return candidate;
    candidate = `${base}-${attempt + 1}`;
  }

  return `${base}-${shortFallback}`;
}

export async function findEventByIdOrSlug(env: Env, idOrSlug: string): Promise<EventRow | null> {
  const key = idOrSlug.trim();
  if (!key) return null;
  const row = await env.DB.prepare('SELECT * FROM events WHERE id = ? OR slug = ? LIMIT 1')
    .bind(key, key)
    .first<EventRow>();
  return row || null;
}

export function getEventRouteKey(event: Pick<EventRow, 'id' | 'slug'>): string {
  return event.slug && event.slug.trim() ? event.slug.trim() : event.id;
}
