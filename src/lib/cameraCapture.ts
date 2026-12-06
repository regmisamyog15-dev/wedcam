import { LocalPhotoRecord, writeBinaryFile, saveLocalPhotoRecord } from './storage';
import { processCapturedPhotoInBackground } from './imageProcessor';
import { triggerUploadDrain } from './uploadEngine';
import { FilmFilterId, applyCanvasEffects } from './cameraEffects';
import { DogFacePose } from './dogFilterEngine';

export interface AspectCropRect {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  outW: number;
  outH: number;
}

/**
 * Computes exact center-crop source coordinates & output dimensions so the captured image
 * matches the visible viewfinder's exact aspect ratio (WYSIWYG object-cover, zero stretching).
 */
export function computeAspectCrop(
  rawW: number,
  rawH: number,
  targetAspect?: number,
  digitalZoom = 1,
  maxEdge = 4096
): AspectCropRect {
  const safeRawW = Math.max(2, rawW || 1280);
  const safeRawH = Math.max(2, rawH || 720);
  const zoom = Math.max(1, digitalZoom || 1);
  const zoomedW = safeRawW / zoom;
  const zoomedH = safeRawH / zoom;
  const srcAspect = zoomedW / zoomedH;
  const desiredAspect =
    targetAspect && Number.isFinite(targetAspect) && targetAspect > 0.2 && targetAspect < 5
      ? targetAspect
      : srcAspect;

  let sw = zoomedW;
  let sh = zoomedH;
  if (srcAspect > desiredAspect) {
    // Source is wider than viewfinder -> crop left/right equally
    sw = zoomedH * desiredAspect;
  } else if (srcAspect < desiredAspect) {
    // Source is taller than viewfinder -> crop top/bottom equally
    sh = zoomedW / desiredAspect;
  }

  const sx = Math.max(0, (safeRawW - sw) / 2);
  const sy = Math.max(0, (safeRawH - sh) / 2);

  // Preserve exact desiredAspect while capping longest edge at maxEdge
  const scale = Math.min(1, maxEdge / Math.max(sw, sh));
  const outW = Math.max(2, Math.round(sw * scale));
  const outH = Math.max(2, Math.round(sh * scale));

  return { sx, sy, sw, sh, outW, outH };
}

