import { z } from 'zod';
import { errorResponse, jsonResponse, parseCookies, SECURITY_HEADERS } from '../lib/security';
import { sha256Hex, timingSafeEqualHex } from '../lib/crypto';
import { Env } from '../lib/types';
import { getBlob, putBlob, deleteBlob } from '../lib/blobStore';

// Fixed allowlisted scripts so public guests can never burn ElevenLabs credits with arbitrary text.
export const GUIDE_SCRIPTS: Record<'ne' | 'en', string> = {
  ne: 'नमस्ते! विवाह क्यामेरामा स्वागत छ। नाम लेख्न गाह्रो भए तलको परिवारको बटनमा एक पटक थिच्नुहोस्, अनि सिधै क्यामेरा वा फोनको ग्यालरीबाट फोटो पठाउने हरियो बटन थिच्नुहोस्।',
  en: 'Welcome to the wedding camera! You do not need to type anything. Just tap one of the family badges below, then tap the blue button to take photos or the green button to send photos from your gallery.'
};

const DEFAULT_VOICE_ID = 'EXAVITQu4vr4xnSDxMaL'; // Sarah — warm, natural multilingual voice
const QuerySchema = z.object({
  lang: z.enum(['ne', 'en']).default('ne')
});

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const { env, request } = context;
  const url = new URL(request.url);
  const parsed = QuerySchema.safeParse({ lang: url.searchParams.get('lang') || 'ne' });
  if (!parsed.success) {
    return errorResponse('Invalid lang parameter (expected ne or en)', 400);
  }

  const { lang } = parsed.data;
  const r2Key = `system/tts/guide-${lang}.mp3`;

  // 1. Serve immediately from R2/D1 cache if already generated (zero ElevenLabs credits spent!)
  const cached = await getBlob(env, r2Key);
  if (cached) {
    return new Response(cached.body, {
      status: 200,
      headers: {
        'Content-Type': 'audio/mpeg',
        'Cache-Control': 'public, max-age=2592000',
        'X-TTS-Source': 'r2-cache',
        ...SECURITY_HEADERS
      }
    });
  }

  // 2. Generate once via ElevenLabs eleven_v3 (the model that natively supports Nepali)
  const apiKey = env.ELEVENLABS_API_KEY?.trim();
  if (!apiKey) {
    return errorResponse(
      'ELEVENLABS_API_KEY is not configured in .dev.vars or Cloudflare secrets',
      503,
      'TTS_NOT_CONFIGURED'
    );
  }

  const voiceId = env.ELEVENLABS_VOICE_ID?.trim() || DEFAULT_VOICE_ID;
  const elRes = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`,
    {
      method: 'POST',
      headers: {
        'xi-api-key': apiKey,
        'Content-Type': 'application/json',
        Accept: 'audio/mpeg'
      },
      body: JSON.stringify({
        text: GUIDE_SCRIPTS[lang],
        model_id: 'eleven_v3',
        voice_settings: {
          stability: 0.5,
          similarity_boost: 0.75
        }
      })
    }
  );

  if (!elRes.ok) {
    const errText = await elRes.text().catch(() => 'ElevenLabs error');
    return errorResponse(`ElevenLabs TTS failed (${elRes.status}): ${errText.slice(0, 140)}`, 502, 'TTS_UPSTREAM_ERROR');
  }

  const audioBuffer = await elRes.arrayBuffer();
  if (audioBuffer.byteLength === 0) {
    return errorResponse('Empty audio received from ElevenLabs', 502, 'TTS_EMPTY');
  }

  // Cache so all future wedding guests reuse this exact MP3 for free
  await putBlob(env, r2Key, audioBuffer, 'audio/mpeg');

  return new Response(audioBuffer, {
    status: 200,
    headers: {
      'Content-Type': 'audio/mpeg',
      'Cache-Control': 'public, max-age=2592000',
      'X-TTS-Source': 'elevenlabs-v3',
      ...SECURITY_HEADERS
    }
  });
};

export const onRequestDelete: PagesFunction<Env> = async (context) => {
  const { env, request } = context;
  const cookies = parseCookies(request.headers.get('Cookie'));
  const provided = request.headers.get('X-Admin-Key') || cookies['wc_admin_session'] || '';
  const expected = env.ADMIN_KEY || 'super-secret-admin-key-nepal-2026';
  if (!provided || !(await timingSafeEqualHex(await sha256Hex(provided), await sha256Hex(expected)))) {
    return errorResponse('Admin authentication required', 403, 'FORBIDDEN');
  }

  await deleteBlob(env, ['system/tts/guide-ne.mp3', 'system/tts/guide-en.mp3']);
  return jsonResponse({ cleared: true });
};
