// Studio-Grade Real-Time Snapchat Viral Dog AR Lens Engine
// Features: 68-landmark face tracking (multi-face!), 3D head yaw foreshortening,
// 300ms flicker-free tracking grace, painterly layered fur ears, wet-leather glossy nose,
// curved whiskers, and spring-animated interactive pink puppy tongue on mouth open.

export interface DogFacePose {
  // Coordinates normalized [0..1] in source video space
  centerX: number;
  centerY: number;
  faceWidth: number;
  faceHeight: number;
  rollRad: number;
  yawFactor: number; // -1 (turned left) .. 0 (straight) .. +1 (turned right)
  leftEarX: number;
  leftEarY: number;
  rightEarX: number;
  rightEarY: number;
  noseX: number;
  noseY: number;
  mouthX: number;
  mouthY: number;
  mouthOpenRatio: number;
  tongueProgress: number; // Smoothed 0..1 spring state for tongue extension
  lastSeenMs: number;
}

type FaceApiModule = typeof import('@vladmandic/face-api');

let faceApiPromise: Promise<FaceApiModule | null> | null = null;
let modelsLoaded = false;

export async function ensureDogTrackerReady(): Promise<FaceApiModule | null> {
  if (typeof window === 'undefined') return null;
  if (!faceApiPromise) {
    faceApiPromise = (async () => {
      try {
        const faceapi = await import('@vladmandic/face-api');
        if (!modelsLoaded) {
          await Promise.all([
            faceapi.nets.tinyFaceDetector.loadFromUri('/models'),
            faceapi.nets.faceLandmark68TinyNet.loadFromUri('/models')
          ]);
          modelsLoaded = true;
        }
        return faceapi;
      } catch {
        return null;
      }
    })();
  }
  return faceApiPromise;
}

function avgPoint(pts: Array<{ x: number; y: number }>): { x: number; y: number } {
  let sx = 0;
  let sy = 0;
  for (const p of pts) {
    sx += p.x;
    sy += p.y;
  }
  const n = Math.max(1, pts.length);
  return { x: sx / n, y: sy / n };
}

