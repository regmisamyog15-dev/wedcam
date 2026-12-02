import { describe, it, expect } from 'vitest';
import { computeAspectCrop } from '../../src/lib/cameraCapture';

describe('computeAspectCrop (WYSIWYG viewfinder aspect ratio)', () => {
  it('center-crops a 16:9 landscape video to match a portrait 9:16 phone viewfinder', () => {
    const targetAspect = 374 / 620; // portrait phone viewfinder (~0.603)
    const crop = computeAspectCrop(1920, 1080, targetAspect, 1, 1600);

    expect(crop.outH).toBeGreaterThan(crop.outW);
    expect(crop.outW / crop.outH).toBeCloseTo(targetAspect, 2);
    expect(crop.sy).toBe(0);
    expect(crop.sx).toBeGreaterThan(0);
    expect(Math.max(crop.outW, crop.outH)).toBeLessThanOrEqual(1600);
  });

  it('center-crops a portrait video to match a 4:3 landscape viewfinder', () => {
    const targetAspect = 4 / 3;
    const crop = computeAspectCrop(1080, 1920, targetAspect, 1, 1600);

    expect(crop.outW).toBeGreaterThan(crop.outH);
    expect(crop.outW / crop.outH).toBeCloseTo(targetAspect, 2);
    expect(crop.sx).toBe(0);
    expect(crop.sy).toBeGreaterThan(0);
  });

  it('preserves exact 3:4 photo-booth aspect ratio with 2x digital zoom', () => {
    const targetAspect = 3 / 4;
    const crop = computeAspectCrop(1920, 1080, targetAspect, 2, 1600);

    expect(crop.outW / crop.outH).toBeCloseTo(targetAspect, 2);
    expect(crop.sh).toBeCloseTo(540, 1);
    expect(crop.sw).toBeCloseTo(405, 1);
  });
});
