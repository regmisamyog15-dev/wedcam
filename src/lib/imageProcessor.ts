// Background media processing utility:
// - Photos: preserves exact native aspect ratio up to 2048px at crisp 0.92 JPEG quality,
//   generates 400px thumbnail, and computes Laplacian variance blur score off the shutter path.
// - Videos: passes the original video Blob straight through without JPEG canvas compression,
//   extracting a quick first-frame poster thumbnail when browser decoding is available.

export interface ProcessedPhotoResult {
  tier1Blob: Blob;
  thumbBlob: Blob;
  thumbDataUrl: string;
  width: number;
  height: number;
  blurScore: number;
  mediaType?: 'image' | 'video';
}

const VIDEO_EXT_RE = /\.(mp4|mov|webm|m4v)$/i;

export function isVideoBlob(blob: Blob): boolean {
  if (blob.type && blob.type.toLowerCase().startsWith('video/')) return true;
  const name = (blob as File).name || '';
  return VIDEO_EXT_RE.test(name);
}

export function inferVideoMimeType(blob: Blob): string {
  const raw = (blob.type || '').toLowerCase();
  if (raw === 'video/mp4' || raw === 'video/webm' || raw === 'video/quicktime') return raw;
  const name = ((blob as File).name || '').toLowerCase();
  if (name.endsWith('.webm')) return 'video/webm';
  if (name.endsWith('.mov')) return 'video/quicktime';
  return 'video/mp4';
}

export function computeLaplacianVariance(rgba: Uint8ClampedArray, w: number, h: number): number {
  if (w < 4 || h < 4) return 100;
  const gray = new Float32Array(w * h);
  for (let i = 0, p = 0; i < gray.length; i++, p += 4) {
    gray[i] = 0.299 * rgba[p] + 0.587 * rgba[p + 1] + 0.114 * rgba[p + 2];
  }
  let sum = 0;
  let sumSq = 0;
  let count = 0;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      const lap =
        gray[idx - w] +
        gray[idx + w] +
        gray[idx - 1] +
        gray[idx + 1] -
        4 * gray[idx];
      sum += lap;
      sumSq += lap * lap;
      count++;
    }
  }
  if (count === 0) return 100;
  const mean = sum / count;
  return Math.max(0, sumSq / count - mean * mean);
}

async function decodeToCanvas(blob: Blob, maxDim: number): Promise<{
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  origWidth: number;
  origHeight: number;
}> {
  let sourceBlob = blob;
  // Convert HEIC if necessary
  if (
    blob.type === 'image/heic' ||
    blob.type === 'image/heif' ||
    (blob as File).name?.toLowerCase().endsWith('.heic')
  ) {
    try {
      const heic2any = (await import('heic2any')).default;
      const converted = await heic2any({ blob, toType: 'image/jpeg', quality: 0.92 });
      sourceBlob = Array.isArray(converted) ? converted[0] : converted;
    } catch {
      // Fall through to standard image decode
    }
  }

  const bitmap = await createImageBitmap(sourceBlob).catch(() => null);
  if (bitmap) {
    const origWidth = bitmap.width;
    const origHeight = bitmap.height;
    const scale = Math.min(1, maxDim / Math.max(origWidth, origHeight, 1));
    const width = Math.max(1, Math.round(origWidth * scale));
    const height = Math.max(1, Math.round(origHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx?.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();
    return { canvas, width, height, origWidth, origHeight };
  }

  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(sourceBlob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const origWidth = img.naturalWidth || 1280;
      const origHeight = img.naturalHeight || 720;
      const scale = Math.min(1, maxDim / Math.max(origWidth, origHeight, 1));
      const width = Math.max(1, Math.round(origWidth * scale));
      const height = Math.max(1, Math.round(origHeight * scale));
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(img, 0, 0, width, height);
      resolve({ canvas, width, height, origWidth, origHeight });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to decode image'));
    };
    img.src = url;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve) => {
    canvas.toBlob(
      (b) => resolve(b || new Blob([], { type: 'image/jpeg' })),
      'image/jpeg',
      quality
    );
  });
}

