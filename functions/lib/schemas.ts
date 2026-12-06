import { z } from 'zod';

export const CreateEventSchema = z.object({
  name: z.string().min(2).max(120),
  couple_names: z.string().min(2).max(80),
  event_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be YYYY-MM-DD'),
  guest_count_expected: z.number().int().min(10).max(5000).default(150),
  price_per_guest: z.number().min(0).max(10000).default(25),
  test_mode: z.boolean().optional().default(true)
});

export const GuestSessionSchema = z.object({
  display_name: z.string().min(1).max(60),
  token: z.string().min(10),
  consent_face: z.boolean().optional().default(false),
  device_id: z.string().min(8).max(80).optional()
});

export const UpdateEventSettingsSchema = z.object({
  gallery_state: z.enum(['collecting', 'published']).optional(),
  auto_publish: z.boolean().optional(),
  filter_enabled: z.boolean().optional(),
  face_search_enabled: z.boolean().optional(),
  hd_enabled: z.boolean().optional()
});

export const BulkCurateSchema = z.object({
  photo_ids: z.array(z.string().min(8)).min(1).max(500),
  status: z.enum(['published', 'hidden', 'deleted', 'pending'])
});

export const RenameUploaderSchema = z.object({
  old_name: z.string().min(1).max(60),
  new_name: z.string().min(1).max(60)
});

export const SaveFacesSchema = z.object({
  photo_id: z.string().min(8),
  faces: z.array(
    z.object({
      embedding: z.array(z.number().int().min(-128).max(127)).length(128),
      box: z.object({
        x: z.number(),
        y: z.number(),
        width: z.number(),
        height: z.number()
      })
    })
  ).max(30)
});

export const AdminToggleEventSchema = z.object({
  event_id: z.string().min(8),
  payment_confirmed: z.boolean().optional(),
  test_mode: z.boolean().optional()
});

export const GuestbookPostSchema = z.object({
  author_name: z.string().min(1).max(60),
  message: z.string().min(1).max(1200),
  theme: z.enum(['heirloom', 'marigold', 'midnight', 'rose']).optional(),
  tag: z.string().max(40).optional()
});

export const PhotoHeartSchema = z.object({
  photo_id: z.string().min(8)
});

export const CustomTagItemSchema = z.string().trim().min(1).max(24);
export const CustomTagsSchema = z.array(CustomTagItemSchema).max(3);
export const CustomAlbumTitleSchema = z.string().trim().max(40);
export const EventTypeSchema = z.enum(['wedding', 'party']);

export function normalizeEventType(raw: string | null | undefined): 'wedding' | 'party' {
  return raw === 'party' ? 'party' : 'wedding';
}

export function sanitizeCustomTags(input: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of input) {
    if (typeof item !== 'string') continue;
    const clean = item.trim().slice(0, 24);
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
    if (out.length >= 3) break;
  }
  return out;
}

export function parseCustomTags(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return sanitizeCustomTags(parsed);
  } catch {
    return [];
  }
}

export function normalizeCustomAlbumTitle(raw: string | null | undefined): string {
  const clean = (raw || '').trim().slice(0, 40);
  return clean || 'Untitled';
}
