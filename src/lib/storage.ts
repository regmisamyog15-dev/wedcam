import { openDB, IDBPDatabase } from 'idb';

export type QueueState = 'saved' | 'queued' | 'uploading' | 'uploaded' | 'failed';
export type HdSyncState = 'none' | 'pending' | 'uploading' | 'done' | 'failed';

export interface LocalPhotoRecord {
  clientId: string;
  eventId: string;
  capturedAt: string;
  uploaderName: string;
  source: 'camera' | 'gallery';
  state: QueueState;
  hdState: HdSyncState;
  width: number;
  height: number;
  blurScore: number;
  originalSize: number;
  tier1Size: number;
  retryCount: number;
  serverPhotoId?: string;
  thumbDataUrl?: string;
  moment?: string;
  caption?: string;
}

const DB_NAME = 'wedding_camera_local_v1';

const deletedClientIds = new Set<string>();
export function isClientPhotoDeleted(clientId: string): boolean {
  return deletedClientIds.has(clientId);
}

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDb(): Promise<IDBPDatabase> {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, 1, {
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
  return dbPromise;
}

export async function isOpfsSupported(): Promise<boolean> {
  try {
    if (!navigator.storage || typeof navigator.storage.getDirectory !== 'function') return false;
    const root = await navigator.storage.getDirectory();
    if (!root) return false;
    const probe = await root.getFileHandle('_opfs_probe', { create: true });
    return typeof (probe as any).createWritable === 'function';
  } catch {
    return false;
  }
}

export async function writeBinaryFile(key: string, blob: Blob): Promise<void> {
  try {
    if (await isOpfsSupported()) {
      const root = await navigator.storage.getDirectory();
      const fh = await root.getFileHandle(key.replace(/[^a-zA-Z0-9._-]/g, '_'), { create: true });
      const writable = await (fh as any).createWritable();
      await writable.write(blob);
      await writable.close();
      return;
    }
  } catch {
    // Fallback to IndexedDB blobs store
  }
  const db = await getDb();
  const ab = await blob.arrayBuffer();
  await db.put('blobs', { buffer: ab, type: blob.type || 'image/jpeg' }, key);
}

export async function readBinaryFile(key: string): Promise<Blob | null> {
  try {
    if (await isOpfsSupported()) {
      const root = await navigator.storage.getDirectory();
      const fh = await root.getFileHandle(key.replace(/[^a-zA-Z0-9._-]/g, '_'), { create: false });
      return await fh.getFile();
    }
  } catch {
    // Check IndexedDB fallback
  }
  const db = await getDb();
  const entry = await db.get('blobs', key);
  if (!entry) return null;
  if (entry instanceof Blob) return entry;
  if (entry.buffer) return new Blob([entry.buffer], { type: entry.type || 'image/jpeg' });
  return null;
}

export async function deleteBinaryFile(key: string): Promise<void> {
  try {
    if (await isOpfsSupported()) {
      const root = await navigator.storage.getDirectory();
      await root.removeEntry(key.replace(/[^a-zA-Z0-9._-]/g, '_'));
    }
  } catch {
    // Ignore
  }
  const db = await getDb();
  await db.delete('blobs', key);
}

export async function saveLocalPhotoRecord(rec: LocalPhotoRecord): Promise<void> {
  if (deletedClientIds.has(rec.clientId)) return;
  const db = await getDb();
  await db.put('photos', rec);
}

export async function getLocalPhotosForEvent(eventId: string): Promise<LocalPhotoRecord[]> {
  const db = await getDb();
  const all = (await db.getAllFromIndex('photos', 'by_event', eventId)) as LocalPhotoRecord[];
  return all.sort((a, b) => b.capturedAt.localeCompare(a.capturedAt));
}

export async function deleteLocalPhotoRecord(clientId: string): Promise<void> {
  deletedClientIds.add(clientId);
  const db = await getDb();
  await db.delete('photos', clientId);
  await deleteBinaryFile(`orig_${clientId}`);
  await deleteBinaryFile(`tier1_${clientId}`);
  await deleteBinaryFile(`thumb_${clientId}`);
}

export async function requestPersistentStorage(): Promise<{
  persisted: boolean;
  usageBytes: number;
  quotaBytes: number;
  lowSpace: boolean;
}> {
  let persisted = false;
  let usageBytes = 0;
  let quotaBytes = 0;
  try {
    if (navigator.storage?.persist) {
      persisted = await navigator.storage.persist();
    }
    if (navigator.storage?.estimate) {
      const est = await navigator.storage.estimate();
      usageBytes = est.usage || 0;
      quotaBytes = est.quota || 0;
    }
  } catch {
    // Ignore
  }
  const freeBytes = quotaBytes > 0 ? quotaBytes - usageBytes : 1024 * 1024 * 1024;
  const lowSpace = quotaBytes > 0 && (freeBytes < 120 * 1024 * 1024 || usageBytes / quotaBytes > 0.85);
  return { persisted, usageBytes, quotaBytes, lowSpace };
}
