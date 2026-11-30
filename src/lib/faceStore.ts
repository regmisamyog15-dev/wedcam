import { openDB } from 'idb';
import { FaceRecord, FamilyProfile, extractEmbeddingFromImageBlob } from './faceEngine';

const DB_NAME = 'wedding_camera_local_v1';

async function getDb() {
  return openDB(DB_NAME, 1, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('photos')) {
        const store = db.createObjectStore('photos', { keyPath: 'clientId' });
        store.createIndex('by_event', 'eventId');
      }
      if (!db.objectStoreNames.contains('blobs')) {
        db.createObjectStore('blobs');
      }
      if (!db.objectStoreNames.contains('embeddings')) {
        db.createObjectStore('embeddings', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('profiles')) {
        db.createObjectStore('profiles', { keyPath: 'id' });
      }
    }
  });
}

export async function fetchAndCacheEventFaces(
  eventId: string,
  guestToken: string
): Promise<FaceRecord[]> {
  const db = await getDb();
  try {
    const res = await fetch(`/api/events/${eventId}/faces?t=${encodeURIComponent(guestToken)}`);
    if (res.ok) {
      const data = (await res.json()) as { faces: FaceRecord[] };
      for (const f of data.faces || []) {
        await db.put('embeddings', f);
      }
      return data.faces || [];
    }
  } catch {
    // Offline fallback
  }
  const all = (await db.getAll('embeddings')) as FaceRecord[];
  return all.filter((f) => f.event_id === eventId);
}

export async function getFamilyProfiles(eventId: string): Promise<FamilyProfile[]> {
  const db = await getDb();
  const all = (await db.getAll('profiles')) as FamilyProfile[];
  return all.filter((p) => p.eventId === eventId);
}

export async function saveFamilyProfile(profile: FamilyProfile): Promise<FamilyProfile> {
  const db = await getDb();
  await db.put('profiles', profile);
  return profile;
}

export async function deleteFamilyProfile(id: string): Promise<void> {
  const db = await getDb();
  await db.delete('profiles', id);
}

export async function clearLocalFaceCache(eventId: string): Promise<void> {
  const db = await getDb();
  const profiles = (await db.getAll('profiles')) as FamilyProfile[];
  for (const p of profiles) {
    if (p.eventId === eventId) await db.delete('profiles', p.id);
  }
}

export async function rescanMissingFacesForOwner(
  eventId: string,
  photoIds: string[],
  guestToken: string,
  onProgress?: (done: number, total: number) => void
): Promise<number> {
  let indexedCount = 0;
  onProgress?.(0, photoIds.length);
  for (let i = 0; i < photoIds.length; i++) {
    const pid = photoIds[i];
    try {
      const imgRes = await fetch(`/api/photos/${pid}/file?t=${encodeURIComponent(guestToken)}`);
      if (imgRes.ok) {
        const blob = await imgRes.blob();
        const emb = await extractEmbeddingFromImageBlob(blob);
        const saveRes = await fetch(`/api/events/${eventId}/faces`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Guest-Token': guestToken
          },
          body: JSON.stringify({
            photo_id: pid,
            faces: [
              {
                embedding: Array.from(emb),
                box: { x: 0.2, y: 0.2, width: 0.6, height: 0.6 }
              }
            ]
          })
        });
        if (saveRes.ok) indexedCount++;
      }
    } catch {
      // Continue
    }
    onProgress?.(i + 1, photoIds.length);
  }
  return indexedCount;
}
