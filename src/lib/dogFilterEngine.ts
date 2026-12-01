// Real-time Snapchat-style Viral Dog Filter Tracker & Canvas2D Renderer
// Lazily loads @vladmandic/face-api tiny models (~272 KB in /models) ONLY when Dog filter is active.

export interface DogFacePose {
  // Coordinates normalized [0..1] in source video space
  centerX: number;
  centerY: number;
  faceWidth: number;
  faceHeight: number;
  rollRad: number;
  leftEarX: number;
  leftEarY: number;
  rightEarX: number;
  rightEarY: number;
  noseX: number;
  noseY: number;
  mouthX: number;
  mouthY: number;
  mouthOpenRatio: number;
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
        new faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.32 })
      )
      .withFaceLandmarks(true);

    const vw = video.videoWidth;
    const vh = video.videoHeight;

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
      const faceW = Math.max(box.width, eyeDist * 2.2);
      const faceH = Math.max(box.height, faceW * 1.15);

      // Anchor floppy ears up and outward from temples along head tilt vector
      const cosR = Math.cos(rollRad);
      const sinR = Math.sin(rollRad);
      const eyeMidX = (leftEye.x + rightEye.x) / 2;
      const eyeMidY = (leftEye.y + rightEye.y) / 2;

      const earOffsetX = faceW * 0.44;
      const earOffsetY = -faceH * 0.44;

      const leftEarPxX = eyeMidX - earOffsetX * cosR - earOffsetY * sinR;
      const leftEarPxY = eyeMidY - earOffsetX * sinR + earOffsetY * cosR;
      const rightEarPxX = eyeMidX + earOffsetX * cosR - earOffsetY * sinR;
      const rightEarPxY = eyeMidY + earOffsetX * sinR + earOffsetY * cosR;

      const mouthGap = Math.hypot(lowerInnerLip.x - upperInnerLip.x, lowerInnerLip.y - upperInnerLip.y);
      const mouthOpenRatio = mouthGap / Math.max(1, faceH);

      return {
        centerX: (box.x + box.width / 2) / vw,
        centerY: (box.y + box.height / 2) / vh,
        faceWidth: faceW / vw,
        faceHeight: faceH / vh,
        rollRad,
        leftEarX: leftEarPxX / vw,
        leftEarY: leftEarPxY / vh,
        rightEarX: rightEarPxX / vw,
        rightEarY: rightEarPxY / vh,
        noseX: noseTip.x / vw,
        noseY: noseTip.y / vh,
        mouthX: mouthCenter.x / vw,
        mouthY: mouthCenter.y / vh,
        mouthOpenRatio
      };
    });
  } catch {
    return [];
  }
}

export function smoothDogPoses(prev: DogFacePose[], next: DogFacePose[], alpha = 0.45): DogFacePose[] {
  if (next.length === 0) return [];
  if (prev.length === 0) return next;
  return next.map((n, idx) => {
    const p = prev[idx];
    if (!p) return n;
    // Only smooth if reasonably close to previous face position
    const dist = Math.hypot(n.centerX - p.centerX, n.centerY - p.centerY);
    if (dist > 0.22) return n;
    const lerp = (a: number, b: number) => a + (b - a) * alpha;
    return {
      centerX: lerp(p.centerX, n.centerX),
      centerY: lerp(p.centerY, n.centerY),
      faceWidth: lerp(p.faceWidth, n.faceWidth),
      faceHeight: lerp(p.faceHeight, n.faceHeight),
      rollRad: lerp(p.rollRad, n.rollRad),
      leftEarX: lerp(p.leftEarX, n.leftEarX),
      leftEarY: lerp(p.leftEarY, n.leftEarY),
      rightEarX: lerp(p.rightEarX, n.rightEarX),
      rightEarY: lerp(p.rightEarY, n.rightEarY),
      noseX: lerp(p.noseX, n.noseX),
      noseY: lerp(p.noseY, n.noseY),
      mouthX: lerp(p.mouthX, n.mouthX),
      mouthY: lerp(p.mouthY, n.mouthY),
      mouthOpenRatio: lerp(p.mouthOpenRatio, n.mouthOpenRatio)
    };
  });
}

