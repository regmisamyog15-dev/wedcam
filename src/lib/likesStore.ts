const PHOTO_LIKES_PREFIX = 'wc_liked_photos_';
const NOTE_LIKES_PREFIX = 'wc_liked_notes_';

function readIdSet(key: string): Set<string> {
  if (typeof window === 'undefined' || !window.localStorage) return new Set();
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((v): v is string => typeof v === 'string' && v.length > 0));
  } catch {
    return new Set();
  }
}

function writeIdSet(key: string, ids: Set<string>): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(Array.from(ids)));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function getLikedPhotoIds(eventId: string): Set<string> {
  if (!eventId) return new Set();
  return readIdSet(`${PHOTO_LIKES_PREFIX}${eventId}`);
}

export function isPhotoLiked(eventId: string, photoId: string): boolean {
  if (!eventId || !photoId) return false;
  return getLikedPhotoIds(eventId).has(photoId);
}

export function togglePhotoLiked(eventId: string, photoId: string): boolean {
  if (!eventId || !photoId) return false;
  const key = `${PHOTO_LIKES_PREFIX}${eventId}`;
  const ids = readIdSet(key);
  let liked: boolean;
  if (ids.has(photoId)) {
    ids.delete(photoId);
    liked = false;
  } else {
    ids.add(photoId);
    liked = true;
  }
  writeIdSet(key, ids);
  return liked;
}

export function getLikedNoteIds(eventId: string): Set<string> {
  if (!eventId) return new Set();
  return readIdSet(`${NOTE_LIKES_PREFIX}${eventId}`);
}

export function isNoteLiked(eventId: string, noteId: string): boolean {
  if (!eventId || !noteId) return false;
  return getLikedNoteIds(eventId).has(noteId);
}

export function toggleNoteLiked(eventId: string, noteId: string): boolean {
  if (!eventId || !noteId) return false;
  const key = `${NOTE_LIKES_PREFIX}${eventId}`;
  const ids = readIdSet(key);
  let liked: boolean;
  if (ids.has(noteId)) {
    ids.delete(noteId);
    liked = false;
  } else {
    ids.add(noteId);
    liked = true;
  }
  writeIdSet(key, ids);
  return liked;
}
