// Camera Effects: 4 Curated Fast GPU Wedding Filters
// (Instants Vintage + Live Quartz Time, Viral Snapchat Dog AR, Vivid, B&W)
// plus Normal, Polaroid Frame, Mechanical Shutter Click, and "I Spy" Missions.
import { DogFacePose, drawSnapchatDogOverlay } from './dogFilterEngine';
import { drawQuartzDateTimeStamp } from './filmColorScience';

export type FilmFilterId = 'natural' | 'vintage' | 'flash_drag' | 'dog' | 'vivid' | 'bw';

export interface FilmFilterPreset {
  id: FilmFilterId;
  labelEn: string;
  labelNe: string;
  badge?: string;
  cssFilter: string;
  dateTimeStamp: boolean;
  lightLeak: boolean;
  vignette?: boolean;
  matteWash?: boolean;
  grain?: boolean;
  isDogLens?: boolean;
}

export const FILM_FILTERS: FilmFilterPreset[] = [
  {
    id: 'natural',
    labelEn: 'Normal',
    labelNe: 'सामान्य',
    cssFilter: 'none',
    dateTimeStamp: false,
    lightLeak: false
  },
  {
    id: 'vintage',
    labelEn: 'Vintage',
    labelNe: 'भिन्टेज',
    badge: '✦',
    cssFilter: 'contrast(0.94) brightness(1.05) saturate(0.86) sepia(0.2) hue-rotate(-6deg)',
    dateTimeStamp: true,
    lightLeak: true,
    vignette: true,
    matteWash: true,
    grain: true
  },
  {
    id: 'flash_drag',
    labelEn: 'Flash Drag',
    labelNe: 'फ्ल्यास ड्राग',
    badge: '⚡',
    cssFilter: 'contrast(1.22) saturate(1.18) brightness(1.06)',
    dateTimeStamp: false,
    lightLeak: true,
    vignette: true
  },
  {
    id: 'dog',
    labelEn: 'Dog',
    labelNe: 'डग',
    badge: '🐶',
    cssFilter: 'brightness(1.06) contrast(0.98) saturate(1.08)',
    dateTimeStamp: false,
    lightLeak: false,
    isDogLens: true
  },
  {
    id: 'vivid',
    labelEn: 'Vivid',
    labelNe: 'रंगीन',
    cssFilter: 'contrast(1.14) saturate(1.36) brightness(1.03)',
    dateTimeStamp: false,
    lightLeak: false
  },
  {
    id: 'bw',
    labelEn: 'B&W',
    labelNe: 'B&W',
    cssFilter: 'grayscale(1) contrast(1.24) brightness(1.04)',
    dateTimeStamp: false,
    lightLeak: false,
    vignette: true,
    grain: true
  }
];

const MONTHS_SHORT = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

// Formats authentic Instants / 90s quartz camera date + time stamp (e.g. "DEC 01 '26  10:18 PM")
export function formatVintageDateTimeStamp(date: Date = new Date()): string {
  const mon = MONTHS_SHORT[date.getMonth()];
  const dd = String(date.getDate()).padStart(2, '0');
  const yy = String(date.getFullYear()).slice(-2);
  let h = date.getHours();
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  const hh = String(h).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${mon} ${dd} '${yy}  ${hh}:${mm} ${ampm}`;
}

export const ISPY_MISSIONS: Array<{ en: string; ne: string }> = [
  {
    en: '🎯 I Spy: Three generations of family smiling together',
    ne: '🎯 फोटो मिसन: तीन पुस्ता (हजुरआमा, आमा र नातिनातिना) सँगै मुस्कुराएको'
  },
  {
    en: '🎯 I Spy: Family & friends lighting up the dance floor',
    ne: '🎯 फोटो मिसन: परिवार र साथीभाइ छमछमी नाच्दै गरेको पल'
  },
  {
    en: '🎯 I Spy: A candid laugh between the Bride & Groom',
    ne: '🎯 फोटो मिसन: बेहुला र बेहुली खुसीले हाँस्दै गरेको पल'
  },
  {
    en: '🎯 I Spy: Best traditional outfit or jewelry at your table',
    ne: '🎯 फोटो मिसन: तपाईंको टेबलमा सबैभन्दा राम्रो पहिरन वा गरगहना'
  },
  {
    en: '🎯 I Spy: Group selfie with everyone at your table!',
    ne: '🎯 फोटो मिसन: तपाईंको टेबलका सबै पाहुनाहरूसँग ग्रुप सेल्फी!'
  }
];

