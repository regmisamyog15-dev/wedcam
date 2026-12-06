// Studio-Grade 4-Shot Wedding Photo Booth Strip Compositor
// Features: True 3-second (3 · 2 · 1) pose countdown before EVERY shot, bright full-screen flash
// + shutter click ONLY after countdown finishes, exact viewfinder aspect-ratio crop (zero stretching),
// selfie mirror, active filter baking, and archival cotton-paper print strip layout.
import { FilmFilterId, applyCanvasEffects } from './cameraEffects';
import { computeAspectCrop } from './cameraCapture';
import { DogFacePose } from './dogFilterEngine';

export interface PhotoBoothOptions {
  footerTitle?: string;
  filterId?: FilmFilterId;
  mirrorX?: boolean;
  digitalZoom?: number;
  /** Exact aspect ratio (width / height) of the live viewfinder so strip frames match 1:1 */
  targetAspect?: number;
  getDogPoses?: () => DogFacePose[];
  /** Milliseconds per countdown tick (default 1000ms -> true 3-second 3-2-1 countdown per shot) */
  countdownStepMs?: number;
  onProgress?: (state: { shot: number; countdown: number | null; justClicked?: boolean }) => void;
  onShotFlash?: (shot: number) => Promise<void> | void;
}

const MONTHS_SHORT = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

function formatPrintDate(d: Date): string {
  return `${MONTHS_SHORT[d.getMonth()]} ${String(d.getDate()).padStart(2, '0')}, ${d.getFullYear()}`;
}

export async function capturePhotoBoothStrip(
  video: HTMLVideoElement | null,
  footerTitleOrOpts: string | PhotoBoothOptions = 'WEDDING PHOTO BOOTH',
  legacyOnFrameCount?: (shotIndex: number) => void
): Promise<{ blob: Blob; thumbDataUrl: string }> {
  const opts: PhotoBoothOptions =
    typeof footerTitleOrOpts === 'string'
      ? {
          footerTitle: footerTitleOrOpts,
          onProgress: legacyOnFrameCount ? ({ shot }) => legacyOnFrameCount(shot) : undefined
        }
      : footerTitleOrOpts;

  const footerTitle = opts.footerTitle || 'WEDDING PHOTO BOOTH';
  const filterId = opts.filterId || 'natural';
  const mirrorX = !!opts.mirrorX;
  const digitalZoom = Math.max(1, opts.digitalZoom || 1);
  // True 3-second timer: 1000ms for "3", 1000ms for "2", 1000ms for "1" -> then click + flash!
  const stepMs = opts.countdownStepMs ?? 1000;

  // Match each booth frame to the live viewfinder's exact aspect ratio (default 3:4 portrait on phones)
  const fallbackAspect =
    video && video.videoWidth > 0 && video.videoHeight > 0 ? video.videoWidth / video.videoHeight : 3 / 4;
  const frameAspect =
    opts.targetAspect && Number.isFinite(opts.targetAspect) && opts.targetAspect > 0.35 && opts.targetAspect < 2.2
      ? opts.targetAspect
      : fallbackAspect;

  const frameW = 1080;
  const frameH = Math.max(520, Math.min(1620, Math.round(frameW / frameAspect)));
  const pad = 54;
  const gap = 32;
  const footerH = 216;
  const stripW = frameW + pad * 2;
  const stripH = pad + 4 * frameH + 3 * gap + footerH;

  const stripCanvas = document.createElement('canvas');
  stripCanvas.width = stripW;
  stripCanvas.height = stripH;
  const ctx = stripCanvas.getContext('2d')!;

  // Archival warm cotton photo-paper stock
  ctx.fillStyle = '#FAF8F4';
  ctx.fillRect(0, 0, stripW, stripH);

  // Subtle outer editorial hairline border
  ctx.strokeStyle = 'rgba(28, 28, 30, 0.08)';
  ctx.lineWidth = 2;
  ctx.strokeRect(10, 10, stripW - 20, stripH - 20);

  const frameCanvas = document.createElement('canvas');
  frameCanvas.width = frameW;
  frameCanvas.height = frameH;
  const fCtx = frameCanvas.getContext('2d')!;

  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

  for (let i = 0; i < 4; i++) {
    const shotNum = i + 1;

    // Strict 3 - 2 - 1 countdown (3 full seconds) BEFORE clicking & flashing!
    for (let c = 3; c >= 1; c--) {
      opts.onProgress?.({ shot: shotNum, countdown: c, justClicked: false });
      await wait(stepMs);
    }

    // Countdown finished -> NOW click + bright screen flash to show the shot was taken!
    opts.onProgress?.({ shot: shotNum, countdown: null, justClicked: true });
    await opts.onShotFlash?.(shotNum);
    // 95ms illumination delay so the white screen flash lights up faces and visibly signals capture
    await wait(95);

    // Capture exact same aspect ratio as the viewfinder (never stretched!)
    fCtx.clearRect(0, 0, frameW, frameH);
    const rawW = video?.videoWidth || frameW;
    const rawH = video?.videoHeight || frameH;
    if (video && video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0) {
      const crop = computeAspectCrop(rawW, rawH, frameW / frameH, digitalZoom, Math.max(frameW, frameH));
      fCtx.drawImage(video, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, frameW, frameH);
    } else {
      fCtx.fillStyle = i % 2 === 0 ? '#1C1C1E' : '#2C2C2E';
      fCtx.fillRect(0, 0, frameW, frameH);
    }

    const styledFrame =
      filterId !== 'natural' || mirrorX
        ? applyCanvasEffects(frameCanvas, {
            filterId,
            mirrorX,
            dogPoses: filterId === 'dog' ? opts.getDogPoses?.() : undefined,
            videoWidth: rawW,
            videoHeight: rawH,
            objectCover: true,
            capturedAt: new Date()
          })
        : frameCanvas;

    const y = pad + i * (frameH + gap);
    ctx.drawImage(styledFrame, pad, y, frameW, frameH);

    // Subtle crisp inset frame stroke + tiny film-strip frame index
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.1)';
    ctx.lineWidth = 2;
    ctx.strokeRect(pad, y, frameW, frameH);

    ctx.fillStyle = 'rgba(28, 28, 30, 0.42)';
    ctx.font = '600 13px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`0${shotNum}`, stripW - 14, y + 18);

    // Natural breather after flash so guests see "Clicked!" before the next 3-2-1 starts
    if (i < 3) {
      await wait(480);
    }
  }

  // Refined editorial footer typography
  const footerCenterY = stripH - footerH / 2;
  ctx.fillStyle = '#1D1D1F';
  ctx.font = '700 24px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(footerTitle.toUpperCase().slice(0, 40), stripW / 2, footerCenterY - 6);

  ctx.fillStyle = '#86868B';
  ctx.font = '600 14px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(`WEDCAM PHOTO BOOTH  ·  ${formatPrintDate(new Date())}`, stripW / 2, footerCenterY + 24);

  const blob = await new Promise<Blob>((r) =>
    stripCanvas.toBlob((b) => r(b || new Blob([], { type: 'image/jpeg' })), 'image/jpeg', 0.95)
  );
  const thumbDataUrl = stripCanvas.toDataURL('image/jpeg', 0.55);
  return { blob, thumbDataUrl };
}