export async function detectDogFacesFromVideo(video: HTMLVideoElement): Promise<DogFacePose[]> {
  if (!video || video.readyState < 2 || !video.videoWidth || !video.videoHeight) return [];
  const faceapi = await ensureDogTrackerReady();
  if (!faceapi) return [];

  try {
    const detections = await faceapi
      .detectAllFaces(
        video,
        new faceapi.TinyFaceDetectorOptions({ inputSize: 160, scoreThreshold: 0.3 })
      )
      .withFaceLandmarks(true);

    const vw = video.videoWidth;
    const vh = video.videoHeight;
    const now = performance.now();

    return detections.map((det) => {
      const box = det.detection.box;
      const lm = det.landmarks;
      const leftEye = avgPoint(lm.getLeftEye());
      const rightEye = avgPoint(lm.getRightEye());
      const nosePts = lm.getNose();
      const noseTip = nosePts[3] || avgPoint(nosePts);
      const mouthPts = lm.getMouth();
      const upperInnerLip = mouthPts[14] || mouthPts[3] || avgPoint(mouthPts);
      const lowerInnerLip = mouthPts[18] || mouthPts[9] || avgPoint(mouthPts);
      const mouthCenter = avgPoint([upperInnerLip, lowerInnerLip]);

      const rollRad = Math.atan2(rightEye.y - leftEye.y, rightEye.x - leftEye.x);
      const eyeDist = Math.hypot(rightEye.x - leftEye.x, rightEye.y - leftEye.y);
      const faceW = Math.max(box.width, eyeDist * 2.25);
      const faceH = Math.max(box.height, faceW * 1.15);

      const cosR = Math.cos(rollRad);
      const sinR = Math.sin(rollRad);
      const eyeMidX = (leftEye.x + rightEye.x) / 2;
      const eyeMidY = (leftEye.y + rightEye.y) / 2;

      // Estimate 3D horizontal yaw (-1..+1) from how far nose deviates from eye midpoint along face X-axis
      const noseRelX = (noseTip.x - eyeMidX) * cosR + (noseTip.y - eyeMidY) * sinR;
      const yawFactor = Math.max(-0.85, Math.min(0.85, noseRelX / Math.max(1, eyeDist * 0.65)));

      // Anchor floppy ears to temples, shifting slightly with 3D head yaw
      const leftEarOffsetX = faceW * (0.44 - yawFactor * 0.08);
      const rightEarOffsetX = faceW * (0.44 + yawFactor * 0.08);
      const earOffsetY = -faceH * 0.45;

      const leftEarPxX = eyeMidX - leftEarOffsetX * cosR - earOffsetY * sinR;
      const leftEarPxY = eyeMidY - leftEarOffsetX * sinR + earOffsetY * cosR;
      const rightEarPxX = eyeMidX + rightEarOffsetX * cosR - earOffsetY * sinR;
      const rightEarPxY = eyeMidY + rightEarOffsetX * sinR + earOffsetY * cosR;

      const mouthGap = Math.hypot(lowerInnerLip.x - upperInnerLip.x, lowerInnerLip.y - upperInnerLip.y);
      const mouthOpenRatio = mouthGap / Math.max(1, faceH);

      return {
        centerX: (box.x + box.width / 2) / vw,
        centerY: (box.y + box.height / 2) / vh,
        faceWidth: faceW / vw,
        faceHeight: faceH / vh,
        rollRad,
        yawFactor,
        leftEarX: leftEarPxX / vw,
        leftEarY: leftEarPxY / vh,
        rightEarX: rightEarPxX / vw,
        rightEarY: rightEarPxY / vh,
        noseX: noseTip.x / vw,
        noseY: noseTip.y / vh,
        mouthX: mouthCenter.x / vw,
        mouthY: mouthCenter.y / vh,
        mouthOpenRatio,
        tongueProgress: mouthOpenRatio > 0.09 ? 1 : 0,
        lastSeenMs: now
      };
    });
  } catch {
    return [];
  }
}

export function smoothDogPoses(prev: DogFacePose[], next: DogFacePose[], alpha = 0.42): DogFacePose[] {
  const now = performance.now();
  // 300ms grace persistence prevents ears/nose from blinking on a single blurry frame
  if (next.length === 0) {
    return prev.filter((p) => now - p.lastSeenMs < 300);
  }
  if (prev.length === 0) return next;

  return next.map((n, idx) => {
    // Match closest previous pose so multi-face swaps don't snap
    let bestPrev = prev[idx];
    let bestDist = Infinity;
    for (const cand of prev) {
      const d = Math.hypot(n.centerX - cand.centerX, n.centerY - cand.centerY);
      if (d < bestDist) {
        bestDist = d;
        bestPrev = cand;
      }
    }
    if (!bestPrev || bestDist > 0.24) return n;

    const lerp = (a: number, b: number, f = alpha) => a + (b - a) * f;
    const targetTongue = n.mouthOpenRatio > 0.088 ? Math.min(1, (n.mouthOpenRatio - 0.06) * 8) : 0;
    const tongueProgress = lerp(bestPrev.tongueProgress, targetTongue, targetTongue > bestPrev.tongueProgress ? 0.55 : 0.35);

    return {
      centerX: lerp(bestPrev.centerX, n.centerX),
      centerY: lerp(bestPrev.centerY, n.centerY),
      faceWidth: lerp(bestPrev.faceWidth, n.faceWidth),
      faceHeight: lerp(bestPrev.faceHeight, n.faceHeight),
      rollRad: lerp(bestPrev.rollRad, n.rollRad),
      yawFactor: lerp(bestPrev.yawFactor, n.yawFactor, 0.35),
      leftEarX: lerp(bestPrev.leftEarX, n.leftEarX),
      leftEarY: lerp(bestPrev.leftEarY, n.leftEarY),
      rightEarX: lerp(bestPrev.rightEarX, n.rightEarX),
      rightEarY: lerp(bestPrev.rightEarY, n.rightEarY),
      noseX: lerp(bestPrev.noseX, n.noseX),
      noseY: lerp(bestPrev.noseY, n.noseY),
      mouthX: lerp(bestPrev.mouthX, n.mouthX),
      mouthY: lerp(bestPrev.mouthY, n.mouthY),
      mouthOpenRatio: lerp(bestPrev.mouthOpenRatio, n.mouthOpenRatio, 0.5),
      tongueProgress,
      lastSeenMs: now
    };
  });
}

