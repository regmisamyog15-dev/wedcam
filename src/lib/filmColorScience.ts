// Studio-Grade Analog Film Color Science Engine
// True per-channel 256-entry RGB Tone Curve LUTs, Real Highlight Halation,
// Subtle Optical Chromatic Aberration, Luminance-Weighted 35mm Grain,
// and Authentic Triple-Layer Glowing Quartz LED Date + Time Stamp.

export interface RgbCurvePoints {
  r: Array<[number, number]>; // [input 0..255, output 0..255]
  g: Array<[number, number]>;
  b: Array<[number, number]>;
}

// Piecewise linear interpolation to build a fast 256-entry LUT per channel
function buildChannelLut(points: Array<[number, number]>): Uint8Array {
  const lut = new Uint8Array(256);
  const sorted = [...points].sort((a, b) => a[0] - b[0]);
  let seg = 0;
  for (let x = 0; x < 256; x++) {
    while (seg < sorted.length - 2 && x > sorted[seg + 1][0]) {
      seg++;
    }
    const [x0, y0] = sorted[seg];
    const [x1, y1] = sorted[Math.min(seg + 1, sorted.length - 1)];
    const t = x1 === x0 ? 0 : Math.max(0, Math.min(1, (x - x0) / (x1 - x0)));
    lut[x] = Math.max(0, Math.min(255, Math.round(y0 + (y1 - y0) * t)));
  }
  return lut;
}

export interface CompiledRgbLut {
  r: Uint8Array;
  g: Uint8Array;
  b: Uint8Array;
}

function compileLut(curves: RgbCurvePoints): CompiledRgbLut {
  return {
    r: buildChannelLut(curves.r),
    g: buildChannelLut(curves.g),
    b: buildChannelLut(curves.b)
  };
}

// 1. INSTANTS VINTAGE (35mm Consumer Disposable / Fujifilm Superia 400 x Kodak Gold 200 Hybrid)
//    - Lifted matte blacks with subtle cool emerald-olive film shadow tint (G > B > R in deep toe)
//    - Creamy warm peach-gold skin midtones (never flat brown sepia!)
//    - Soft filmic golden-amber highlight rolloff (B compressed at top, R/G glowing warm)
export const VINTAGE_LUT = compileLut({
  r: [
    [0, 15],
    [32, 38],
    [72, 74],
    [128, 138],
    [192, 206],
    [232, 238],
    [255, 250]
  ],
  g: [
    [0, 22],
    [32, 46],
    [72, 81],
    [128, 134],
    [192, 198],
    [232, 231],
    [255, 241]
  ],
  b: [
    [0, 19],
    [32, 40],
    [72, 69],
    [128, 114],
    [192, 170],
    [232, 205],
    [255, 219]
  ]
});

// 2. VIVID (Kodak Ektar 100 / Wedding Editorial Jewel-Tone)
//    - Deep crisp blacks, clean S-curve punch, luminous warm wedding reds & golds without skin clipping
export const VIVID_LUT = compileLut({
  r: [
    [0, 3],
    [36, 30],
    [96, 98],
    [160, 174],
    [220, 234],
    [255, 255]
  ],
  g: [
    [0, 3],
    [36, 29],
    [96, 95],
    [160, 169],
    [220, 231],
    [255, 253]
  ],
  b: [
    [0, 5],
    [36, 31],
    [96, 94],
    [160, 167],
    [220, 229],
    [255, 252]
  ]
});

// 3. B&W (Ilford HP5 Plus 400 Silver-Gelatin Monochrom)
//    - Rich lifted matte silver toe (12), dramatic midtone S-curve, creamy rolled highlights (248)
const BW_TONE_LUT = buildChannelLut([
  [0, 12],
  [36, 28],
  [84, 72],
  [128, 132],
  [184, 198],
  [230, 236],
  [255, 248]
]);

// 4. DOG BEAUTY GLOW (Classic Snapchat Golden Skin-Brightening Curve)
export const DOG_BEAUTY_LUT = compileLut({
  r: [
    [0, 8],
    [48, 56],
    [128, 140],
    [200, 212],
    [255, 255]
  ],
  g: [
    [0, 7],
    [48, 54],
    [128, 136],
    [200, 208],
    [255, 254]
  ],
  b: [
    [0, 6],
    [48, 50],
    [128, 131],
    [200, 203],
    [255, 250]
  ]
});