// Synthesizes a crisp mechanical leaf-shutter click using Web Audio API (zero external MP3 assets)
export function playMechanicalShutterSound(): void {
  if (typeof window === 'undefined') return;
  try {
    if (navigator.vibrate) {
      navigator.vibrate(14);
    }
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1100, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.035);

    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.045);
    setTimeout(() => ctx.close().catch(() => {}), 100);
  } catch {
    // Ignore audio context restrictions
  }
}

let cachedGrainTile: HTMLCanvasElement | null = null;
let cachedFilterSupport: boolean | null = null;

function getMicroGrainTile(): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (cachedGrainTile) return cachedGrainTile;
  const tile = document.createElement('canvas');
  tile.width = 96;
  tile.height = 96;
  const tCtx = tile.getContext('2d');
  if (!tCtx) return null;
  const img = tCtx.createImageData(96, 96);
  const px = img.data;
  let seed = 0x517cc1b7;
  for (let i = 0; i < px.length; i += 4) {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    const v = 96 + (seed & 0x3f);
    px[i] = v;
    px[i + 1] = v;
    px[i + 2] = v;
    px[i + 3] = 255;
  }
  tCtx.putImageData(img, 0, 0);
  cachedGrainTile = tile;
  return tile;
}

function supportsCanvasCssFilter(): boolean {
  if (cachedFilterSupport !== null) return cachedFilterSupport;
  try {
    const c = document.createElement('canvas');
    c.width = 2;
    c.height = 2;
    const g = c.getContext('2d');
    if (!g || !('filter' in g)) {
      cachedFilterSupport = false;
      return false;
    }
    g.filter = 'grayscale(1)';
    cachedFilterSupport = g.filter === 'grayscale(1)';
    return cachedFilterSupport;
  } catch {
    cachedFilterSupport = false;
    return false;
  }
}

