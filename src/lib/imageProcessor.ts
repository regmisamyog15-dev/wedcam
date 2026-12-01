// Background image processing utility & worker helper:
// Generates Tier-1 2000px upload copy (JPEG ~0.82, ~1.5 MB max), 400px thumbnail,
// and computes Laplacian variance blur score without ever blocking the shutter tap path.

export interface ProcessedPhotoResult {
  tier1Blob: Blob;
  thumbBlob: Blob;
  thumbDataUrl: string;
  width: number;
  height: number;
  blurScore: number;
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
      const converted = await heic2any({ blob, toType: 'image/jpeg', quality: 0.85 });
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

export async function processCapturedPhotoInBackground(originalBlob: Blob): Promise<ProcessedPhotoResult> {
  // Yield to next frame so shutter UI animation finishes in <150ms
  await new Promise((r) => setTimeout(r, 16));

  const { canvas: tier1Canvas, origWidth, origHeight } = await decodeToCanvas(originalBlob, 2000);
  let tier1Blob = await canvasToBlob(tier1Canvas, 0.8);
  // Keep Tier-1 uploads nimble (<1.2 MB) so rapid bursts upload cleanly on venue cellular/Wi-Fi
  if (tier1Blob.size > 1_200_000) {
    tier1Blob = await canvasToBlob(tier1Canvas, 0.65);
  }

  const { canvas: thumbCanvas, width: tw, height: th } = await decodeToCanvas(tier1Blob, 400);
  const thumbCtx = thumbCanvas.getContext('2d');
  let blurScore = 150;
  if (thumbCtx) {
    const imgData = thumbCtx.getImageData(0, 0, tw, th);
    blurScore = Math.round(computeLaplacianVariance(imgData.data, tw, th) * 10) / 10;
  }
  const thumbBlob = await canvasToBlob(thumbCanvas, 0.72);
  const thumbDataUrl = thumbCanvas.toDataURL('image/jpeg', 0.65);

  return {
    tier1Blob,
    thumbBlob,
    thumbDataUrl,
    width: origWidth,
    height: origHeight,
    blurScore
  };
}