// Applies authentic 35mm Vintage pixel-accurate color grade:
// - Subtle optical edge chromatic aberration (R +offset, B -offset)
// - Per-channel 256-entry Film LUT (green-olive shadows + creamy skin + warm amber highlights)
// - Selective warm-red/gold saturation polish
// - Luminance-weighted organic 35mm film grain (strongest in midtones, gentle in highlights)
export function applyVintagePixelGrade(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  const imgData = ctx.getImageData(x, y, w, h);
  const src = new Uint8ClampedArray(imgData.data);
  const dst = imgData.data;

  // Optical chromatic aberration shift (~0.14% of width, 1..2px on typical photo)
  const caShift = Math.max(1, Math.min(3, Math.round(w * 0.0014)));
  const rLut = VINTAGE_LUT.r;
  const gLut = VINTAGE_LUT.g;
  const bLut = VINTAGE_LUT.b;

  // Fast deterministic PRNG (xorshift32) for organic grain without Math.random overhead
  let seed = (w * 73856093) ^ (h * 19349663) ^ 0x9e3779b9;

  for (let row = 0; row < h; row++) {
    const rowOff = row * w;
    for (let col = 0; col < w; col++) {
      const idx = (rowOff + col) << 2;

      // Edge-weighted chromatic aberration: zero at center, subtle ±caShift toward edges
      const edgeNorm = Math.abs((col / w) * 2 - 1);
      const shift = edgeNorm > 0.35 ? caShift : 0;
      const rCol = col + shift < w ? col + shift : w - 1;
      const bCol = col - shift >= 0 ? col - shift : 0;

      const rawR = src[(rowOff + rCol) << 2];
      const rawG = src[idx + 1];
      const rawB = src[((rowOff + bCol) << 2) + 2];

      // Per-channel film tone curve LUT
      let r = rLut[rawR];
      let g = gLut[rawG];
      let b = bLut[rawB];

      // Subtle nostalgic film saturation modulation (gentle desat on greens/blues, warm skin & reds intact)
      const luma = 0.299 * r + 0.587 * g + 0.114 * b;
      const sat = r > b + 14 ? 0.96 : 0.86;
      r = luma + (r - luma) * sat;
      g = luma + (g - luma) * sat;
      b = luma + (b - luma) * sat;

      // Luminance-weighted organic 35mm film grain (peaks in midtones, softer in shadows & clipped highlights)
      seed ^= seed << 13;
      seed ^= seed >>> 17;
      seed ^= seed << 5;
      const n1 = ((seed & 0xff) / 255 - 0.5) * 2;
      const n2 = (((seed >>> 8) & 0xff) / 255 - 0.5) * 2;
      const lumaNorm = luma / 255;
      const grainWeight = Math.max(0.25, 1 - Math.abs(lumaNorm - 0.48) * 1.45);
      const grainAmp = 14.5 * grainWeight;
      const lumaGrain = n1 * grainAmp;
      const chromaGrain = n2 * (grainAmp * 0.24);

      dst[idx] = Math.max(0, Math.min(255, r + lumaGrain + chromaGrain));
      dst[idx + 1] = Math.max(0, Math.min(255, g + lumaGrain));
      dst[idx + 2] = Math.max(0, Math.min(255, b + lumaGrain - chromaGrain * 0.8));
    }
  }

  ctx.putImageData(imgData, x, y);
}

// Real 35mm Highlight Halation: isolates bright highlights (>200 luma), blurs at low-res,
// tints authentic vermilion-orange emulsion glow (#FF3C00), and screens back over the frame!
export function applyFilmHalation(
  ctx: CanvasRenderingContext2D,
  sourceCanvas: HTMLCanvasElement,
  x: number,
  y: number,
  w: number,
  h: number,
  mirrorX?: boolean
): void {
  const hw = Math.max(64, Math.min(280, Math.round(w * 0.22)));
  const hh = Math.max(48, Math.round((hw / Math.max(1, w)) * h));

  const mask = document.createElement('canvas');
  mask.width = hw;
  mask.height = hh;
  const mCtx = mask.getContext('2d');
  if (!mCtx) return;

  mCtx.save();
  if (mirrorX) {
    mCtx.translate(hw, 0);
    mCtx.scale(-1, 1);
  }
  mCtx.drawImage(sourceCanvas, 0, 0, hw, hh);
  mCtx.restore();

  const data = mCtx.getImageData(0, 0, hw, hh);
  const px = data.data;
  for (let i = 0; i < px.length; i += 4) {
    const lum = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
    if (lum > 196) {
      const strength = Math.min(1, (lum - 196) / 59);
      px[i] = 255; // Deep red-orange anti-halation layer bleed
      px[i + 1] = Math.round(68 * strength);
      px[i + 2] = Math.round(14 * strength);
      px[i + 3] = Math.round(115 * strength * strength);
    } else {
      px[i + 3] = 0;
    }
  }
  mCtx.putImageData(data, 0, 0);

  // Soft optical emulsion bloom spread
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = 0.55;
  if ('filter' in ctx) {
    ctx.filter = `blur(${Math.max(4, Math.round(Math.min(w, h) * 0.012))}px)`;
  }
  ctx.drawImage(mask, x, y, w, h);
  ctx.restore();
}

