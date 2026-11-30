import { describe, it, expect } from 'vitest';
import {
  generateId128,
  generateKey256,
  sha256Hex,
  timingSafeEqualHex,
  signGuestToken,
  verifyGuestToken
} from '../../functions/lib/crypto';
import { detectImageMagicBytes, escapeText } from '../../functions/lib/security';

describe('Phase 0 Foundation: Crypto & Security Helpers', () => {
  it('generates 128-bit (32 hex char) IDs and 256-bit (64 hex char) keys', () => {
    const id = generateId128();
    const key = generateKey256();
    expect(id).toMatch(/^[0-9a-f]{32}$/);
    expect(key).toMatch(/^[0-9a-f]{64}$/);
  });

  it('computes SHA-256 and performs timing-safe comparisons', async () => {
    const h1 = await sha256Hex('nepal-wedding-owner-key');
    const h2 = await sha256Hex('nepal-wedding-owner-key');
    const h3 = await sha256Hex('wrong-key');
    expect(await timingSafeEqualHex(h1, h2)).toBe(true);
    expect(await timingSafeEqualHex(h1, h3)).toBe(false);
  });

  it('signs and verifies HMAC guest tokens and rejects tampered or expired tokens', async () => {
    const secret = generateKey256();
    const token = await signGuestToken(
      { eventId: 'evt_123', exp: Date.now() + 60_000, name: 'Aarav' },
      secret
    );
    const verified = await verifyGuestToken(token, secret, 'evt_123');
    expect(verified).not.toBeNull();
    expect(verified?.name).toBe('Aarav');

    // Wrong eventId
    expect(await verifyGuestToken(token, secret, 'evt_other')).toBeNull();

    // Tampered signature
    expect(await verifyGuestToken(token + 'a', secret, 'evt_123')).toBeNull();

    // Expired token
    const expiredToken = await signGuestToken(
      { eventId: 'evt_123', exp: Date.now() - 1000 },
      secret
    );
    expect(await verifyGuestToken(expiredToken, secret, 'evt_123')).toBeNull();
  });

  it('detects valid JPEG, PNG, WEBP, and HEIC magic bytes and rejects executables/scripts', () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1]);
    expect(detectImageMagicBytes(jpeg)).toBe('image/jpeg');

    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]);
    expect(detectImageMagicBytes(png)).toBe('image/png');

    const webp = new Uint8Array([
      0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50
    ]);
    expect(detectImageMagicBytes(webp)).toBe('image/webp');

    const heic = new Uint8Array([
      0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x68, 0x65, 0x69, 0x63
    ]);
    expect(detectImageMagicBytes(heic)).toBe('image/heic');

    const html = new TextEncoder().encode('<!DOCTYPE html><script>alert(1)</script>');
    expect(detectImageMagicBytes(html)).toBeNull();
  });

  it('escapes HTML special characters against XSS', () => {
    expect(escapeText('<script>alert("xss")</script>')).toBe(
      '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;'
    );
  });
});
