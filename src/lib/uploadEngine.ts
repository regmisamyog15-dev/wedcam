// Client-side Upload Engine:
// - Drains queued Tier-1 (2000px) photos with concurrency 3, re-draining automatically
//   whenever new shots arrive mid-upload (zero starvation on rapid multi-shot captures).
// - Supports Tier-2 HD original uploads over Wi-Fi or on explicit user tap.
// - Automatically resumes on `online`, `visibilitychange`, camera launch, and gallery launch.

import {
  LocalPhotoRecord,
  getLocalPhotosForEvent,
  saveLocalPhotoRecord,
  readBinaryFile,
  deleteBinaryFile,
  isClientPhotoDeleted
} from './storage';
import { getStoredSession } from './session';
import { inferVideoMimeType, isVideoBlob } from './imageProcessor';

type QueueListener = () => void;
const listeners = new Set<QueueListener>();
const activeEvents = new Set<string>();
const pendingRedrain = new Set<string>();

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
  const blob =
    (await readBinaryFile(`tier1_${rec.clientId}`)) || (await readBinaryFile(`orig_${rec.clientId}`));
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

  const isVideo = isVideoBlob(blob);

  try {
    const res = await fetch(`/api/events/${eventId}/upload`, {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        'Content-Type': isVideo ? inferVideoMimeType(blob) : blob.type || 'image/jpeg',
        'X-Guest-Token': token,
        'X-Client-Id': rec.clientId,
        'X-Uploader-Name': encodeURIComponent(rec.uploaderName || session?.displayName || 'Guest'),
        'X-Photo-Source': rec.source,
        'X-Photo-Width': String(rec.width || 1280),
        'X-Photo-Height': String(rec.height || 720),
        'X-Blur-Score': String(rec.blurScore || 150),
        'X-Captured-At': rec.capturedAt,
        'X-Hd-Pending': !isVideo && rec.hdState === 'pending' ? '1' : '0',
        'X-Photo-Moment': encodeURIComponent(rec.moment || 'Reception'),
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
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json', 'X-Guest-Token': token },
          body: JSON.stringify({
            photo_id: data.photo.id,
            uploader_name: rec.uploaderName || session?.displayName || ''
          })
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
  if (activeEvents.has(eventId)) {
    // Remember to drain again right after the current pass finishes!
    pendingRedrain.add(eventId);
    return;
  }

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

    // Loop until no queued items remain (including shots captured mid-upload or retrying)
    let pass = 0;
    while (navigator.onLine && pass < 8) {
      pass++;
      pendingRedrain.delete(eventId);

      const all = await getLocalPhotosForEvent(eventId);
      const now = Date.now();
      let hasFreshPending = false;
      const candidates = all.filter((p) => {
        if (p.state === 'queued') return true;
        if (options.includeFailed && pass === 1 && p.state === 'failed') return true;
        // Recover stuck 'uploading' or interrupted 'saved' records (immediately on reconnect, or after 1.5s)
        const ageMs = now - Date.parse(p.capturedAt || '');
        if (p.state === 'saved' || p.state === 'uploading') {
          if (options.includeFailed || ageMs > 1500) return true;
          hasFreshPending = true;
        }
        return false;
      });

      if (candidates.length === 0) {
        if (hasFreshPending) {
          window.setTimeout(() => void triggerUploadDrain(eventId, { includeFailed: true }), 1800);
        }
        if (!pendingRedrain.has(eventId)) break;
        await new Promise((r) => setTimeout(r, 120));
        continue;
      }

      const CONCURRENCY = 3;
      let idx = 0;
      const workers = Array.from({ length: Math.min(CONCURRENCY, candidates.length) }, async () => {
        while (idx < candidates.length && navigator.onLine) {
          const current = candidates[idx++];
          const delayMs =
            current.retryCount > 0 ? Math.min(1800, 150 * Math.pow(2, current.retryCount)) : 0;
          if (delayMs > 0) await new Promise((r) => setTimeout(r, delayMs));
          await uploadSingleTier1(eventId, current);
        }
      });

      await Promise.all(workers);

      // Check immediately if more shots arrived or need retry
      const remaining = (await getLocalPhotosForEvent(eventId)).some((p) => p.state === 'queued');
      if (!remaining && !pendingRedrain.has(eventId)) break;
    }
  } finally {
    activeEvents.delete(eventId);
    notifyListeners();
    if (pendingRedrain.delete(eventId) && navigator.onLine) {
      void triggerUploadDrain(eventId, options);
    }
  }
}

export async function uploadHdOriginalsForEvent(
  eventId: string,
  onProgress?: (done: number, total: number) => void
): Promise<{ uploaded: number; failed: number }> {
  if (!navigator.onLine) return { uploaded: 0, failed: 0 };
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
    if (!origBlob || origBlob.type?.toLowerCase().startsWith('video/')) {
      await saveLocalPhotoRecord({ ...rec, hdState: 'none' });
      continue;
    }

    await saveLocalPhotoRecord({ ...rec, hdState: 'uploading' });
    notifyListeners();

    try {
      const res = await fetch(`/api/events/${eventId}/upload-hd`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': origBlob.type || 'image/jpeg',
          'X-Guest-Token': token,
          'X-Client-Id': rec.clientId
        },
        body: origBlob
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      await saveLocalPhotoRecord({ ...rec, hdState: 'done' });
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
