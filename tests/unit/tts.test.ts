import { describe, it, expect, vi, afterEach } from 'vitest';
import { onRequestGet, GUIDE_SCRIPTS } from '../../functions/api/tts';
import { Env } from '../../functions/lib/types';

function makeContext(url: string, env: Partial<Env>) {
  return {
    request: new Request(url),
    env: env as Env
  } as unknown as Parameters<typeof onRequestGet>[0];
}

describe('ElevenLabs eleven_v3 TTS endpoint (/api/tts)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('serves cached MP3 immediately from R2 without calling ElevenLabs', async () => {
    const fakeMp3 = new Uint8Array([0x49, 0x44, 0x33, 0x03, 0x00]);
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const bucket = {
      get: vi.fn().mockResolvedValue({ body: fakeMp3 }),
      put: vi.fn()
    } as unknown as R2Bucket;

    const res = await onRequestGet(makeContext('http://localhost:8788/api/tts?lang=ne', { BUCKET: bucket }));
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toBe('audio/mpeg');
    expect(res.headers.get('X-TTS-Source')).toBe('r2-cache');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('returns 503 when not cached and ELEVENLABS_API_KEY is missing', async () => {
    const bucket = {
      get: vi.fn().mockResolvedValue(null),
      put: vi.fn()
    } as unknown as R2Bucket;

    const res = await onRequestGet(makeContext('http://localhost:8788/api/tts?lang=ne', { BUCKET: bucket }));
    expect(res.status).toBe(503);
    const body = (await res.json()) as { code: string };
    expect(body.code).toBe('TTS_NOT_CONFIGURED');
  });

  it('calls ElevenLabs eleven_v3 for Nepali and caches MP3 in R2', async () => {
    const fakeAudio = new Uint8Array([0xff, 0xfb, 0x90, 0x64]).buffer;
    const putMock = vi.fn().mockResolvedValue(undefined);
    const bucket = {
      get: vi.fn().mockResolvedValue(null),
      put: putMock
    } as unknown as R2Bucket;

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(fakeAudio, {
        status: 200,
        headers: { 'Content-Type': 'audio/mpeg' }
      })
    );

    const res = await onRequestGet(
      makeContext('http://localhost:8788/api/tts?lang=ne', {
        BUCKET: bucket,
        ELEVENLABS_API_KEY: 'test-el-key',
        ELEVENLABS_VOICE_ID: 'custom-voice-123'
      })
    );

    expect(res.status).toBe(200);
    expect(res.headers.get('X-TTS-Source')).toBe('elevenlabs-v3');
    expect(fetchSpy).toHaveBeenCalledOnce();
    const [calledUrl, calledInit] = fetchSpy.mock.calls[0];
    expect(String(calledUrl)).toContain('/v1/text-to-speech/custom-voice-123');
    const sentBody = JSON.parse(String(calledInit?.body));
    expect(sentBody.model_id).toBe('eleven_v3');
    expect(sentBody.text).toBe(GUIDE_SCRIPTS.ne);
    expect(putMock).toHaveBeenCalledWith(
      'system/tts/guide-ne.mp3',
      expect.any(ArrayBuffer),
      { httpMetadata: { contentType: 'audio/mpeg' } }
    );
  });

  it('rejects invalid lang query parameter with 400', async () => {
    const bucket = { get: vi.fn() } as unknown as R2Bucket;
    const res = await onRequestGet(makeContext('http://localhost:8788/api/tts?lang=fr', { BUCKET: bucket }));
    expect(res.status).toBe(400);
  });
});
