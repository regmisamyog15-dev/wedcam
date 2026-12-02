import { useState, useEffect } from 'react';

export interface MediaThumbnail {
  id: string;
  scope: string;
  slug_key: string;
  title: string;
  image_data: string;
  updated_at: string;
}

function normKey(s: string): string {
  return s
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function useSeoThumbnails(): MediaThumbnail[] {
  const [thumbnails, setThumbnails] = useState<MediaThumbnail[]>([]);

  useEffect(() => {
    let active = true;
    fetch('/api/thumbnails?scope=seo')
      .then((res) =>
        res.ok
          ? (res.json() as Promise<{ thumbnails?: MediaThumbnail[] }>)
          : Promise.resolve({ thumbnails: [] as MediaThumbnail[] })
      )
      .then((data) => {
        if (active && Array.isArray(data.thumbnails)) {
          setThumbnails(data.thumbnails);
        }
      })
      .catch(() => {
        // Fallback gracefully to luxury gradient venue cards
      });
    return () => {
      active = false;
    };
  }, []);

  return thumbnails;
}

export function findSeoThumbnail(
  thumbnails: MediaThumbnail[],
  candidates: string[]
): MediaThumbnail | undefined {
  if (!thumbnails.length || !candidates.length) return undefined;
  const normalizedCandidates = candidates.map(normKey);

  // Exact match on slug_key or title
  for (const cand of normalizedCandidates) {
    const exact = thumbnails.find(
      (t) => normKey(t.slug_key) === cand || normKey(t.title) === cand
    );
    if (exact) return exact;
  }

  // Partial match (e.g., "chitwan" matches "chitwan-venues")
  for (const cand of normalizedCandidates) {
    if (cand.length < 4) continue;
    const partial = thumbnails.find((t) => {
      const sk = normKey(t.slug_key);
      const tt = normKey(t.title);
      return sk.includes(cand) || cand.includes(sk) || tt.includes(cand);
    });
    if (partial) return partial;
  }

  return undefined;
}

export function useSeoHead(opts: {
  title: string;
  description: string;
  canonicalPath: string;
  jsonLd: Record<string, unknown> | Array<Record<string, unknown>>;
}): void {
  const { title, description, canonicalPath, jsonLd } = opts;
  const jsonLdString = JSON.stringify(jsonLd);

  useEffect(() => {
    document.title = title;

    let metaDesc = document.querySelector('meta[name="description"]');
    if (!metaDesc) {
      metaDesc = document.createElement('meta');
      metaDesc.setAttribute('name', 'description');
      document.head.appendChild(metaDesc);
    }
    metaDesc.setAttribute('content', description);

    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', `https://wedcam.pages.dev${canonicalPath}`);

    const scriptId = 'wedcam-seo-jsonld';
    let scriptEl = document.getElementById(scriptId);
    if (!scriptEl) {
      scriptEl = document.createElement('script');
      scriptEl.id = scriptId;
      scriptEl.setAttribute('type', 'application/ld+json');
      document.head.appendChild(scriptEl);
    }
    scriptEl.textContent = jsonLdString;
  }, [title, description, canonicalPath, jsonLdString]);
}
