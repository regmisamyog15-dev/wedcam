import { describe, it, expect } from 'vitest';
import { GUEST_DELETE_WINDOW_MS, isWithinGuestDeleteWindow } from '../../functions/api/events/[id]/photos';

describe('7-day guest upload deletion lock', () => {
  const now = Date.parse('2026-12-15T12:00:00.000Z');

  it('allows guests to delete their own uploads within 7 days', () => {
    const justUploaded = new Date(now - 5 * 60 * 1000).toISOString();
    const sixDaysAgo = new Date(now - 6 * 24 * 60 * 60 * 1000).toISOString();
    const exactlySevenDaysAgo = new Date(now - GUEST_DELETE_WINDOW_MS).toISOString();

    expect(isWithinGuestDeleteWindow({ created_at: justUploaded, captured_at: justUploaded }, now)).toBe(true);
    expect(isWithinGuestDeleteWindow({ created_at: sixDaysAgo, captured_at: sixDaysAgo }, now)).toBe(true);
    expect(
      isWithinGuestDeleteWindow({ created_at: exactlySevenDaysAgo, captured_at: exactlySevenDaysAgo }, now)
    ).toBe(true);
  });

  it('blocks guest deletion after 7 days so photos stay permanently preserved', () => {
    const sevenDaysPlusOneMin = new Date(now - GUEST_DELETE_WINDOW_MS - 60 * 1000).toISOString();
    const thirtyDaysAgo = new Date(now - 30 * 24 * 60 * 60 * 1000).toISOString();

    expect(
      isWithinGuestDeleteWindow({ created_at: sevenDaysPlusOneMin, captured_at: sevenDaysPlusOneMin }, now)
    ).toBe(false);
    expect(isWithinGuestDeleteWindow({ created_at: thirtyDaysAgo, captured_at: thirtyDaysAgo }, now)).toBe(false);
  });
});
