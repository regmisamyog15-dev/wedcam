import React from 'react';
import { FilmFilterId } from '../lib/cameraEffects';

// 7-Segment Quartz LED paths in a 10x18 viewBox per digit (matches filmColorScience.ts 1:1!)
const SEG_MAP: Record<string, string> = {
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

const SevenSegGlyph: React.FC<{ ch: string; x: number }> = ({ ch, x }) => {
  const segs = SEG_MAP[ch];
  if (!segs) return null;
  return (
    <g transform={`translate(${x}, 0)`}>
      {segs.includes('a') && <line x1="1.6" y1="1.2" x2="8.4" y2="1.2" />}
      {segs.includes('g') && <line x1="1.6" y1="9" x2="8.4" y2="9" />}
      {segs.includes('d') && <line x1="1.6" y1="16.8" x2="8.4" y2="16.8" />}
      {segs.includes('f') && <line x1="1" y1="2.2" x2="1" y2="8" />}
      {segs.includes('b') && <line x1="9" y1="2.2" x2="9" y2="8" />}
      {segs.includes('e') && <line x1="1" y1="10" x2="1" y2="15.8" />}
      {segs.includes('c') && <line x1="9" y1="10" x2="9" y2="15.8" />}
    </g>
  );
};

// Authentic 90s Quartz Data-Back Glowing LED Date + Time Stamp (Triple-Layer Film Emulsion Bleed)
export const QuartzLedStamp: React.FC<{ text: string; compact?: boolean }> = ({ text, compact = false }) => {
  const glyphs: Array<{ ch: string; x: number }> = [];
  let cursor = 0;
  for (const ch of text) {
    glyphs.push({ ch, x: cursor });
    if (ch === ' ') cursor += 6.5;
    else if (ch === ':' || ch === "'" || ch === '.') cursor += 5;
    else if (SEG_MAP[ch]) cursor += 13;
    else cursor += 11.5;
  }
  const viewW = Math.max(40, cursor + 4);
  const hPx = compact ? 13 : 19;

  const renderLayer = (color: string, strokeW: number, opacity: number, filterStyle?: string) => (
    <g
      stroke={color}
      fill={color}
      strokeWidth={strokeW}
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity={opacity}
      style={filterStyle ? { filter: filterStyle } : undefined}
    >
      {glyphs.map((g, i) => {
        if (SEG_MAP[g.ch]) return <SevenSegGlyph key={i} ch={g.ch} x={g.x} />;
        if (g.ch === ':') {
          return (
            <g key={i}>
              <circle cx={g.x + 2.2} cy="6" r="1.15" stroke="none" />
              <circle cx={g.x + 2.2} cy="12.4" r="1.15" stroke="none" />
            </g>
          );
        }
        if (g.ch === "'") {
          return <line key={i} x1={g.x + 2.5} y1="1.2" x2={g.x + 1.5} y2="5.4" />;
        }
        if (g.ch === '.') {
          return <circle key={i} cx={g.x + 2} cy="16.5" r="1.1" stroke="none" />;
        }
        if (g.ch !== ' ') {
          return (
            <text
              key={i}
              x={g.x}
              y="16"
              stroke="none"
              fontFamily='"Courier New", ui-monospace, monospace'
              fontWeight="700"
              fontSize="16"
            >
              {g.ch}
            </text>
          );
        }
        return null;
      })}
    </g>
  );

  return (
    <div
      className="pointer-events-none select-none inline-flex items-center"
      style={{ transform: 'rotate(-0.45deg)' }}
      aria-label={text}
    >
      <span className="sr-only">{text}</span>
      <svg
        height={hPx}
        viewBox={`-3 -3 ${viewW + 6} 24`}
        className="overflow-visible block"
        aria-hidden="true"
      >
        {renderLayer('#FF2E00', 3.1, 0.62, 'drop-shadow(0 0 6px rgba(255,46,0,0.95))')}
        {renderLayer('#FF7A1A', 1.9, 0.96, 'drop-shadow(0 0 2px rgba(255,115,20,0.9))')}
        {renderLayer('#FFD984', 0.85, 0.88)}
      </svg>
    </div>
  );
};

// Live 60FPS GPU Viewfinder Film Overlays matching filmColorScience.ts 1:1 on iOS Safari, Android & Desktop
export const CameraFilterOverlays: React.FC<{
  filterId: FilmFilterId;
  liveVintageStamp: string;
}> = ({ filterId, liveVintageStamp }) => {
  if (filterId === 'natural') return null;

  return (
    <>
      {filterId === 'vintage' && (
        <>
          {/* 1. Lifted emerald-olive shadow toe (Fuji Superia / 90s disposable film) */}
          <div className="pointer-events-none absolute inset-0 bg-[#10291F]/35 mix-blend-lighten" />

          {/* 2. Creamy golden-amber highlight rolloff */}
          <div className="pointer-events-none absolute inset-0 bg-[#FFF0D4]/28 mix-blend-multiply" />

          {/* 3. Subtle warm analog corner light leak + bottom-right emulsion edge kiss */}
          <div
            className="pointer-events-none absolute inset-0 mix-blend-screen"
            style={{
              background:
                'radial-gradient(circle at 6% 18%, rgba(255,108,28,0.28) 0%, rgba(255,160,56,0.09) 34%, transparent 62%), linear-gradient(320deg, rgba(255,130,45,0.12) 0%, transparent 32%)'
            }}
          />

          {/* 4. Authentic 32mm f/11 plastic lens optical vignette */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle, rgba(10,14,11,0) 44%, rgba(10,14,11,0.18) 74%, rgba(8,12,9,0.56) 100%)'
            }}
          />

          {/* 5. Live subtle animated 35mm organic film grain */}
          <div className="pointer-events-none absolute inset-0 film-grain-overlay opacity-[0.16] mix-blend-overlay" />

          {/* 6. Authentic Glowing Triple-Layer Quartz LED Date + Time Stamp */}
          <div className="pointer-events-none absolute bottom-24 right-4 z-20" data-testid="retro-date-stamp">
            <QuartzLedStamp text={liveVintageStamp} />
          </div>
        </>
      )}

      {filterId === 'dog' && (
        /* Classic Snapchat subtle golden center beauty-glow */
        <div
          className="pointer-events-none absolute inset-0 mix-blend-soft-light"
          style={{
            background:
              'radial-gradient(circle at 50% 42%, rgba(255,232,200,0.28) 0%, rgba(255,205,160,0.08) 55%, transparent 85%)'
          }}
        />
      )}

      {filterId === 'vivid' && (
        /* Subtle Ektar editorial polish */
        <div
          className="pointer-events-none absolute inset-0 mix-blend-soft-light opacity-35"
          style={{
            background: 'linear-gradient(160deg, rgba(255,244,225,0.18) 0%, rgba(255,180,140,0.06) 55%, rgba(15,24,48,0.22) 100%)'
          }}
        />
      )}

      {filterId === 'bw' && (
        <>
          {/* Ilford HP5 400 matte silver-gelatin toe + rangefinder vignette + fine halide grain */}
          <div className="pointer-events-none absolute inset-0 bg-[#141413]/28 mix-blend-lighten" />
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle, rgba(0,0,0,0) 48%, rgba(0,0,0,0.14) 76%, rgba(0,0,0,0.44) 100%)'
            }}
          />
          <div className="pointer-events-none absolute inset-0 film-grain-overlay opacity-[0.14] mix-blend-overlay" />
        </>
      )}
    </>
  );
};
