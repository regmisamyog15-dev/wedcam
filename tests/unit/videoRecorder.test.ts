import { describe, it, expect } from 'vitest';
import {
  MAX_VIDEO_RECORD_SECONDS,
  MAX_VIDEO_RECORD_BYTES,
  formatRecordingDuration,
  pickSupportedVideoMimeType
} from '../../src/lib/videoRecorder';

describe('videoRecorder', () => {
  it('enforces 60-second duration and 44 MB safety byte cap below 45 MB upload limit', () => {
    expect(MAX_VIDEO_RECORD_SECONDS).toBe(60);
    expect(MAX_VIDEO_RECORD_BYTES).toBeLessThan(45 * 1024 * 1024);
    expect(MAX_VIDEO_RECORD_BYTES).toBe(44 * 1024 * 1024);
  });

  it('formats recording durations cleanly as M:SS', () => {
    expect(formatRecordingDuration(0)).toBe('0:00');
    expect(formatRecordingDuration(5)).toBe('0:05');
    expect(formatRecordingDuration(12.8)).toBe('0:12');
    expect(formatRecordingDuration(60)).toBe('1:00');
    expect(formatRecordingDuration(-3)).toBe('0:00');
  });

  it('prefers H.264 High Profile MP4 on Safari/modern browsers and falls back to WebM on Chrome/Android', () => {
    const safariPick = pickSupportedVideoMimeType((m) => m.startsWith('video/mp4'));
    expect(safariPick.uploadMimeType).toBe('video/mp4');
    expect(safariPick.recorderMimeType).toBe('video/mp4;codecs=avc1.640028,mp4a.40.2');

    const chromePick = pickSupportedVideoMimeType((m) => m === 'video/webm;codecs=vp9,opus');
    expect(chromePick.uploadMimeType).toBe('video/webm');
    expect(chromePick.recorderMimeType).toBe('video/webm;codecs=vp9,opus');

    const fallbackPick = pickSupportedVideoMimeType(() => false);
    expect(fallbackPick.uploadMimeType).toBe('video/webm');
    expect(fallbackPick.recorderMimeType).toBe('');
  });
});