export function applyCanvasEffects(
  sourceCanvas: HTMLCanvasElement,
  options: {
    filterId?: FilmFilterId;
    polaroidFrame?: boolean;
    dateTimeStamp?: boolean;
    captionText?: string;
    dogPoses?: DogFacePose[];
    mirrorX?: boolean;
    videoWidth?: number;
    videoHeight?: number;
    objectCover?: boolean;
    capturedAt?: Date;
  }
): HTMLCanvasElement {
  const preset = FILM_FILTERS.find((f) => f.id === options.filterId) || FILM_FILTERS[0];
  const sw = sourceCanvas.width;
  const sh = sourceCanvas.height;

  const pad = options.polaroidFrame ? Math.round(Math.min(sw, sh) * 0.06) : 0;
  const bottomPad = options.polaroidFrame ? Math.round(Math.min(sw, sh) * 0.18) : 0;

  const out = document.createElement('canvas');
  out.width = sw + pad * 2;
  out.height = sh + pad + bottomPad;
  const ctx = out.getContext('2d')!;

  if (options.polaroidFrame) {
    ctx.fillStyle = '#FAF8F5';
    ctx.fillRect(0, 0, out.width, out.height);
  }

  const hasCssFilter = supportsCanvasCssFilter();

  // 1. GPU-accelerated base draw with native CSS filter curve (<5ms)
  ctx.save();
  if (hasCssFilter && preset.cssFilter !== 'none') {
    ctx.filter = preset.cssFilter;
  }
  if (options.mirrorX) {
    ctx.translate(pad + sw, pad);
    ctx.scale(-1, 1);
    ctx.drawImage(sourceCanvas, 0, 0, sw, sh);
  } else {
    ctx.drawImage(sourceCanvas, pad, pad, sw, sh);
  }
  ctx.restore();

  // 2. Fast GPU Composite Color Grade (also ensures crisp look on Safari versions without ctx.filter)
  if (preset.id === 'vintage') {
    ctx.save();
    // Lifted emerald-olive shadow toe
    ctx.globalCompositeOperation = 'lighten';
    ctx.fillStyle = 'rgba(16, 41, 31, 0.28)';
    ctx.fillRect(pad, pad, sw, sh);
    // Warm creamy amber highlight rolloff
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = hasCssFilter ? 'rgba(255, 240, 212, 0.24)' : 'rgba(246, 224, 188, 0.34)';
    ctx.fillRect(pad, pad, sw, sh);
    ctx.restore();
  } else if (preset.id === 'flash_drag') {
    // Slow-shutter party flash: crisp center flash + warm amber/crimson light-drag trails on edges
    ctx.save();
    ctx.beginPath();
    ctx.rect(pad, pad, sw, sh);
    ctx.clip();

    // 2a. Ghostly directional/zoom light trails using screen blend
    ctx.globalCompositeOperation = 'screen';
    const trails: Array<{ dx: number; dy: number; scale: number; alpha: number }> = [
      { dx: -sw * 0.022, dy: -sh * 0.012, scale: 1.03, alpha: 0.24 },
      { dx: sw * 0.026, dy: sh * 0.014, scale: 1.055, alpha: 0.18 },
      { dx: -sw * 0.012, dy: sh * 0.02, scale: 1.08, alpha: 0.12 }
    ];
    for (const t of trails) {
      ctx.save();
      ctx.globalAlpha = t.alpha;
      const cx = pad + sw / 2 + t.dx;
      const cy = pad + sh / 2 + t.dy;
      ctx.translate(cx, cy);
      ctx.scale(t.scale, t.scale);
      if (options.mirrorX) ctx.scale(-1, 1);
      ctx.drawImage(sourceCanvas, -sw / 2, -sh / 2, sw, sh);
      ctx.restore();
    }

    // 2b. Subtle warm amber/red party-light wash on the outer dance-floor edges
    ctx.globalCompositeOperation = 'screen';
    const edgeGlow = ctx.createRadialGradient(
      pad + sw * 0.5,
      pad + sh * 0.45,
      sw * 0.18,
      pad + sw * 0.5,
      pad + sh * 0.5,
      Math.max(sw, sh) * 0.72
    );
    edgeGlow.addColorStop(0, 'rgba(255, 255, 255, 0)');
    edgeGlow.addColorStop(0.65, 'rgba(255, 110, 40, 0.14)');
    edgeGlow.addColorStop(1, 'rgba(220, 38, 38, 0.24)');
    ctx.fillStyle = edgeGlow;
    ctx.fillRect(pad, pad, sw, sh);
    ctx.restore();
  } else if (preset.id === 'vivid') {
    ctx.save();
    ctx.globalCompositeOperation = 'soft-light';
    const grad = ctx.createLinearGradient(pad, pad, pad + sw, pad + sh);
    grad.addColorStop(0, 'rgba(255, 244, 225, 0.22)');
    grad.addColorStop(1, 'rgba(18, 28, 56, 0.22)');
    ctx.fillStyle = grad;
    ctx.fillRect(pad, pad, sw, sh);
    ctx.restore();
  } else if (preset.id === 'bw') {
    ctx.save();
    if (!hasCssFilter) {
      // 100% GPU grayscale fallback on any Safari version lacking ctx.filter
      ctx.globalCompositeOperation = 'saturation';
      ctx.fillStyle = '#000000';
      ctx.fillRect(pad, pad, sw, sh);
      ctx.globalCompositeOperation = 'soft-light';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.fillRect(pad, pad, sw, sh);
    }
    // Matte silver-gelatin toe
    ctx.globalCompositeOperation = 'lighten';
    ctx.fillStyle = 'rgba(20, 20, 19, 0.2)';
    ctx.fillRect(pad, pad, sw, sh);
    ctx.restore();
  } else if (preset.id === 'dog') {
    ctx.save();
    ctx.globalCompositeOperation = 'soft-light';
    const glow = ctx.createRadialGradient(
      pad + sw * 0.5,
      pad + sh * 0.42,
      8,
      pad + sw * 0.5,
      pad + sh * 0.42,
      Math.max(sw, sh) * 0.55
    );
    glow.addColorStop(0, 'rgba(255, 234, 204, 0.28)');
    glow.addColorStop(1, 'rgba(255, 210, 170, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(pad, pad, sw, sh);
    ctx.restore();
  }

  // 2b. Cached GPU Micro-Grain Tile (takes <1ms instead of 400ms JS pixel loop)
  if (preset.grain) {
    const grainTile = getMicroGrainTile();
    if (grainTile) {
      const pattern = ctx.createPattern(grainTile, 'repeat');
      if (pattern) {
        ctx.save();
        ctx.globalCompositeOperation = 'overlay';
        ctx.globalAlpha = preset.id === 'vintage' ? 0.12 : 0.1;
        ctx.fillStyle = pattern;
        ctx.fillRect(pad, pad, sw, sh);
        ctx.restore();
      }
    }
  }

  // 2. Viral Snapchat-style Dog AR ears, nose & animated tongue baked onto detected face(s)
  if (preset.isDogLens && options.dogPoses && options.dogPoses.length > 0) {
    ctx.save();
    ctx.translate(pad, pad);
    drawSnapchatDogOverlay(ctx, sw, sh, options.dogPoses, {
      mirrorX: options.mirrorX,
      timeMs: performance.now(),
      videoWidth: options.videoWidth,
      videoHeight: options.videoHeight,
      objectCover: Boolean(options.objectCover && options.videoWidth && options.videoHeight)
    });
    ctx.restore();
  }

  // 3. Soft Analog Warm Light-Leak Edge Glow (Vintage only — tasteful, authentic disposable cam)
  if (preset.lightLeak) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const leakLeft = ctx.createRadialGradient(
      pad + sw * 0.04,
      pad + sh * 0.16,
      8,
      pad + sw * 0.09,
      pad + sh * 0.22,
      Math.max(sw, sh) * 0.44
    );
    leakLeft.addColorStop(0, 'rgba(255, 108, 28, 0.24)');
    leakLeft.addColorStop(0.45, 'rgba(255, 160, 56, 0.09)');
    leakLeft.addColorStop(1, 'rgba(255, 115, 35, 0)');
    ctx.fillStyle = leakLeft;
    ctx.fillRect(pad, pad, sw, sh);

    // Subtle warm bottom-right emulsion edge kiss
    const leakEdge = ctx.createLinearGradient(pad + sw * 0.72, pad + sh, pad + sw, pad + sh * 0.55);
    leakEdge.addColorStop(0, 'rgba(255, 120, 40, 0)');
    leakEdge.addColorStop(1, 'rgba(255, 132, 48, 0.1)');
    ctx.fillStyle = leakEdge;
    ctx.fillRect(pad, pad, sw, sh);
    ctx.restore();
  }

  // 4. Optical Lens Vignette (authentic 32mm f/11 plastic lens falloff on Vintage, gentle on B&W)
  if (preset.vignette) {
    const cx = pad + sw / 2;
    const cy = pad + sh / 2;
    const vig = ctx.createRadialGradient(cx, cy, Math.min(sw, sh) * 0.26, cx, cy, Math.max(sw, sh) * 0.72);
    vig.addColorStop(0, 'rgba(10, 14, 11, 0)');
    vig.addColorStop(0.68, preset.id === 'vintage' ? 'rgba(10, 14, 11, 0.16)' : 'rgba(0, 0, 0, 0.12)');
    vig.addColorStop(1, preset.id === 'vintage' ? 'rgba(8, 12, 9, 0.54)' : 'rgba(0, 0, 0, 0.42)');
    ctx.fillStyle = vig;
    ctx.fillRect(pad, pad, sw, sh);
  }

  // 5. Authentic Triple-Layer Glowing Quartz LED Date + Time Stamp (Instants Vintage)
  if (options.dateTimeStamp || preset.dateTimeStamp) {
    const stamp = formatVintageDateTimeStamp(options.capturedAt || new Date());
    const baseSize = Math.max(15, Math.round(Math.min(sw, sh) * 0.031));
    drawQuartzDateTimeStamp(
      ctx,
      stamp,
      pad + sw - Math.round(baseSize * 0.9),
      pad + sh - Math.round(baseSize * 0.85),
      baseSize
    );
  }

  // 6. Polaroid bottom handwriting caption bar
  if (options.polaroidFrame && options.captionText) {
    const capSize = Math.max(16, Math.round(Math.min(sw, sh) * 0.04));
    ctx.fillStyle = '#1D1D1F';
    ctx.font = `600 ${capSize}px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(options.captionText, out.width / 2, sh + pad + Math.round(bottomPad * 0.58));
  }

  return out;
}