export async function persistCameraShotInBackground(params: {
  eventId: string;
  clientId: string;
  capturedAt: string;
  uploaderName: string;
  instantThumbUrl: string;
  video: HTMLVideoElement | null;
  stream: MediaStream | null;
  moment?: string;
  filterId?: FilmFilterId;
  polaroidFrame?: boolean;
  caption?: string;
  customBlob?: Blob;
  dogPoses?: DogFacePose[];
  mirrorX?: boolean;
  digitalZoom?: number;
  targetAspect?: number;
  onUpdated: () => Promise<void>;
}): Promise<void> {
  const {
    eventId,
    clientId,
    capturedAt,
    uploaderName,
    instantThumbUrl,
    video,
    stream,
    moment = 'Reception',
    filterId = 'natural',
    polaroidFrame = false,
    caption = '',
    customBlob,
    dogPoses,
    mirrorX = false,
    digitalZoom = 1,
    targetAspect,
    onUpdated
  } = params;

  let fullBlob: Blob | null = customBlob || null;
  const needsEffects = filterId !== 'natural' || polaroidFrame || mirrorX;
  let capturedW = video?.videoWidth || 1280;
  let capturedH = video?.videoHeight || 720;

  if (!fullBlob) {
    // Prefer hardware full-sensor ImageCapture.takePhoto() when available for maximum megapixel crispness
    let hardwareBitmap: ImageBitmap | null = null;
    try {
      const track = stream?.getVideoTracks?.()[0];
      const ImageCaptureCtor =
        typeof window !== 'undefined'
          ? (window as unknown as { ImageCapture?: new (t: MediaStreamTrack) => { takePhoto: () => Promise<Blob> } })
              .ImageCapture
          : undefined;
      if (track && track.readyState === 'live' && ImageCaptureCtor) {
        const hwBlob = await new ImageCaptureCtor(track).takePhoto();
        if (hwBlob && hwBlob.size > 0) {
          if (!needsEffects && digitalZoom === 1 && !targetAspect) {
            fullBlob = hwBlob;
          } else {
            hardwareBitmap = await createImageBitmap(hwBlob).catch(() => null);
          }
        }
      }
    } catch {
      // Fall back smoothly to live <video> frame capture
    }

    if (!fullBlob) {
      const rawW = hardwareBitmap?.width || video?.videoWidth || 1280;
      const rawH = hardwareBitmap?.height || video?.videoHeight || 720;
      const crop = computeAspectCrop(rawW, rawH, targetAspect, digitalZoom, 4096);
      capturedW = crop.outW;
      capturedH = crop.outH;

      const fullCanvas = document.createElement('canvas');
      fullCanvas.width = crop.outW;
      fullCanvas.height = crop.outH;
      const fCtx = fullCanvas.getContext('2d');
      if (fCtx && hardwareBitmap) {
        fCtx.drawImage(hardwareBitmap, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, crop.outW, crop.outH);
        hardwareBitmap.close();
      } else if (fCtx && video && video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0) {
        fCtx.drawImage(video, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, crop.outW, crop.outH);
      } else if (fCtx) {
        fCtx.fillStyle = '#262220';
        fCtx.fillRect(0, 0, crop.outW, crop.outH);
        fCtx.fillStyle = '#C97A63';
        fCtx.arc(crop.outW / 2, crop.outH / 2, Math.min(crop.outW, crop.outH) / 4, 0, Math.PI * 2);
        fCtx.fill();
      }
      const finalCanvas = needsEffects
        ? applyCanvasEffects(fullCanvas, {
            filterId,
            polaroidFrame,
            captionText: `${moment} • ${uploaderName}`,
            dogPoses,
            mirrorX,
            videoWidth: rawW,
            videoHeight: rawH,
            objectCover: Boolean(targetAspect),
            capturedAt: new Date(capturedAt)
          })
        : fullCanvas;
      capturedW = finalCanvas.width;
      capturedH = finalCanvas.height;
      fullBlob = await new Promise<Blob>((r) =>
        finalCanvas.toBlob((b) => r(b || new Blob([], { type: 'image/jpeg' })), 'image/jpeg', 0.95)
      );
    }
  }

  const isVideo = Boolean(fullBlob.type && fullBlob.type.toLowerCase().startsWith('video/'));
  if (!isVideo) {
    await writeBinaryFile(`orig_${clientId}`, fullBlob);
  }
  const initialRec: LocalPhotoRecord = {
    clientId,
    eventId,
    capturedAt,
    uploaderName,
    source: 'camera',
    state: 'saved',
    hdState: isVideo ? 'done' : 'pending',
    width: capturedW,
    height: capturedH,
    blurScore: 150,
    originalSize: fullBlob.size,
    tier1Size: 0,
    retryCount: 0,
    thumbDataUrl: instantThumbUrl,
    moment,
    caption
  };
  await saveLocalPhotoRecord(initialRec);
  await onUpdated();

  try {
    const processed = await processCapturedPhotoInBackground(fullBlob);
    await writeBinaryFile(`tier1_${clientId}`, processed.tier1Blob);
    await writeBinaryFile(`thumb_${clientId}`, processed.thumbBlob);
    await saveLocalPhotoRecord({
      ...initialRec,
      state: 'queued',
      hdState: isVideo || processed.tier1Blob === fullBlob ? 'done' : 'pending',
      width: processed.width || capturedW,
      height: processed.height || capturedH,
      blurScore: processed.blurScore,
      tier1Size: processed.tier1Blob.size,
      thumbDataUrl: instantThumbUrl || processed.thumbDataUrl
    });
    await onUpdated();
    void triggerUploadDrain(eventId);
  } catch {
    // Even if canvas downscaling fails on an unusual browser/format, still queue the original shot so it uploads!
    await saveLocalPhotoRecord({
      ...initialRec,
      state: 'queued',
      tier1Size: fullBlob.size
    });
    await onUpdated();
    void triggerUploadDrain(eventId);
  }
}

export async function importGalleryFilesToQueue(
  eventId: string,
  uploaderName: string,
  files: FileList,
  onUpdated: () => Promise<void>
): Promise<void> {
  for (const file of Array.from(files)) {
    const clientId = crypto.randomUUID();
    const capturedAt = new Date().toISOString();
    const isVideo = Boolean(file.type && file.type.toLowerCase().startsWith('video/')) || /\.(mp4|mov|webm|m4v)$/i.test(file.name || '');
    if (!isVideo) {
      await writeBinaryFile(`orig_${clientId}`, file);
    }
    const processed = await processCapturedPhotoInBackground(file);
    await writeBinaryFile(`tier1_${clientId}`, processed.tier1Blob);
    await writeBinaryFile(`thumb_${clientId}`, processed.thumbBlob);
    await saveLocalPhotoRecord({
      clientId,
      eventId,
      capturedAt,
      uploaderName,
      source: 'gallery',
      state: 'queued',
      hdState: isVideo || processed.tier1Blob === file ? 'done' : 'pending',
      width: processed.width,
      height: processed.height,
      blurScore: processed.blurScore,
      originalSize: file.size,
      tier1Size: processed.tier1Blob.size,
      retryCount: 0,
      thumbDataUrl: processed.thumbDataUrl
    });
  }
  await onUpdated();
  triggerUploadDrain(eventId);
}
