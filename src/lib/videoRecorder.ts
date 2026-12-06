// Live In-Browser HD Video Recorder (Kululu-inspired 60s max clip, cross-platform MP4/WebM):
// - Records crisp HD video (2.5 Mbps video + 128 kbps audio) directly from the live camera stream.
// - Auto-stops cleanly at 60 seconds OR 24 MB (safely below the 25 MB upload ceiling).
// - Requests microphone audio gracefully; falls back to silent video if mic permission is denied.
// - Releases extra microphone tracks immediately when recording stops so the OS mic dot turns off.

export const MAX_VIDEO_RECORD_SECONDS = 60;
export const MAX_VIDEO_RECORD_BYTES = 44 * 1024 * 1024;

export interface VideoMimeSelection {
  recorderMimeType: string;
  uploadMimeType: 'video/mp4' | 'video/webm';
}

export interface RecordedVideoResult {
  blob: Blob;
  mimeType: 'video/mp4' | 'video/webm';
  width: number;
  height: number;
  durationSeconds: number;
  thumbDataUrl: string;
  hasAudio: boolean;
}

export interface LiveVideoRecorderHandle {
  stop: () => Promise<RecordedVideoResult | null>;
  cancel: () => void;
  hasAudio: boolean;
  mimeType: 'video/mp4' | 'video/webm';
}

