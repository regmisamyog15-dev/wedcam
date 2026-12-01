// Camera Effects, Analog Film LUTs, Polaroid Frame, Retro '98 Date Stamp,
// Web Audio Mechanical Shutter Click, and "I Spy" Wedding Scavenger Hunt Missions.

export type FilmFilterId = 'natural' | 'vintage' | 'kodak98' | 'fuji' | 'bw';

export interface FilmFilterPreset {
  id: FilmFilterId;
  labelEn: string;
  labelNe: string;
  cssFilter: string;
  dateStamp: boolean;
  lightLeak: boolean;
  vignette?: boolean;
  matteWash?: boolean;
  grain?: boolean;
}

export const FILM_FILTERS: FilmFilterPreset[] = [
  {
    id: 'natural',
    labelEn: 'Natural',
    labelNe: 'सामान्य',
    cssFilter: 'none',
    dateStamp: false,
    lightLeak: false
  },
  {
    id: 'vintage',
    labelEn: 'Insta Vintage',
    labelNe: 'भिन्टेज',
    cssFilter: 'contrast(0.92) brightness(1.06) saturate(0.86) sepia(0.28) hue-rotate(-6deg)',
    dateStamp: false,
    lightLeak: true,
    vignette: true,
    matteWash: true,
    grain: true
  },
  {
    id: 'kodak98',
    labelEn: 'Kodak ’98',
    labelNe: 'कोडक ९८',
    cssFilter: 'contrast(1.08) saturate(1.22) sepia(0.18) brightness(1.03)',
    dateStamp: true,
    lightLeak: true
  },
  {
    id: 'fuji',
    labelEn: 'Fuji Vivid',
    labelNe: 'फुजी रंगीन',
    cssFilter: 'contrast(1.12) saturate(1.35) brightness(1.02)',
    dateStamp: false,
    lightLeak: false
  },
  {
    id: 'bw',
    labelEn: 'Editorial B&W',
    labelNe: 'ब्ल्याक & ह्वाइट',
    cssFilter: 'grayscale(1) contrast(1.22) brightness(1.02)',
    dateStamp: true,
    lightLeak: false
  }
];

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
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    // Short percussive click burst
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
    dateStamp?: boolean;
    captionText?: string;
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
  ctx.drawImage(sourceCanvas, pad, pad, sw, sh);
  ctx.restore();

  // Faded matte dusty-rose film wash (classic Instagram Instant / 1977 lifted blacks)
  if (preset.matteWash) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = 'rgba(243, 184, 152, 0.14)';
    ctx.fillRect(pad, pad, sw, sh);
    ctx.restore();
  }

  // Warm Huji/Kodak analog corner light-leak glow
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

  // Retro '98 glowing orange LCD date stamp in bottom-right of image
  if (options.dateStamp || preset.dateStamp) {
    const d = new Date();
    const yy = String(d.getFullYear()).slice(-2);
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const stamp = `'${yy} ${mm} ${dd}`;
    const fontSize = Math.max(14, Math.round(Math.min(sw, sh) * 0.036));
    ctx.save();
    ctx.font = `bold ${fontSize}px "Courier New", monospace`;
    ctx.textAlign = 'right';
    ctx.shadowColor = 'rgba(255, 95, 0, 0.85)';
    ctx.shadowBlur = 6;
    ctx.fillStyle = '#FF8A2B';
    ctx.fillText(stamp, pad + sw - Math.round(fontSize * 0.9), pad + sh - Math.round(fontSize * 0.85));
    ctx.restore();
  }

  // Polaroid bottom handwriting caption bar
  if (options.polaroidFrame && options.captionText) {
    const capSize = Math.max(16, Math.round(Math.min(sw, sh) * 0.04));
    ctx.fillStyle = '#1D1D1F';
    ctx.font = `600 ${capSize}px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(
      options.captionText,
      out.width / 2,
      sh + pad + Math.round(bottomPad * 0.58)
    );
  }

  return out;
}