function drawPainterlyFloppyEar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  angle: number,
  side: 'left' | 'right',
  wagRad: number,
  depthScale: number
) {
  const dir = side === 'left' ? -1 : 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle + dir * (0.2 + wagRad));
  ctx.scale(depthScale, 0.94 + depthScale * 0.06);

  // Realistic soft ambient occlusion shadow cast onto hair/forehead
  ctx.shadowColor = 'rgba(22, 10, 4, 0.42)';
  ctx.shadowBlur = size * 0.18;
  ctx.shadowOffsetX = dir * size * 0.04;
  ctx.shadowOffsetY = size * 0.09;

  // Base sculpted floppy puppy ear shape (rich golden-caramel fur)
  const outerGrad = ctx.createRadialGradient(
    dir * size * 0.12,
    size * 0.18,
    size * 0.05,
    dir * size * 0.25,
    size * 0.55,
    size * 0.95
  );
  outerGrad.addColorStop(0, '#D4985B');
  outerGrad.addColorStop(0.38, '#AC6E38');
  outerGrad.addColorStop(0.75, '#7E4A21');
  outerGrad.addColorStop(1, '#4E2A10');

  ctx.beginPath();
  ctx.moveTo(-dir * size * 0.06, -size * 0.04);
  ctx.bezierCurveTo(
    dir * size * 0.42,
    -size * 0.22,
    dir * size * 0.78,
    size * 0.26,
    dir * size * 0.56,
    size * 0.88
  );
  ctx.bezierCurveTo(
    dir * size * 0.42,
    size * 1.18,
    -dir * size * 0.02,
    size * 1.06,
    -dir * size * 0.12,
    size * 0.68
  );
  ctx.bezierCurveTo(-dir * size * 0.2, size * 0.32, -dir * size * 0.16, size * 0.06, -dir * size * 0.06, -size * 0.04);
  ctx.closePath();
  ctx.fillStyle = outerGrad;
  ctx.fill();
  ctx.shadowColor = 'transparent';

  // Clip inside ear for organic fur shading, chocolate beagle spot & velvety inner fold
  ctx.save();
  ctx.clip();

  // Classic viral Snapchat dark cocoa ear patch (organic double-blob)
  const spotGrad = ctx.createRadialGradient(
    dir * size * 0.34,
    size * 0.46,
    size * 0.03,
    dir * size * 0.34,
    size * 0.46,
    size * 0.34
  );
  spotGrad.addColorStop(0, '#3D1E0A');
  spotGrad.addColorStop(0.75, '#542B12');
  spotGrad.addColorStop(1, 'rgba(84, 43, 18, 0)');
  ctx.fillStyle = spotGrad;
  ctx.beginPath();
  ctx.ellipse(dir * size * 0.34, size * 0.46, size * 0.25, size * 0.34, dir * 0.18, 0, Math.PI * 2);
  ctx.fill();

  // Velvety folded inner ear highlight (warm cream-peach fur)
  const innerGrad = ctx.createLinearGradient(-dir * size * 0.08, size * 0.16, dir * size * 0.22, size * 0.92);
  innerGrad.addColorStop(0, '#F7DEC5');
  innerGrad.addColorStop(0.55, '#E5B48C');
  innerGrad.addColorStop(1, '#B3784C');
  ctx.beginPath();
  ctx.ellipse(dir * size * 0.03, size * 0.56, size * 0.15, size * 0.32, dir * 0.08, 0, Math.PI * 2);
  ctx.fillStyle = innerGrad;
  ctx.fill();

  // Fine directional painterly fur strokes along ear contour
  ctx.strokeStyle = 'rgba(255, 232, 198, 0.28)';
  ctx.lineWidth = Math.max(1, size * 0.022);
  ctx.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const t = i / 7;
    const fx = dir * size * (0.04 + t * 0.36);
    const fy = size * (0.08 + t * 0.68);
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx + dir * size * 0.09, fy + size * 0.14);
    ctx.stroke();
  }

  // Soft sunlit rim highlight along top fold of ear
  ctx.strokeStyle = 'rgba(255, 240, 210, 0.42)';
  ctx.lineWidth = Math.max(1.5, size * 0.035);
  ctx.beginPath();
  ctx.moveTo(-dir * size * 0.02, 0);
  ctx.quadraticCurveTo(dir * size * 0.38, -size * 0.12, dir * size * 0.55, size * 0.32);
  ctx.stroke();

  ctx.restore();
  ctx.restore();
}

