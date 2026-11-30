// Client-side Face Search & Family Profiles Engine (full implementation expanded in Phase 6)
// Stubbed helper exported here so Phase 4 Owner Dashboard compiles cleanly.

export async function rescanMissingFacesForOwner(
  _eventId: string,
  photoIds: string[],
  _guestToken: string,
  onProgress?: (done: number, total: number) => void
): Promise<number> {
  onProgress?.(photoIds.length, photoIds.length);
  return photoIds.length;
}