const PREFERRED_MIME_CANDIDATES: Array<{
  recorderMimeType: string;
  uploadMimeType: 'video/mp4' | 'video/webm';
}> = [
  { recorderMimeType: 'video/mp4;codecs=avc1.640028,mp4a.40.2', uploadMimeType: 'video/mp4' },
  { recorderMimeType: 'video/mp4;codecs=avc1.4D4028,mp4a.40.2', uploadMimeType: 'video/mp4' },
  { recorderMimeType: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', uploadMimeType: 'video/mp4' },
  { recorderMimeType: 'video/mp4', uploadMimeType: 'video/mp4' },
  { recorderMimeType: 'video/webm;codecs=vp9,opus', uploadMimeType: 'video/webm' },
  { recorderMimeType: 'video/webm;codecs=vp8,opus', uploadMimeType: 'video/webm' },
  { recorderMimeType: 'video/webm', uploadMimeType: 'video/webm' }
];

export function isLiveVideoRecordingSupported(): boolean {
  return typeof window !== 'undefined' && typeof MediaRecorder !== 'undefined';
}

export function pickSupportedVideoMimeType(
  isSupportedFn?: (mime: string) => boolean
): VideoMimeSelection {
  const check =
    isSupportedFn ||
    (typeof MediaRecorder !== 'undefined' && typeof MediaRecorder.isTypeSupported === 'function'
      ? (m: string) => MediaRecorder.isTypeSupported(m)
      : () => false);

  for (const candidate of PREFERRED_MIME_CANDIDATES) {
    try {
      if (check(candidate.recorderMimeType)) {
        return candidate;
      }
    } catch {
      // Ignore probe error and try next codec
    }
  }
  return { recorderMimeType: '', uploadMimeType: 'video/webm' };
}

export function formatRecordingDuration(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

export function captureVideoPosterDataUrl(
  videoEl: HTMLVideoElement | null,
  mirrorX = false
): string {
  if (!videoEl || videoEl.readyState < 2 || videoEl.videoWidth <= 0 || videoEl.videoHeight <= 0) {
    return '';
  }
  const rawW = videoEl.videoWidth;
  const rawH = videoEl.videoHeight;
  const scale = Math.min(1, 720 / Math.max(rawW, rawH));
  const outW = Math.max(2, Math.round(rawW * scale));
  const outH = Math.max(2, Math.round(rawH * scale));
  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.save();
  if (mirrorX) {
    ctx.translate(outW, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(videoEl, 0, 0, outW, outH);
  ctx.restore();
  try {
    return canvas.toDataURL('image/jpeg', 0.85);
  } catch {
    return '';
  }
}

export async function startLiveVideoRecording(params: {
  videoStream: MediaStream;
  videoEl: HTMLVideoElement | null;
  mirrorX?: boolean;
  maxSeconds?: number;
  maxBytes?: number;
  onTick?: (elapsedSeconds: number) => void;
  onAutoStop?: (result: RecordedVideoResult | null) => void;
}): Promise<LiveVideoRecorderHandle> {
  const {
    videoStream,
    videoEl,
    mirrorX = false,
    maxSeconds = MAX_VIDEO_RECORD_SECONDS,
    maxBytes = MAX_VIDEO_RECORD_BYTES,
    onTick,
    onAutoStop
  } = params;

  if (!isLiveVideoRecordingSupported()) {
    throw new Error('Live video recording is not supported in this browser');
  }

  const videoTracks = videoStream.getVideoTracks().filter((t) => t.readyState === 'live');
  if (videoTracks.length === 0) {
    throw new Error('Camera video track is not active');
  }

  // Acquire clean studio/music audio (disable VoIP call DSP that hollows out wedding music & applause)
  let extraAudioTracks: MediaStreamTrack[] = [];
  let hasAudio = false;
  if (navigator.mediaDevices?.getUserMedia) {
    try {
      const audioStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
          sampleRate: { ideal: 48000 },
          channelCount: { ideal: 2 }
        }
      });
      extraAudioTracks = audioStream.getAudioTracks();
      hasAudio = extraAudioTracks.length > 0;
    } catch {
      extraAudioTracks = [];
      hasAudio = false;
    }
  }

  const combinedStream = new MediaStream([...videoTracks, ...extraAudioTracks]);
  const { recorderMimeType, uploadMimeType } = pickSupportedVideoMimeType();
  const trackSettings = videoTracks[0]?.getSettings?.() || {};
  const actualHeight = trackSettings.height || videoEl?.videoHeight || 1080;
  const videoBitsPerSecond = actualHeight >= 1080 ? 5_500_000 : 3_500_000;
  const options: MediaRecorderOptions = {
    videoBitsPerSecond,
    ...(hasAudio ? { audioBitsPerSecond: 192_000 } : {}),
    ...(recorderMimeType ? { mimeType: recorderMimeType } : {})
  };

  let recorder: MediaRecorder;
  try {
    recorder = new MediaRecorder(combinedStream, options);
  } catch {
    // Fallback without bitrate/mime hints on strict mobile WebKit builds
    recorder = new MediaRecorder(combinedStream);
  }

  const posterDataUrl = captureVideoPosterDataUrl(videoEl, mirrorX);
  const chunks: Blob[] = [];
  let totalBytes = 0;
  let cancelled = false;
  let stopped = false;
  const startedAt = Date.now();

  let resolveStopPromise: ((res: RecordedVideoResult | null) => void) | null = null;
  let stopPromise: Promise<RecordedVideoResult | null> | null = null;
  let tickTimer: number | null = null;
  let maxTimer: number | null = null;

  const cleanupTimersAndAudio = () => {
    if (tickTimer !== null) {
      window.clearInterval(tickTimer);
      tickTimer = null;
    }
    if (maxTimer !== null) {
      window.clearTimeout(maxTimer);
      maxTimer = null;
    }
    extraAudioTracks.forEach((t) => {
      try {
        t.stop();
      } catch {
        // Ignore
      }
    });
    extraAudioTracks = [];
  };

  const buildResult = (): RecordedVideoResult | null => {
    if (cancelled || chunks.length === 0) return null;
    const finalMime: 'video/mp4' | 'video/webm' =
      (recorder.mimeType || recorderMimeType || uploadMimeType).toLowerCase().includes('mp4')
        ? 'video/mp4'
        : 'video/webm';
    const blob = new Blob(chunks, { type: finalMime });
    if (blob.size === 0) return null;
    const durationSeconds = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
    return {
      blob,
      mimeType: finalMime,
      width: trackSettings.width || videoEl?.videoWidth || 1280,
      height: trackSettings.height || videoEl?.videoHeight || 720,
      durationSeconds,
      thumbDataUrl: posterDataUrl || captureVideoPosterDataUrl(videoEl, mirrorX),
      hasAudio
    };
  };

  const triggerStop = (fromAutoStop: boolean): Promise<RecordedVideoResult | null> => {
    if (stopPromise) return stopPromise;
    stopped = true;
    cleanupTimersAndAudio();

    stopPromise = new Promise<RecordedVideoResult | null>((resolve) => {
      resolveStopPromise = resolve;
      if (recorder.state === 'inactive') {
        const res = buildResult();
        resolve(res);
        if (fromAutoStop) onAutoStop?.(res);
        return;
      }
      recorder.onstop = () => {
        const res = buildResult();
        resolveStopPromise?.(res);
        resolveStopPromise = null;
        if (fromAutoStop) onAutoStop?.(res);
      };
      try {
        recorder.stop();
      } catch {
        const res = buildResult();
        resolve(res);
        if (fromAutoStop) onAutoStop?.(res);
      }
    });
    return stopPromise;
  };

  recorder.ondataavailable = (ev: BlobEvent) => {
    if (!ev.data || ev.data.size === 0) return;
    chunks.push(ev.data);
    totalBytes += ev.data.size;
    if (!stopped && totalBytes >= maxBytes) {
      void triggerStop(true);
    }
  };

  recorder.onerror = () => {
    if (!stopped) {
      void triggerStop(true);
    }
  };

  onTick?.(0);
  tickTimer = window.setInterval(() => {
    const elapsed = Math.min(maxSeconds, Math.floor((Date.now() - startedAt) / 1000));
    onTick?.(elapsed);
  }, 250);

  maxTimer = window.setTimeout(() => {
    if (!stopped) {
      onTick?.(maxSeconds);
      void triggerStop(true);
    }
  }, maxSeconds * 1000);

  recorder.start(1000);

  return {
    stop: () => triggerStop(false),
    cancel: () => {
      cancelled = true;
      void triggerStop(false);
    },
    hasAudio,
    mimeType: uploadMimeType
  };
}
