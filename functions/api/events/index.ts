import { CreateEventSchema } from '../../lib/schemas';
import { generateId128, generateKey256, sha256Hex, signGuestToken } from '../../lib/crypto';
import { jsonResponse, errorResponse } from '../../lib/security';
import { Env } from '../../lib/types';

export const onRequestPost: PagesFunction<Env> = async (context) => {
  const { request, env } = context;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse('Invalid JSON body', 400);
  }

  const parsed = CreateEventSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse(parsed.error.issues[0]?.message || 'Validation failed', 400, 'VALIDATION_ERROR');
  }

  const { name, couple_names, event_date, guest_count_expected, price_per_guest, test_mode } = parsed.data;
  const id = generateId128();
  const ownerKey = generateKey256();
  const ownerKeyHash = await sha256Hex(ownerKey);
  const tokenSecret = generateKey256();
  const createdAt = new Date().toISOString();

  // Expires 30 days after event_date
  const eventDateMs = Date.parse(`${event_date}T23:59:59.000Z`);
  const baseMs = Number.isNaN(eventDateMs) ? Date.now() : eventDateMs;
  const expiresAt = new Date(baseMs + 30 * 86400 * 1000).toISOString();

  const cleanName = name.trim();
  const cleanCouple = couple_names.trim();

  await env.DB.prepare(
    `INSERT INTO events (
      id, name, couple_names, event_date, owner_key_hash, token_secret,
      gallery_state, auto_publish, filter_enabled, face_search_enabled, hd_enabled,
      guest_count_expected, price_per_guest, payment_confirmed, test_mode, created_at, expires_at
    ) VALUES (?, ?, ?, ?, ?, ?, 'collecting', 0, 1, 1, 1, ?, ?, 0, ?, ?, ?)`
  )
    .bind(
      id,
      cleanName,
      cleanCouple,
      event_date,
      ownerKeyHash,
      tokenSecret,
      guest_count_expected,
      price_per_guest,
      test_mode ? 1 : 0,
      createdAt,
      expiresAt
    )
    .run();

  const guestToken = await signGuestToken(
    { eventId: id, exp: baseMs + 30 * 86400 * 1000 },
    tokenSecret
  );

  return jsonResponse(
    {
      event: {
        id,
        name: cleanName,
        couple_names: cleanCouple,
        event_date,
        guest_count_expected,
        price_per_guest,
        test_mode: !!test_mode,
        created_at: createdAt,
        expires_at: expiresAt
      },
      owner_key: ownerKey,
      owner_url: `/e/${id}/owner?key=${ownerKey}`,
      guest_token: guestToken,
      guest_url: `/e/${id}?t=${guestToken}`
    },
    201
  );
};
