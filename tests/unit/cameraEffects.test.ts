import { describe, it, expect } from 'vitest';
import { FILM_FILTERS, formatVintageDateTimeStamp } from '../../src/lib/cameraEffects';
import { VINTAGE_LUT, VIVID_LUT, DOG_BEAUTY_LUT } from '../../src/lib/filmColorScience';

describe('cameraEffects curated filters, true film LUTs, and vintage quartz timestamp', () => {
  it('exposes Normal plus exactly 4 curated filters: Vintage, Dog, Vivid, B&W', () => {
    expect(FILM_FILTERS.map((f) => f.id)).toEqual(['natural', 'vintage', 'flash_drag', 'dog', 'vivid', 'bw']);
    const vintage = FILM_FILTERS.find((f) => f.id === 'vintage')!;
    expect(vintage.dateTimeStamp).toBe(true);
    expect(vintage.grain).toBe(true);
    const dog = FILM_FILTERS.find((f) => f.id === 'dog')!;
    expect(dog.isDogLens).toBe(true);
  });

  it('produces authentic 35mm film color science LUT curves (lifted green shadows, warm amber highlights)', () => {
    // Deep shadow lift (non-zero black floor with subtle emerald-olive G > B > R tint)
    expect(VINTAGE_LUT.r[0]).toBeGreaterThan(10);
    expect(VINTAGE_LUT.g[0]).toBeGreaterThan(VINTAGE_LUT.r[0]);
    expect(VINTAGE_LUT.g[0]).toBeGreaterThan(VINTAGE_LUT.b[0]);

    // Warm golden-amber highlight rolloff (R > G > B at white point, no harsh sterile digital 255)
    expect(VINTAGE_LUT.r[255]).toBeGreaterThan(VINTAGE_LUT.g[255]);
    expect(VINTAGE_LUT.g[255]).toBeGreaterThan(VINTAGE_LUT.b[255]);
    expect(VINTAGE_LUT.b[255]).toBeLessThan(230);

    // Vivid LUT preserves full contrast anchor & clean white point
    expect(VIVID_LUT.r[0]).toBeLessThan(10);
    expect(VIVID_LUT.r[255]).toBe(255);

    // Dog beauty glow lifts midtones gently for flattering selfies
    expect(DOG_BEAUTY_LUT.r[128]).toBeGreaterThan(128);
  });

  it('formats retro vintage date + time stamp unambiguously with 12-hour time', () => {
    const sample = new Date(2026, 11, 1, 22, 18, 0); // Dec 01, 2026 10:18 PM
    expect(formatVintageDateTimeStamp(sample)).toBe("DEC 01 '26  10:18 PM");

    const morning = new Date(2026, 0, 9, 8, 5, 0); // Jan 09, 2026 08:05 AM
    expect(formatVintageDateTimeStamp(morning)).toBe("JAN 09 '26  08:05 AM");
  });
});
