// Browser-side streaming ZIP generator using fflate for instant direct album export

import { Zip, ZipPassThrough } from 'fflate';

export interface ZipPhotoItem {
  id: string;
  uploader_name: string;
  captured_at: string;
  hd_status: 'none' | 'pending' | 'done';
}

export async function downloadEventZipInBrowser(
  eventName: string,
  photos: ZipPhotoItem[],
  tier: 'tier1' | 'hd',
  guestToken: string,
  onProgress?: (done: number, total: number) => void
): Promise<void> {
  const chunks: Uint8Array[] = [];
  const zip = new Zip((err, data) => {
    if (!err && data) {
      chunks.push(data);
    }
  });

  onProgress?.(0, photos.length);

  for (let i = 0; i < photos.length; i++) {
    const p = photos[i];
    const queryTier = tier === 'hd' && p.hd_status === 'done' ? '&tier=hd' : '';
    const res = await fetch(
      `/api/photos/${p.id}/file?t=${encodeURIComponent(guestToken)}${queryTier}`
    );
    if (res.ok) {
      const buf = new Uint8Array(await res.arrayBuffer());
      const safeUploader = p.uploader_name.replace(/[^a-zA-Z0-9_-]/g, '_') || 'Guest';
      const fileName = `${String(i + 1).padStart(4, '0')}_${safeUploader}_${p.id.slice(0, 8)}.jpg`;
      const entry = new ZipPassThrough(fileName);
      zip.add(entry);
      entry.push(buf, true);
    }
    onProgress?.(i + 1, photos.length);
  }

  zip.end();

  const totalLen = chunks.reduce((acc, c) => acc + c.byteLength, 0);
  const merged = new Uint8Array(totalLen);
  let offset = 0;
  for (const c of chunks) {
    merged.set(c, offset);
    offset += c.byteLength;
  }
  const zipBlob = new Blob([merged], { type: 'application/zip' });
  const url = URL.createObjectURL(zipBlob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${eventName.replace(/[^a-zA-Z0-9_-]/g, '_')}_${tier}.zip`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
