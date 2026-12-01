import { describe, it, expect } from 'vitest';
import { isHandheldDevice } from '../../src/lib/deviceDetect';

describe('isHandheldDevice — handheld phones & tablets only', () => {
  it('allows iPhone, iPad, iPadOS desktop-mode, Android phones and tablets', () => {
    expect(isHandheldDevice('Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X)', 'iPhone', 5)).toBe(true);
    expect(isHandheldDevice('Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X)', 'iPad', 5)).toBe(true);
    expect(
      isHandheldDevice('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15', 'MacIntel', 5)
    ).toBe(true);
    expect(isHandheldDevice('Mozilla/5.0 (Linux; Android 14; Pixel 8) Mobile', 'Linux armv8l', 5)).toBe(true);
    expect(isHandheldDevice('Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36', 'Linux armv8l', 5)).toBe(
      true
    );
  });

  it('blocks macOS, Windows, and Linux laptops & desktops', () => {
    expect(
      isHandheldDevice(
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        'MacIntel',
        0
      )
    ).toBe(false);
    expect(
      isHandheldDevice(
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        'Win32',
        10
      )
    ).toBe(false);
    expect(
      isHandheldDevice(
        'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        'Linux x86_64',
        0
      )
    ).toBe(false);
  });
});