function drawSculptedPuppySnoutAndNose(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  faceW: number,
  angle: number
) {
  const noseW = faceW * 0.34;
  const noseH = noseW * 0.68;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  // Soft translucent warm-peach rosy blush on cheeks
  for (const s of [-1, 1]) {
    const blush = ctx.createRadialGradient(s * noseW * 0.92, noseH * 0.42, 1, s * noseW * 0.92, noseH * 0.42, noseW * 0.62);
    blush.addColorStop(0, 'rgba(255, 132, 148, 0.3)');
    blush.addColorStop(1, 'rgba(255, 132, 148, 0)');
    ctx.fillStyle = blush;
    ctx.beginPath();
    ctx.arc(s * noseW * 0.92, noseH * 0.42, noseW * 0.62, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft golden-cream fur highlight blending across nose bridge & upper muzzle
  const bridge = ctx.createRadialGradient(0, -noseH * 0.25, noseW * 0.08, 0, 0, noseW * 0.85);
  bridge.addColorStop(0, 'rgba(240, 198, 152, 0.44)');
  bridge.addColorStop(0.65, 'rgba(204, 150, 100, 0.18)');
  bridge.addColorStop(1, 'rgba(204, 150, 100, 0)');
  ctx.fillStyle = bridge;
  ctx.beginPath();
  ctx.ellipse(0, -noseH * 0.05, noseW * 0.85, noseH * 0.72, 0, 0, Math.PI * 2);
  ctx.fill();

  // Soft philtrum crease below nose + cute whisker dots + delicate tapered whiskers
  ctx.strokeStyle = 'rgba(58, 32, 16, 0.32)';
  ctx.lineWidth = Math.max(1.2, noseW * 0.028);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, noseH * 0.46);
  ctx.lineTo(0, noseH * 0.78);
  ctx.stroke();

  for (const s of [-1, 1]) {
    // Whisker follicle dots
    ctx.fillStyle = 'rgba(58, 32, 16, 0.55)';
    const dots = [
      [0.56, 0.44],
      [0.72, 0.54],
      [0.52, 0.64]
    ];
    for (const [dx, dy] of dots) {
      ctx.beginPath();
      ctx.arc(s * noseW * dx, noseH * dy, Math.max(1.3, noseW * 0.03), 0, Math.PI * 2);
      ctx.fill();
    }

    // Fine graceful whiskers
    ctx.strokeStyle = 'rgba(255, 245, 232, 0.58)';
    ctx.lineWidth = Math.max(1, noseW * 0.02);
    const whiskers = [
      [0.58, 0.44, 1.38, 0.28],
      [0.7, 0.55, 1.48, 0.56],
      [0.54, 0.65, 1.3, 0.82]
    ];
    for (const [x1, y1, x2, y2] of whiskers) {
      ctx.beginPath();
      ctx.moveTo(s * noseW * x1, noseH * y1);
      ctx.quadraticCurveTo(s * noseW * ((x1 + x2) / 2), noseH * (y1 - 0.06), s * noseW * x2, noseH * y2);
      ctx.stroke();
    }
  }

  // Sculpted 3D wet-leather puppy nose (iconic wide rounded shield silhouette)
  ctx.shadowColor = 'rgba(0, 0, 0, 0.42)';
  ctx.shadowBlur = noseW * 0.16;
  ctx.shadowOffsetY = noseH * 0.1;

  const noseGrad = ctx.createRadialGradient(-noseW * 0.14, -noseH * 0.24, noseW * 0.04, 0, noseH * 0.05, noseW * 0.62);
  noseGrad.addColorStop(0, '#5E453B');
  noseGrad.addColorStop(0.32, '#34221C');
  noseGrad.addColorStop(0.75, '#1B100D');
  noseGrad.addColorStop(1, '#0C0605');

  ctx.beginPath();
  ctx.moveTo(0, -noseH * 0.48);
  ctx.bezierCurveTo(noseW * 0.54, -noseH * 0.52, noseW * 0.62, -noseH * 0.02, noseW * 0.36, noseH * 0.3);
  ctx.bezierCurveTo(noseW * 0.18, noseH * 0.54, -noseW * 0.18, noseH * 0.54, -noseW * 0.36, noseH * 0.3);
  ctx.bezierCurveTo(-noseW * 0.62, -noseH * 0.02, -noseW * 0.54, -noseH * 0.52, 0, -noseH * 0.48);
  ctx.closePath();
  ctx.fillStyle = noseGrad;
  ctx.fill();
  ctx.shadowColor = 'transparent';

  // Subtle nose leather center cleft
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.lineWidth = Math.max(1.2, noseW * 0.032);
  ctx.beginPath();
  ctx.moveTo(0, noseH * 0.08);
  ctx.lineTo(0, noseH * 0.46);
  ctx.stroke();

  // Deep contoured nostrils
  ctx.fillStyle = '#050202';
  ctx.beginPath();
  ctx.ellipse(-noseW * 0.24, noseH * 0.06, noseW * 0.11, noseH * 0.095, -0.38, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(noseW * 0.24, noseH * 0.06, noseW * 0.11, noseH * 0.095, 0.38, 0, Math.PI * 2);
  ctx.fill();

  // Dual wet-gloss crescent specular highlights (makes nose look genuinely dimensional!)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.58)';
  ctx.beginPath();
  ctx.ellipse(-noseW * 0.16, -noseH * 0.24, noseW * 0.17, noseH * 0.085, -0.22, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.26)';
  ctx.beginPath();
  ctx.ellipse(noseW * 0.18, -noseH * 0.2, noseW * 0.1, noseH * 0.055, 0.25, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawSpringPuppyTongue(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  faceW: number,
  angle: number,
  progress: number,
  timeMs: number
) {
  if (progress <= 0.05) return;
  const clamped = Math.min(1.1, Math.max(0.05, progress));
  const tongueW = faceW * 0.27;
  const pantBob = Math.sin(timeMs / 95) * faceW * 0.025 * clamped;
  const tongueH = faceW * 0.48 * clamped + pantBob;
  const wag = Math.sin(timeMs / 135) * 0.14 * clamped;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle + wag);

  // Drop shadow cast on chin
  ctx.shadowColor = 'rgba(42, 8, 18, 0.38)';
  ctx.shadowBlur = tongueW * 0.2;
  ctx.shadowOffsetY = tongueW * 0.1;

  // 3D sculpted glossy bubble-gum pink tongue gradient
  const tongueGrad = ctx.createLinearGradient(0, 0, 0, tongueH);
  tongueGrad.addColorStop(0, '#B8274B');
  tongueGrad.addColorStop(0.2, '#EC4D74');
  tongueGrad.addColorStop(0.65, '#FF7597');
  tongueGrad.addColorStop(1, '#FFA3BA');

  ctx.beginPath();
  ctx.moveTo(-tongueW * 0.44, -tongueH * 0.04);
  ctx.bezierCurveTo(-tongueW * 0.58, tongueH * 0.48, -tongueW * 0.46, tongueH * 1.02, 0, tongueH);
  ctx.bezierCurveTo(tongueW * 0.46, tongueH * 1.02, tongueW * 0.58, tongueH * 0.48, tongueW * 0.44, -tongueH * 0.04);
  ctx.closePath();
  ctx.fillStyle = tongueGrad;
  ctx.fill();
  ctx.shadowColor = 'transparent';

  // Soft shadow tucked under upper lip so tongue emerges organically from the mouth
  const lipShadow = ctx.createLinearGradient(0, -tongueH * 0.04, 0, tongueH * 0.24);
  lipShadow.addColorStop(0, 'rgba(60, 8, 22, 0.65)');
  lipShadow.addColorStop(1, 'rgba(60, 8, 22, 0)');
  ctx.fillStyle = lipShadow;
  ctx.fill();

  // Center tongue groove
  ctx.strokeStyle = 'rgba(155, 24, 58, 0.5)';
  ctx.lineWidth = Math.max(1.5, tongueW * 0.065);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, tongueH * 0.05);
  ctx.lineTo(0, tongueH * 0.74);
  ctx.stroke();

  // Wet glossy saliva specular highlight
  ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
  ctx.beginPath();
  ctx.ellipse(-tongueW * 0.19, tongueH * 0.52, tongueW * 0.095, tongueH * 0.22, -0.08, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawSnapchatDogOverlay(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  poses: DogFacePose[],
  options?: {
    mirrorX?: boolean;
    timeMs?: number;
    videoWidth?: number;
    videoHeight?: number;
    objectCover?: boolean;
  }
): void {
  if (poses.length === 0) return;

  const mirrorX = !!options?.mirrorX;
  const timeMs = options?.timeMs ?? performance.now();

  let drawW = canvasW;
  let drawH = canvasH;
  let offsetX = 0;
  let offsetY = 0;

  if (options?.objectCover && options.videoWidth && options.videoHeight) {
    const scale = Math.max(canvasW / options.videoWidth, canvasH / options.videoHeight);
    drawW = options.videoWidth * scale;
    drawH = options.videoHeight * scale;
    offsetX = (canvasW - drawW) / 2;
    offsetY = (canvasH - drawH) / 2;
  }

  const mapX = (nx: number) => {
    const rawX = offsetX + nx * drawW;
    return mirrorX ? canvasW - rawX : rawX;
  };
  const mapY = (ny: number) => offsetY + ny * drawH;

  for (const pose of poses) {
    const faceW = pose.faceWidth * drawW;
    const earSize = faceW * 0.48;
    const angle = mirrorX ? -pose.rollRad : pose.rollRad;
    const wagRad = Math.sin(timeMs / 410) * 0.045;
    const yaw = pose.yawFactor || 0;

    // 3D yaw foreshortening: near ear gets slightly larger, far ear tucks naturally
    const leftDepth = Math.max(0.72, Math.min(1.12, 1 - yaw * 0.25));
    const rightDepth = Math.max(0.72, Math.min(1.12, 1 + yaw * 0.25));

    const lx = mapX(pose.leftEarX);
    const ly = mapY(pose.leftEarY);
    const rx = mapX(pose.rightEarX);
    const ry = mapY(pose.rightEarY);

    drawPainterlyFloppyEar(ctx, lx, ly, earSize, angle, mirrorX ? 'right' : 'left', wagRad, leftDepth);
    drawPainterlyFloppyEar(ctx, rx, ry, earSize, angle, mirrorX ? 'left' : 'right', -wagRad, rightDepth);

    // Interactive spring-animated pink tongue when mouth opens
    if (pose.tongueProgress > 0.05) {
      drawSpringPuppyTongue(
        ctx,
        mapX(pose.mouthX),
        mapY(pose.mouthY),
        faceW,
        angle,
        pose.tongueProgress,
        timeMs
      );
    }

    // 3D sculpted puppy snout, whiskers & wet-leather nose
    drawSculptedPuppySnoutAndNose(ctx, mapX(pose.noseX), mapY(pose.noseY), faceW, angle);
  }
}
