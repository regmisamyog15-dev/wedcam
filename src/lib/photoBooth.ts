// Studio-Grade 4-Shot Wedding Photo Booth Strip Compositor
// Features: 3-2-1 pose countdown between every shot, bright studio flash + shutter click per frame,
// proper center-crop (no stretching), selfie mirror, active filter baking, and archival print layout.
import { FilmFilterId, applyCanvasEffects } from './cameraEffects';
import { DogFacePose } from './dogFilterEngine';

export interface PhotoBoothOptions {
  footerTitle?: string;
  filterId?: FilmFilterId;
  mirrorX?: boolean;
  digitalZoom?: number;
  getDogPoses?: () => DogFacePose[];
  /** Milliseconds per countdown tick (default 650ms -> ~2s per pose so guests can strike a pose!) */
  countdownStepMs?: number;
  onProgress?: (state: { shot: number; countdown: number | null }) => void;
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
  const stepMs = opts.countdownStepMs ?? 650;

  const frameW = 720;
  const frameH = 540; // Crisp 4:3 classic photo booth frame
  const pad = 38;
  const gap = 24;
  const footerH = 148;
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

    // 3 - 2 - 1 countdown so guests have plenty of time to pose for every single frame
    for (let c = 3; c >= 1; c--) {
      opts.onProgress?.({ shot: shotNum, countdown: c });
      await wait(stepMs);
    }

    // Trigger bright studio flash + hardware torch + shutter click right as the frame snaps
    opts.onProgress?.({ shot: shotNum, countdown: null });
    await opts.onShotFlash?.(shotNum);
    // Tiny pause (85ms) so screen flash / camera LED actually illuminates faces on real phones
    await wait(85);

    // Capture center-cropped 4:3 frame (never stretched!) respecting digital zoom
    fCtx.clearRect(0, 0, frameW, frameH);
    if (video && video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0) {
      const vw = video.videoWidth / digitalZoom;
      const vh = video.videoHeight / digitalZoom;
      const targetAspect = frameW / frameH;
      const videoAspect = vw / vh;

      let sx = (video.videoWidth - vw) / 2;
      let sy = (video.videoHeight - vh) / 2;
      let sw = vw;
      let sh = vh;

      if (videoAspect > targetAspect) {
        sw = vh * targetAspect;
        sx = (video.videoWidth - sw) / 2;
      } else {
        sh = vw / targetAspect;
        sy = (video.videoHeight - sh) / 2;
      }
      fCtx.drawImage(video, sx, sy, sw, sh, 0, 0, frameW, frameH);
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

    // Natural breather after flash so guests see the shot landed before next 3-2-1 starts
    if (i < 3) {
      await wait(420);
    }
  }

  // Refined editorial footer typography
  const footerCenterY = stripH - footerH / 2;
  ctx.fillStyle = '#1D1D1F';
  ctx.font = '700 25px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(footerTitle.toUpperCase().slice(0, 40), stripW / 2, footerCenterY - 6);

  ctx.fillStyle = '#86868B';
  ctx.font = '600 15px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(`WEDCAM PHOTO BOOTH  ·  ${formatPrintDate(new Date())}`, stripW / 2, footerCenterY + 26);

  const blob = await new Promise<Blob>((r) =>
    stripCanvas.toBlob((b) => r(b || new Blob([], { type: 'image/jpeg' })), 'image/jpeg', 0.92)
  );
  const thumbDataUrl = stripCanvas.toDataURL('image/jpeg', 0.55);
  return { blob, thumbDataUrl };
}