// Applies Wedding-Editorial Vivid pixel grade (skin-safe selective vibrance + Ektar S-curve)
export function applyVividPixelGrade(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  const imgData = ctx.getImageData(x, y, w, h);
  const px = imgData.data;
  const rLut = VIVID_LUT.r;
  const gLut = VIVID_LUT.g;
  const bLut = VIVID_LUT.b;

  for (let i = 0; i < px.length; i += 4) {
    const r = rLut[px[i]];
    const g = gLut[px[i + 1]];
    const b = bLut[px[i + 2]];

    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const avg = (r + g + b) / 3;
    const currentSat = maxC > 0 ? (maxC - minC) / maxC : 0;

    // Vibrance: boosts muted tones up to +32%, protects already-saturated skin tones
    const isSkinLike = r > g && g > b && r - b > 20 && r - b < 95;
    const boost = 1 + (1 - currentSat) * (isSkinLike ? 0.16 : 0.34);

    px[i] = Math.max(0, Math.min(255, avg + (r - avg) * boost));
    px[i + 1] = Math.max(0, Math.min(255, avg + (g - avg) * boost));
    px[i + 2] = Math.max(0, Math.min(255, avg + (b - avg) * boost));
  }
  ctx.putImageData(imgData, x, y);
}

// Applies Ilford HP5 400 Silver-Gelatin Monochrom B&W pixel grade (red-weighted portrait luminance + fine grain)
export function applyBwPixelGrade(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  const imgData = ctx.getImageData(x, y, w, h);
  const px = imgData.data;
  let seed = (w * 2654435761) ^ (h * 2246822519);

  for (let i = 0; i < px.length; i += 4) {
    // Portrait red-filter luminance mix: flatters skin tones & deepens backgrounds
    const lum = Math.min(255, Math.round(0.38 * px[i] + 0.48 * px[i + 1] + 0.14 * px[i + 2]));
    const curved = BW_TONE_LUT[lum];

    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    const noise = ((seed & 0xff) / 255 - 0.5) * 14;
    const val = Math.max(0, Math.min(255, curved + noise));

    // Subtle warm selenium-silver paper undertone (+2 R, +1 G)
    px[i] = Math.min(255, val + 2);
    px[i + 1] = Math.min(255, val + 1);
    px[i + 2] = val;
  }
  ctx.putImageData(imgData, x, y);
}

// Applies subtle Snapchat-style golden beauty glow curve for the Dog lens
export function applyDogBeautyGrade(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  const imgData = ctx.getImageData(x, y, w, h);
  const px = imgData.data;
  const rLut = DOG_BEAUTY_LUT.r;
  const gLut = DOG_BEAUTY_LUT.g;
  const bLut = DOG_BEAUTY_LUT.b;

  for (let i = 0; i < px.length; i += 4) {
    px[i] = rLut[px[i]];
    px[i + 1] = gLut[px[i + 1]];
    px[i + 2] = bLut[px[i + 2]];
  }
  ctx.putImageData(imgData, x, y);
}

// Authentic 90s Quartz Data-Back 7-Segment LED Stamp Renderer (Zero external font dependencies!)
// Draws glowing triple-layer burnt-orange film emulsion numbers + crisp date/time!
const SEGMENTS: Record<string, string> = {
  '0': 'abcdef',
  '1': 'bc',
  '2': 'abged',
  '3': 'abgcd',
  '4': 'fgbc',
  '5': 'afgcd',
  '6': 'afgecd',
  '7': 'abc',
  '8': 'abcdefg',
  '9': 'abfgcd'
};

