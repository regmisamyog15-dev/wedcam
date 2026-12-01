import { describe, it, expect } from 'vitest';
import { FILM_FILTERS, formatVintageDateTimeStamp } from '../../src/lib/cameraEffects';

describe('cameraEffects curated filters and vintage timestamp', () => {
  it('exposes Normal plus exactly 4 curated filters: Vintage, Dog, Vivid, B&W', () => {
    expect(FILM_FILTERS.map((f) => f.id)).toEqual(['natural', 'vintage', 'dog', 'vivid', 'bw']);
    const vintage = FILM_FILTERS.find((f) => f.id === 'vintage')!;
    expect(vintage.dateTimeStamp).toBe(true);
    expect(vintage.grain).toBe(true);
    const dog = FILM_FILTERS.find((f) => f.id === 'dog')!;
    expect(dog.isDogLens).toBe(true);
  });

  it('formats retro vintage date + time stamp unambiguously with 12-hour time', () => {
    const sample = new Date(2026, 11, 1, 22, 18, 0); // Dec 01, 2026 10:18 PM
    expect(formatVintageDateTimeStamp(sample)).toBe("DEC 01 '26  10:18 PM");

    const morning = new Date(2026, 0, 9, 8, 5, 0); // Jan 09, 2026 08:05 AM
    expect(formatVintageDateTimeStamp(morning)).toBe("JAN 09 '26  08:05 AM");
  });
});
