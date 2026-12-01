// Camera Effects: 4 Curated Wedding Filters (Vintage + Time, Viral Snapchat Dog, Vivid, B&W)
// plus Normal, Polaroid Frame, Mechanical Shutter Click, and "I Spy" Scavenger Hunt Missions.
import { DogFacePose, drawSnapchatDogOverlay } from './dogFilterEngine';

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
    cssFilter: 'contrast(0.92) brightness(1.06) saturate(0.86) sepia(0.28) hue-rotate(-6deg)',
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
    cssFilter: 'brightness(1.05) contrast(0.98) saturate(1.07)',
    dateTimeStamp: false,
    lightLeak: false,
    isDogLens: true
  },
  {
    id: 'vivid',
    labelEn: 'Vivid',
    labelNe: 'रंगीन',
    cssFilter: 'contrast(1.12) saturate(1.38) brightness(1.03)',
    dateTimeStamp: false,
    lightLeak: false
  },
  {
    id: 'bw',
    labelEn: 'B&W',
    labelNe: 'ब्ल्याक & ह्वाइट',
    cssFilter: 'grayscale(1) contrast(1.24) brightness(1.02)',
    dateTimeStamp: false,
    lightLeak: false
  }
];

const MONTHS_SHORT = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

// Formats Instagram Instants / 90s quartz camera date + time stamp (e.g. "DEC 01 '26  10:18 PM")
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
    en: '🎯 I Spy: Aunties & Uncles ruling the dance floor',
    ne: '🎯 फोटो मिसन: आन्टी र अंकलहरू छमछमी नाच्दै गर्नुभएको'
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

  ctx.save();
  if (preset.cssFilter !== 'none' && 'filter' in ctx) {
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

  // Viral Snapchat-style Dog AR ears, nose & animated tongue baked onto detected face(s)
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

  // Faded matte dusty-rose film wash (Instagram Instants / 1977 lifted blacks)
  if (preset.matteWash) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = 'rgba(243, 184, 152, 0.14)';
    ctx.fillRect(pad, pad, sw, sh);
    ctx.restore();
  }

  // Warm analog corner light-leak glow
  if (preset.lightLeak) {
    const grad = ctx.createRadialGradient(
      pad + sw * 0.08,
      pad + sh * 0.15,
      10,
      pad + sw * 0.12,
      pad + sh * 0.2,
      Math.max(sw, sh) * 0.45
    );
    grad.addColorStop(0, 'rgba(255, 115, 35, 0.24)');
    grad.addColorStop(0.5, 'rgba(255, 165, 50, 0.08)');
    grad.addColorStop(1, 'rgba(255, 115, 35, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(pad, pad, sw, sh);
  }

  // Soft vintage instant lens vignette
  if (preset.vignette) {
    const cx = pad + sw / 2;
    const cy = pad + sh / 2;
    const vig = ctx.createRadialGradient(cx, cy, Math.min(sw, sh) * 0.28, cx, cy, Math.max(sw, sh) * 0.72);
    vig.addColorStop(0, 'rgba(18, 12, 8, 0)');
    vig.addColorStop(0.7, 'rgba(18, 12, 8, 0.14)');
    vig.addColorStop(1, 'rgba(18, 12, 8, 0.46)');
    ctx.fillStyle = vig;
    ctx.fillRect(pad, pad, sw, sh);
  }

  // Subtle tiled 35mm analog film grain (<5ms fast tile pattern)
  if (preset.grain) {
    const gSize = 96;
    const gCanvas = document.createElement('canvas');
    gCanvas.width = gSize;
    gCanvas.height = gSize;
    const gCtx = gCanvas.getContext('2d');
    if (gCtx) {
      const imgData = gCtx.createImageData(gSize, gSize);
      const d = imgData.data;
      for (let i = 0; i < d.length; i += 4) {
        const v = (Math.random() * 255) | 0;
        d[i] = v;
        d[i + 1] = v;
        d[i + 2] = v;
        d[i + 3] = 18;
      }
      gCtx.putImageData(imgData, 0, 0);
      const pattern = ctx.createPattern(gCanvas, 'repeat');
      if (pattern) {
        ctx.save();
        ctx.globalCompositeOperation = 'overlay';
        ctx.fillStyle = pattern;
        ctx.fillRect(pad, pad, sw, sh);
        ctx.restore();
      }
    }
  }

  // Retro glowing amber LED Date + Time stamp in bottom-right of image (Instagram Instants Vintage)
  if (options.dateTimeStamp || preset.dateTimeStamp) {
    const stamp = formatVintageDateTimeStamp(options.capturedAt || new Date());
    const fontSize = Math.max(14, Math.round(Math.min(sw, sh) * 0.032));
    ctx.save();
    ctx.font = `700 ${fontSize}px "Courier New", ui-monospace, monospace`;
    ctx.textAlign = 'right';
    ctx.shadowColor = 'rgba(255, 92, 0, 0.92)';
    ctx.shadowBlur = Math.max(5, Math.round(fontSize * 0.35));
    ctx.fillStyle = '#FF942E';
    ctx.fillText(stamp, pad + sw - Math.round(fontSize * 0.85), pad + sh - Math.round(fontSize * 0.8));
    ctx.restore();
  }

  // Polaroid bottom handwriting caption bar
  if (options.polaroidFrame && options.captionText) {
    const capSize = Math.max(16, Math.round(Math.min(sw, sh) * 0.04));
    ctx.fillStyle = '#1D1D1F';
    ctx.font = `600 ${capSize}px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(options.captionText, out.width / 2, sh + pad + Math.round(bottomPad * 0.58));
  }

  return out;
}
