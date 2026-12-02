// Camera Effects: 4 Curated Studio-Grade Wedding Filters
// (Instants Vintage + Live Quartz Time, Viral Snapchat Dog AR, Ektar Vivid, Ilford B&W)
// plus Normal, Polaroid Frame, Mechanical Shutter Click, and "I Spy" Scavenger Hunt Missions.
import { DogFacePose, drawSnapchatDogOverlay } from './dogFilterEngine';
import {
  applyVintagePixelGrade,
  applyFilmHalation,
  applyVividPixelGrade,
  applyBwPixelGrade,
  applyDogBeautyGrade,
  drawQuartzDateTimeStamp
} from './filmColorScience';

export type FilmFilterId = 'natural' | 'vintage' | 'dog' | 'vivid' | 'bw';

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
    // Live viewfinder base curve (paired with emerald shadow-lift & amber highlight rolloff blend overlays)
    cssFilter: 'contrast(0.95) brightness(1.04) saturate(0.88) sepia(0.16) hue-rotate(-5deg)',
    dateTimeStamp: true,
    lightLeak: true,
    vignette: true,
    matteWash: true,
    grain: true
  },
  {
    id: 'dog',
    labelEn: 'Dog',
    labelNe: 'कुकुर',
    badge: '🐶',
    cssFilter: 'brightness(1.06) contrast(0.97) saturate(1.06)',
    dateTimeStamp: false,
    lightLeak: false,
    isDogLens: true
  },
  {
    id: 'vivid',
    labelEn: 'Vivid',
    labelNe: 'रंगीन',
    cssFilter: 'contrast(1.1) saturate(1.32) brightness(1.03)',
    dateTimeStamp: false,
    lightLeak: false
  },
  {
    id: 'bw',
    labelEn: 'B&W',
    labelNe: 'ब्ल्याक & ह्वाइट',
    cssFilter: 'grayscale(1) contrast(1.22) brightness(1.03)',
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

export function applyCanvasEffects(
  sourceCanvas: HTMLCanvasElement,
  options: {
    filterId?: FilmFilterId;
    polaroidFrame?: boolean;
    dateTimeStamp?: boolean;
    captionText?: string;
    dogPoses?: DogFacePose[];
    mirrorX?: boolean;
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

  // Draw clean source frame first (pixel-accurate color science runs directly on clean pixels)
  ctx.save();
  if (options.mirrorX) {
    ctx.translate(pad + sw, pad);
    ctx.scale(-1, 1);
    ctx.drawImage(sourceCanvas, 0, 0, sw, sh);
  } else {
    ctx.drawImage(sourceCanvas, pad, pad, sw, sh);
  }
  ctx.restore();

  // 1. Studio-Grade Per-Filter Pixel Color Science
  if (preset.id === 'vintage') {
    // True 35mm RGB LUT + Optical Edge Chromatic Aberration + Luminance-Weighted 35mm Grain
    applyVintagePixelGrade(ctx, pad, pad, sw, sh);
    // Real Red-Orange Emulsion Highlight Halation Bloom
    applyFilmHalation(ctx, sourceCanvas, pad, pad, sw, sh, options.mirrorX);
  } else if (preset.id === 'vivid') {
    applyVividPixelGrade(ctx, pad, pad, sw, sh);
  } else if (preset.id === 'bw') {
    applyBwPixelGrade(ctx, pad, pad, sw, sh);
  } else if (preset.id === 'dog') {
    applyDogBeautyGrade(ctx, pad, pad, sw, sh);
  }

  // 2. Viral Snapchat-style Dog AR ears, nose & animated tongue baked onto detected face(s)
  if (preset.isDogLens && options.dogPoses && options.dogPoses.length > 0) {
    ctx.save();
    ctx.translate(pad, pad);
    drawSnapchatDogOverlay(ctx, sw, sh, options.dogPoses, {
      mirrorX: options.mirrorX,
      timeMs: performance.now(),
      objectCover: false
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
