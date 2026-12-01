// Client-side Upload Engine:
// - Drains queued Tier-1 (2000px) photos with concurrency 2-3 and exponential backoff.
// - Supports Tier-2 HD original uploads over Wi-Fi or on explicit user tap with progress callbacks.
// - Automatically resumes on `online`, `visibilitychange`, and app launch.

import {
  LocalPhotoRecord,
  getLocalPhotosForEvent,
  saveLocalPhotoRecord,
  readBinaryFile,
  deleteBinaryFile,
  isClientPhotoDeleted
} from './storage';
import { getStoredSession } from './session';

type QueueListener = () => void;
const listeners = new Set<QueueListener>();
const activeEvents = new Set<string>();

export function subscribeUploadQueue(fn: QueueListener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function notifyListeners() {
  listeners.forEach((fn) => {
    try {
      fn();
    } catch {
      // Ignore
    }
  });
}

export function isDataSaverActive(): boolean {
  const nav = navigator as Navigator & {
    connection?: { saveData?: boolean; type?: string };
  };
  return !!nav.connection?.saveData;
}

async function uploadSingleTier1(eventId: string, rec: LocalPhotoRecord): Promise<boolean> {
  if (isClientPhotoDeleted(rec.clientId)) return false;
  const session = getStoredSession(eventId);
  const token = session?.token || '';
  const blob = (await readBinaryFile(`tier1_${rec.clientId}`)) || (await readBinaryFile(`orig_${rec.clientId}`));
  if (!blob) {
    if (!isClientPhotoDeleted(rec.clientId)) {
      await saveLocalPhotoRecord({ ...rec, state: 'failed' });
      notifyListeners();
    }
    return false;
  }

  if (isClientPhotoDeleted(rec.clientId)) return false;
  await saveLocalPhotoRecord({ ...rec, state: 'uploading' });
  notifyListeners();

  try {
    const res = await fetch(`/api/events/${eventId}/upload`, {
      method: 'POST',
      headers: {
        'Content-Type': blob.type || 'image/jpeg',
        'X-Guest-Token': token,
        'X-Client-Id': rec.clientId,
        'X-Uploader-Name': encodeURIComponent(rec.uploaderName || session?.displayName || 'Guest'),
        'X-Photo-Source': rec.source,
        'X-Photo-Width': String(rec.width || 1280),
        'X-Photo-Height': String(rec.height || 720),
        'X-Blur-Score': String(rec.blurScore || 150),
        'X-Captured-At': rec.capturedAt,
        'X-Hd-Pending': rec.hdState === 'pending' ? '1' : '0',
        'X-Photo-Moment': rec.moment || 'Reception',
        'X-Photo-Caption': encodeURIComponent(rec.caption || '')
      },
      body: blob
    });

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const data = (await res.json()) as { photo?: { id: string } };
    if (isClientPhotoDeleted(rec.clientId)) {
      if (data.photo?.id) {
        await fetch(`/api/events/${eventId}/photos`, {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json', 'X-Guest-Token': token },
          body: JSON.stringify({ photo_id: data.photo.id, uploader_name: rec.uploaderName || session?.displayName || '' })
        }).catch(() => {});
      }
      notifyListeners();
      return false;
    }

    await saveLocalPhotoRecord({
      ...rec,
      state: 'uploaded',
      serverPhotoId: data.photo?.id || rec.serverPhotoId
    });
    notifyListeners();
    return true;
  } catch {
    if (isClientPhotoDeleted(rec.clientId)) return false;
    const nextRetry = (rec.retryCount || 0) + 1;
    await saveLocalPhotoRecord({
      ...rec,
      state: nextRetry >= 4 ? 'failed' : 'queued',
      retryCount: nextRetry
    });
    notifyListeners();
    return false;
  }
}

export async function triggerUploadDrain(
  eventId: string,
  options: { wifiOnly?: boolean; includeFailed?: boolean } = {}
): Promise<void> {
  if (!eventId || !navigator.onLine) return;
  if (options.wifiOnly && isDataSaverActive()) return;
  if (activeEvents.has(eventId)) return;

  activeEvents.add(eventId);
  try {
    // Register Background Sync on Android Chrome where available
    try {
      if ('serviceWorker' in navigator) {
        const reg = (await navigator.serviceWorker.getRegistration()) as any;
        if (reg?.sync?.register) {
          await reg.sync.register(`wc-sync-${eventId}`);
        }
      }
    } catch {
      // Fallback to foreground queue
    }

    const all = await getLocalPhotosForEvent(eventId);
    const candidates = all.filter(
      (p) => p.state === 'queued' || p.state === 'saved' || (options.includeFailed && p.state === 'failed')
    );

    const CONCURRENCY = 3;
    let idx = 0;
    const workers = Array.from({ length: Math.min(CONCURRENCY, candidates.length) }, async () => {
      while (idx < candidates.length && navigator.onLine) {
        const current = candidates[idx++];
        const delayMs = current.retryCount > 0 ? Math.min(2000, 150 * Math.pow(2, current.retryCount)) : 0;
        if (delayMs > 0) await new Promise((r) => setTimeout(r, delayMs));
        await uploadSingleTier1(eventId, current);
      }
    });

    await Promise.all(workers);
  } finally {
    activeEvents.delete(eventId);
    notifyListeners();
  }
}

export async function uploadHdOriginalsForEvent(
  eventId: string,
  onProgress?: (done: number, total: number) => void
): Promise<{ uploaded: number; failed: number }> {
  if (!navigator.onLine) return { uploaded: 0, failed: 0 };
  // First ensure any Tier-1 pending items are uploaded
  await triggerUploadDrain(eventId, { includeFailed: true });

  const session = getStoredSession(eventId);
  const token = session?.token || '';
  const all = await getLocalPhotosForEvent(eventId);
  const hdCandidates = all.filter(
    (p) => p.state === 'uploaded' && (p.hdState === 'pending' || p.hdState === 'failed')
  );

  let uploaded = 0;
  let failed = 0;
  onProgress?.(0, hdCandidates.length);

  for (let i = 0; i < hdCandidates.length; i++) {
    const rec = hdCandidates[i];
    const origBlob = await readBinaryFile(`orig_${rec.clientId}`);
    if (!origBlob) {
      await saveLocalPhotoRecord({ ...rec, hdState: 'none' });
      continue;
    }

    await saveLocalPhotoRecord({ ...rec, hdState: 'uploading' });
    notifyListeners();

    try {
      const res = await fetch(`/api/events/${eventId}/upload-hd`, {
        method: 'POST',
        headers: {
          'Content-Type': origBlob.type || 'image/jpeg',
          'X-Guest-Token': token,
          'X-Client-Id': rec.clientId
        },
        body: origBlob
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      await saveLocalPhotoRecord({ ...rec, hdState: 'done' });
      // Free local HD cache once safely stored in R2
      await deleteBinaryFile(`orig_${rec.clientId}`);
      uploaded++;
    } catch {
      await saveLocalPhotoRecord({ ...rec, hdState: 'failed' });
      failed++;
    }
    onProgress?.(i + 1, hdCandidates.length);
    notifyListeners();
  }

  return { uploaded, failed };
}