function drawSevenSegmentDigit(
  ctx: CanvasRenderingContext2D,
  ch: string,
  x: number,
  y: number,
  dw: number,
  dh: number,
  thickness: number
) {
  const segs = SEGMENTS[ch];
  if (!segs) return;
  const halfH = dh / 2;
  const pad = thickness * 0.55;

  const hBar = (bx: number, by: number, len: number) => {
    ctx.beginPath();
    ctx.moveTo(bx + pad, by);
    ctx.lineTo(bx + len - pad, by);
    ctx.stroke();
  };
  const vBar = (bx: number, by: number, len: number) => {
    ctx.beginPath();
    ctx.moveTo(bx, by + pad);
    ctx.lineTo(bx, by + len - pad);
    ctx.stroke();
  };

  if (segs.includes('a')) hBar(x, y, dw);
  if (segs.includes('g')) hBar(x, y + halfH, dw);
  if (segs.includes('d')) hBar(x, y + dh, dw);
  if (segs.includes('f')) vBar(x, y, halfH);
  if (segs.includes('b')) vBar(x + dw, y, halfH);
  if (segs.includes('e')) vBar(x, y + halfH, halfH);
  if (segs.includes('c')) vBar(x + dw, y + halfH, halfH);
}

export function drawQuartzDateTimeStamp(
  ctx: CanvasRenderingContext2D,
  stampText: string,
  rightX: number,
  bottomY: number,
  baseSize: number
): void {
  // Split into visual glyphs: 7-segment numerals + crisp quartz LED letters/punctuation
  const dh = baseSize;
  const dw = baseSize * 0.52;
  const gap = baseSize * 0.24;
  const thickness = Math.max(1.8, baseSize * 0.13);

  const measureGlyph = (ch: string): number => {
    if (ch === ' ') return dw * 0.62;
    if (ch === ':' || ch === "'" || ch === '.') return dw * 0.42;
    if (SEGMENTS[ch]) return dw + gap;
    return dw * 1.15;
  };

  let totalW = 0;
  for (const ch of stampText) totalW += measureGlyph(ch);

  const startX = rightX - totalW;
  const topY = bottomY - dh;

  const renderPass = (strokeColor: string, blur: number, lineScale: number, alpha: number) => {
    ctx.save();
    // Tiny -0.45deg mechanical data-back misalignment makes it feel 100% physically imprinted on film!
    ctx.translate(rightX, bottomY);
    ctx.rotate(-0.0075);
    ctx.translate(-rightX, -bottomY);

    ctx.globalAlpha = alpha;
    ctx.strokeStyle = strokeColor;
    ctx.fillStyle = strokeColor;
    ctx.lineWidth = thickness * lineScale;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowColor = strokeColor;
    ctx.shadowBlur = blur;
    ctx.font = `700 ${Math.round(dh * 0.92)}px "Courier New", ui-monospace, monospace`;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';

    let cx = startX;
    for (const ch of stampText) {
      if (SEGMENTS[ch]) {
        drawSevenSegmentDigit(ctx, ch, cx, topY, dw, dh, thickness);
      } else if (ch === ':') {
        const r = Math.max(1.2, thickness * 0.58 * lineScale);
        ctx.beginPath();
        ctx.arc(cx + dw * 0.18, topY + dh * 0.3, r, 0, Math.PI * 2);
        ctx.arc(cx + dw * 0.18, topY + dh * 0.72, r, 0, Math.PI * 2);
        ctx.fill();
      } else if (ch === "'") {
        ctx.beginPath();
        ctx.moveTo(cx + dw * 0.2, topY + dh * 0.04);
        ctx.lineTo(cx + dw * 0.12, topY + dh * 0.28);
        ctx.stroke();
      } else if (ch === '.') {
        const r = Math.max(1.2, thickness * 0.58 * lineScale);
        ctx.beginPath();
        ctx.arc(cx + dw * 0.16, topY + dh * 0.94, r, 0, Math.PI * 2);
        ctx.fill();
      } else if (ch !== ' ') {
        ctx.fillText(ch, cx, topY + dh * 0.04);
      }
      cx += measureGlyph(ch);
    }
    ctx.restore();
  };

  // Triple-layer physical film emulsion burn:
  // 1. Deep vermilion-red outer emulsion bleed
  renderPass('#FF2E00', Math.max(8, baseSize * 0.55), 1.55, 0.58);
  // 2. Classic glowing burnt-orange quartz body
  renderPass('#FF7A1A', Math.max(4, baseSize * 0.24), 1.05, 0.95);
  // 3. Hot incandescent amber-gold inner filament core
  renderPass('#FFD479', 1, 0.45, 0.85);
}
