import { LocalPhotoRecord, writeBinaryFile, saveLocalPhotoRecord } from './storage';
import { processCapturedPhotoInBackground } from './imageProcessor';
import { triggerUploadDrain } from './uploadEngine';
import { FilmFilterId, applyCanvasEffects } from './cameraEffects';
import { DogFacePose } from './dogFilterEngine';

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
    onUpdated
  } = params;

  let fullBlob: Blob | null = customBlob || null;
  const track = stream?.getVideoTracks()[0];
  const WinImageCapture = (window as any).ImageCapture;
  const hasDigitalZoom = digitalZoom > 1.02;
  const needsEffects = filterId !== 'natural' || polaroidFrame || mirrorX;

  if (!fullBlob && !needsEffects && !hasDigitalZoom && WinImageCapture && track && track.readyState === 'live') {
    try {
      const ic = new WinImageCapture(track);
      fullBlob = await ic.takePhoto();
    } catch {
      fullBlob = null;
    }
  }

  if (!fullBlob) {
    const rawW = video?.videoWidth || 1280;
    const rawH = video?.videoHeight || 720;
    // Cap capture edge at 1600px so filtered canvas compositing stays instant (<25ms) on mobile Safari
    const MAX_CAPTURE_EDGE = 1600;
    const scaleDown = Math.min(1, MAX_CAPTURE_EDGE / Math.max(rawW, rawH));
    const vw = Math.max(2, Math.round(rawW * scaleDown));
    const vh = Math.max(2, Math.round(rawH * scaleDown));

    const fullCanvas = document.createElement('canvas');
    fullCanvas.width = vw;
    fullCanvas.height = vh;
    const fCtx = fullCanvas.getContext('2d');
    if (fCtx && video && video.readyState >= 2) {
      if (hasDigitalZoom) {
        const cropW = rawW / digitalZoom;
        const cropH = rawH / digitalZoom;
        const sx = (rawW - cropW) / 2;
        const sy = (rawH - cropH) / 2;
        fCtx.drawImage(video, sx, sy, cropW, cropH, 0, 0, vw, vh);
      } else {
        fCtx.drawImage(video, 0, 0, vw, vh);
      }
    } else if (fCtx) {
      fCtx.fillStyle = '#262220';
      fCtx.fillRect(0, 0, vw, vh);
      fCtx.fillStyle = '#C97A63';
      fCtx.arc(vw / 2, vh / 2, Math.min(vw, vh) / 4, 0, Math.PI * 2);
      fCtx.fill();
    }
    const finalCanvas = needsEffects
      ? applyCanvasEffects(fullCanvas, {
          filterId,
          polaroidFrame,
          captionText: `${moment} • ${uploaderName}`,
          dogPoses,
          mirrorX,
          capturedAt: new Date(capturedAt)
        })
      : fullCanvas;
    fullBlob = await new Promise<Blob>((r) =>
      finalCanvas.toBlob((b) => r(b || new Blob([], { type: 'image/jpeg' })), 'image/jpeg', 0.9)
    );
  }

  await writeBinaryFile(`orig_${clientId}`, fullBlob);
  const initialRec: LocalPhotoRecord = {
    clientId,
    eventId,
    capturedAt,
    uploaderName,
    source: 'camera',
    state: 'saved',
    hdState: 'pending',
    width: video?.videoWidth || 1280,
    height: video?.videoHeight || 720,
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
      width: processed.width,
      height: processed.height,
      blurScore: processed.blurScore,
      tier1Size: processed.tier1Blob.size,
      thumbDataUrl: processed.thumbDataUrl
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
    await writeBinaryFile(`orig_${clientId}`, file);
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
      hdState: 'pending',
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