function drawFloppyEar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  angle: number,
  side: 'left' | 'right',
  wagRad: number
) {
  const dir = side === 'left' ? -1 : 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle + dir * (0.22 + wagRad));

  // Soft drop shadow behind ear
  ctx.shadowColor = 'rgba(28, 14, 6, 0.35)';
  ctx.shadowBlur = size * 0.14;
  ctx.shadowOffsetY = size * 0.06;

  // Outer floppy puppy ear silhouette (caramel-brown fur gradient)
  const outerGrad = ctx.createLinearGradient(0, -size * 0.2, dir * size * 0.45, size * 0.95);
  outerGrad.addColorStop(0, '#B87B44');
  outerGrad.addColorStop(0.55, '#8E5629');
  outerGrad.addColorStop(1, '#633818');

  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(
    dir * size * 0.52,
    -size * 0.16,
    dir * size * 0.72,
    size * 0.48,
    dir * size * 0.42,
    size * 0.96
  );
  ctx.bezierCurveTo(
    dir * size * 0.18,
    size * 1.12,
    -dir * size * 0.12,
    size * 0.92,
    -dir * size * 0.14,
    size * 0.52
  );
  ctx.bezierCurveTo(-dir * size * 0.16, size * 0.2, -dir * size * 0.1, 0, 0, 0);
  ctx.closePath();
  ctx.fillStyle = outerGrad;
  ctx.fill();

  // Turn off shadow for inner details
  ctx.shadowColor = 'transparent';

  // Iconic Snapchat spotted puppy ear patch
  ctx.beginPath();
  ctx.ellipse(dir * size * 0.28, size * 0.42, size * 0.18, size * 0.25, dir * 0.2, 0, Math.PI * 2);
  ctx.fillStyle = '#4B2810';
  ctx.fill();

  // Warm cream inner ear fold
  const innerGrad = ctx.createLinearGradient(0, size * 0.15, dir * size * 0.2, size * 0.85);
  innerGrad.addColorStop(0, '#F5D6BA');
  innerGrad.addColorStop(1, '#DFAA84');
  ctx.beginPath();
  ctx.ellipse(dir * size * 0.06, size * 0.54, size * 0.12, size * 0.26, dir * 0.1, 0, Math.PI * 2);
  ctx.fillStyle = innerGrad;
  ctx.fill();

  // Soft golden fur rim highlight
  ctx.strokeStyle = 'rgba(255, 224, 185, 0.35)';
  ctx.lineWidth = Math.max(1.5, size * 0.03);
  ctx.stroke();

  ctx.restore();
}