async function extractVideoPoster(videoBlob: Blob): Promise<{
  thumbBlob: Blob;
  thumbDataUrl: string;
  width: number;
  height: number;
}> {
  const emptyResult = {
    thumbBlob: new Blob([], { type: 'image/jpeg' }),
    thumbDataUrl: '',
    width: 1080,
    height: 1920
  };
  if (typeof document === 'undefined' || typeof URL === 'undefined') return emptyResult;

  return new Promise((resolve) => {
    const url = URL.createObjectURL(videoBlob);
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.preload = 'metadata';

    let settled = false;
    const finish = (res: typeof emptyResult) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      URL.revokeObjectURL(url);
      resolve(res);
    };

    const timer = window.setTimeout(() => finish(emptyResult), 1400);

    video.onloadeddata = () => {
      try {
        const vw = video.videoWidth || 1080;
        const vh = video.videoHeight || 1920;
        const scale = Math.min(1, 400 / Math.max(vw, vh, 1));
        const tw = Math.max(1, Math.round(vw * scale));
        const th = Math.max(1, Math.round(vh * scale));
        const canvas = document.createElement('canvas');
        canvas.width = tw;
        canvas.height = th;
        const ctx = canvas.getContext('2d');
        if (!ctx) return finish({ ...emptyResult, width: vw, height: vh });
        ctx.drawImage(video, 0, 0, tw, th);
        const thumbDataUrl = canvas.toDataURL('image/jpeg', 0.72);
        canvas.toBlob(
          (b) =>
            finish({
              thumbBlob: b || new Blob([], { type: 'image/jpeg' }),
              thumbDataUrl,
              width: vw,
              height: vh
            }),
          'image/jpeg',
          0.72
        );
      } catch {
        finish(emptyResult);
      }
    };

    video.onerror = () => finish(emptyResult);
    video.src = url;
  });
}

export async function processCapturedPhotoInBackground(originalBlob: Blob): Promise<ProcessedPhotoResult> {
  // Yield to next frame so shutter UI animation finishes in <150ms
  await new Promise((r) => setTimeout(r, 16));

  // Direct passthrough for videos: never compress video frames into JPEG
  if (isVideoBlob(originalBlob)) {
    const videoMime = inferVideoMimeType(originalBlob);
    const tier1Blob =
      originalBlob.type === videoMime
        ? originalBlob
        : new Blob([originalBlob], { type: videoMime });
    const poster = await extractVideoPoster(tier1Blob);
    return {
      tier1Blob,
      thumbBlob: poster.thumbBlob,
      thumbDataUrl: poster.thumbDataUrl,
      width: poster.width,
      height: poster.height,
      blurScore: 150,
      mediaType: 'video'
    };
  }

  // High-quality photos: preserve exact native aspect ratio up to 2048px at 0.92 JPEG quality
  const { canvas: tier1Canvas, origWidth, origHeight } = await decodeToCanvas(originalBlob, 2048);
  let tier1Blob = await canvasToBlob(tier1Canvas, 0.92);
  if (tier1Blob.size > 4_800_000) {
    tier1Blob = await canvasToBlob(tier1Canvas, 0.86);
  }

  const { canvas: thumbCanvas, width: tw, height: th } = await decodeToCanvas(tier1Blob, 400);
  const thumbCtx = thumbCanvas.getContext('2d');
  let blurScore = 150;
  if (thumbCtx) {
    const imgData = thumbCtx.getImageData(0, 0, tw, th);
    blurScore = Math.round(computeLaplacianVariance(imgData.data, tw, th) * 10) / 10;
  }
  const thumbBlob = await canvasToBlob(thumbCanvas, 0.78);
  const thumbDataUrl = thumbCanvas.toDataURL('image/jpeg', 0.72);

  return {
    tier1Blob,
    thumbBlob,
    thumbDataUrl,
    width: origWidth,
    height: origHeight,
    blurScore,
    mediaType: 'image'
  };
}