function drawPuppyNoseAndMuzzle(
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

  // Subtle warm puppy muzzle pads + rosy cheeks
  const cheekGradL = ctx.createRadialGradient(-noseW * 0.85, noseH * 0.35, 1, -noseW * 0.85, noseH * 0.35, noseW * 0.55);
  cheekGradL.addColorStop(0, 'rgba(255, 145, 155, 0.28)');
  cheekGradL.addColorStop(1, 'rgba(255, 145, 155, 0)');
  ctx.fillStyle = cheekGradL;
  ctx.beginPath();
  ctx.arc(-noseW * 0.85, noseH * 0.35, noseW * 0.55, 0, Math.PI * 2);
  ctx.fill();

  const cheekGradR = ctx.createRadialGradient(noseW * 0.85, noseH * 0.35, 1, noseW * 0.85, noseH * 0.35, noseW * 0.55);
  cheekGradR.addColorStop(0, 'rgba(255, 145, 155, 0.28)');
  cheekGradR.addColorStop(1, 'rgba(255, 145, 155, 0)');
  ctx.fillStyle = cheekGradR;
  ctx.beginPath();
  ctx.arc(noseW * 0.85, noseH * 0.35, noseW * 0.55, 0, Math.PI * 2);
  ctx.fill();

  // Soft tan fur bridge above nose
  const bridgeGrad = ctx.createRadialGradient(0, -noseH * 0.2, noseW * 0.1, 0, 0, noseW * 0.72);
  bridgeGrad.addColorStop(0, 'rgba(218, 166, 114, 0.36)');
  bridgeGrad.addColorStop(1, 'rgba(218, 166, 114, 0)');
  ctx.fillStyle = bridgeGrad;
  ctx.beginPath();
  ctx.ellipse(0, -noseH * 0.1, noseW * 0.72, noseH * 0.65, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cute whisker dots + delicate whiskers
  ctx.fillStyle = 'rgba(65, 36, 18, 0.55)';
  const dotOffsets = [
    [-0.58, 0.42],
    [-0.72, 0.56],
    [-0.5, 0.6],
    [0.58, 0.42],
    [0.72, 0.56],
    [0.5, 0.6]
  ];
  for (const [dx, dy] of dotOffsets) {
    ctx.beginPath();
    ctx.arc(noseW * dx, noseH * dy, Math.max(1.4, noseW * 0.032), 0, Math.PI * 2);
    ctx.fill();
  }

  // Glossy dark puppy nose (iconic rounded heart/shield shape)
  ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
  ctx.shadowBlur = noseW * 0.12;
  ctx.shadowOffsetY = noseH * 0.08;

  const noseGrad = ctx.createRadialGradient(-noseW * 0.12, -noseH * 0.22, noseW * 0.05, 0, 0, noseW * 0.6);
  noseGrad.addColorStop(0, '#4E3931');
  noseGrad.addColorStop(0.45, '#251814');
  noseGrad.addColorStop(1, '#120A08');

  ctx.beginPath();
  ctx.moveTo(0, -noseH * 0.46);
  ctx.bezierCurveTo(noseW * 0.52, -noseH * 0.5, noseW * 0.58, -noseH * 0.04, noseW * 0.34, noseH * 0.28);
  ctx.bezierCurveTo(noseW * 0.16, noseH * 0.52, -noseW * 0.16, noseH * 0.52, -noseW * 0.34, noseH * 0.28);
  ctx.bezierCurveTo(-noseW * 0.58, -noseH * 0.04, -noseW * 0.52, -noseH * 0.5, 0, -noseH * 0.46);
  ctx.closePath();
  ctx.fillStyle = noseGrad;
  ctx.fill();
  ctx.shadowColor = 'transparent';

  // Nostrils
  ctx.fillStyle = '#090504';
  ctx.beginPath();
  ctx.ellipse(-noseW * 0.22, noseH * 0.06, noseW * 0.1, noseH * 0.09, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(noseW * 0.22, noseH * 0.06, noseW * 0.1, noseH * 0.09, 0.35, 0, Math.PI * 2);
  ctx.fill();

  // Wet glossy nose specular highlight
  ctx.fillStyle = 'rgba(255, 255, 255, 0.48)';
  ctx.beginPath();
  ctx.ellipse(-noseW * 0.14, -noseH * 0.22, noseW * 0.16, noseH * 0.09, -0.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawAnimatedPuppyTongue(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  faceW: number,
  angle: number,
  openAmount: number,
  timeMs: number
) {
  const scale = Math.min(1.15, Math.max(0.45, openAmount * 6.2));
  const tongueW = faceW * 0.26;
  const tongueH = faceW * 0.44 * scale;
  const wag = Math.sin(timeMs / 135) * 0.12;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle + wag);

  ctx.shadowColor = 'rgba(0, 0, 0, 0.28)';
  ctx.shadowBlur = tongueW * 0.15;
  ctx.shadowOffsetY = tongueW * 0.08;

  const tongueGrad = ctx.createLinearGradient(0, 0, 0, tongueH);
  tongueGrad.addColorStop(0, '#E84A70');
  tongueGrad.addColorStop(0.45, '#FF6F91');
  tongueGrad.addColorStop(1, '#FF94B0');

  ctx.beginPath();
  ctx.moveTo(-tongueW * 0.46, -tongueH * 0.05);
  ctx.bezierCurveTo(-tongueW * 0.56, tongueH * 0.52, -tongueW * 0.42, tongueH, 0, tongueH);
  ctx.bezierCurveTo(tongueW * 0.42, tongueH, tongueW * 0.56, tongueH * 0.52, tongueW * 0.46, -tongueH * 0.05);
  ctx.closePath();
  ctx.fillStyle = tongueGrad;
  ctx.fill();
  ctx.shadowColor = 'transparent';

  // Center crease
  ctx.strokeStyle = 'rgba(182, 36, 72, 0.45)';
  ctx.lineWidth = Math.max(1.5, tongueW * 0.06);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, tongueH * 0.06);
  ctx.lineTo(0, tongueH * 0.72);
  ctx.stroke();

  // Wet glossy sheen
  ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
  ctx.beginPath();
  ctx.ellipse(-tongueW * 0.18, tongueH * 0.48, tongueW * 0.1, tongueH * 0.22, -0.1, 0, Math.PI * 2);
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

  // Compute video -> canvas mapping (supports CSS object-cover on live viewfinder AND 1:1 on capture canvas)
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
    const earSize = faceW * 0.46;
    const angle = mirrorX ? -pose.rollRad : pose.rollRad;
    const wagRad = Math.sin(timeMs / 420) * 0.04;

    // 1. Floppy Puppy Ears (swap sides visually when mirrored so left/right flop outward naturally)
    const lx = mapX(pose.leftEarX);
    const ly = mapY(pose.leftEarY);
    const rx = mapX(pose.rightEarX);
    const ry = mapY(pose.rightEarY);

    drawFloppyEar(ctx, lx, ly, earSize, angle, mirrorX ? 'right' : 'left', wagRad);
    drawFloppyEar(ctx, rx, ry, earSize, angle, mirrorX ? 'left' : 'right', -wagRad);

    // 2. Viral Interactive Pink Tongue when mouth is open!
    if (pose.mouthOpenRatio > 0.095) {
      drawAnimatedPuppyTongue(
        ctx,
        mapX(pose.mouthX),
        mapY(pose.mouthY),
        faceW,
        angle,
        pose.mouthOpenRatio,
        timeMs
      );
    }

    // 3. Glossy Puppy Nose & Muzzle
    drawPuppyNoseAndMuzzle(ctx, mapX(pose.noseX), mapY(pose.noseY), faceW, angle);
  }
}
