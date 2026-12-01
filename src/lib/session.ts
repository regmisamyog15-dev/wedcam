// Manages per-event guest session state in localStorage, dynamic manifest link swapping,
// token extraction from URL (`?t=` or `?it=`), and history.replaceState URL stripping.

export interface StoredGuestSession {
  eventId: string;
  token: string;
  displayName: string;
  sessionId: string;
  consentFace: boolean;
}

const STORAGE_PREFIX = 'wc_session_';

export function getStoredSession(eventId: string): StoredGuestSession | null {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${eventId}`);
    if (!raw) return null;
    return JSON.parse(raw) as StoredGuestSession;
  } catch {
    return null;
  }
}

export function saveStoredSession(session: StoredGuestSession): void {
  try {
    localStorage.setItem(`${STORAGE_PREFIX}${session.eventId}`, JSON.stringify(session));
  } catch {
    // Ignore quota errors
  }
}

export function clearStoredSession(eventId: string): void {
  try {
    localStorage.removeItem(`${STORAGE_PREFIX}${eventId}`);
  } catch {
    // Ignore
  }
}

export function decodeTokenPayloadUnverified(token: string): {
  eventId?: string;
  name?: string;
  sid?: string;
  exp?: number;
} | null {
  try {
    const [payloadB64] = token.split('.');
    if (!payloadB64) return null;
    const base64 = payloadB64.replace(/-/g, '+').replace(/_/g, '/');
    const pad = base64.length % 4 === 0 ? '' : '='.repeat(4 - (base64.length % 4));
    const json = atob(base64 + pad);
    return JSON.parse(json);
  } catch {
    return null;
  }
}

export function absorbUrlTokens(eventId: string): {
  token: string | null;
  restoredName: string | null;
} {
  const url = new URL(window.location.href);
  const t = url.searchParams.get('t');
  const it = url.searchParams.get('it');
  const activeToken = it || t;

  const existing = getStoredSession(eventId);
  let restoredName = existing?.displayName || null;

  if (activeToken) {
    const decoded = decodeTokenPayloadUnverified(activeToken);
    if (decoded?.name) {
      restoredName = decoded.name;
    }
    saveStoredSession({
      eventId,
      token: activeToken,
      displayName: restoredName || '',
      sessionId: decoded?.sid || existing?.sessionId || '',
      consentFace: existing?.consentFace || false
    });

    // Strip sensitive token from visible URL immediately
    url.searchParams.delete('t');
    url.searchParams.delete('it');
    window.history.replaceState({}, '', url.pathname + (url.search ? url.search : ''));
  }

  return {
    token: activeToken || existing?.token || null,
    restoredName
  };
}

export function updateManifestLink(eventId: string, installToken?: string | null): void {
  const head = document.head;
  const oldLink = document.getElementById('dynamic-manifest') as HTMLLinkElement | null;
  const href = installToken
    ? `/api/events/${eventId}/manifest.webmanifest?it=${encodeURIComponent(installToken)}`
    : `/api/events/${eventId}/manifest.webmanifest`;

  if (oldLink) {
    oldLink.remove();
  }
  const newLink = document.createElement('link');
  newLink.id = 'dynamic-manifest';
  newLink.rel = 'manifest';
  newLink.href = href;
  head.appendChild(newLink);
}

export function isStandaloneMode(): boolean {
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    nav.standalone === true ||
    window.location.search.includes('standalone=1')
  );
}

export function isIOSDevice(): boolean {
  const ua = window.navigator.userAgent;
  return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

export function buildPhotoFileUrl(
  photoId: string,
  token: string,
  opts?: { guestName?: string; tier?: 'hd' }
): string {
  const params = new URLSearchParams();
  if (token) params.set('t', token);
  if (opts?.guestName) params.set('guest_name', opts.guestName);
  if (opts?.tier === 'hd') params.set('tier', 'hd');
  const qs = params.toString();
  return `/api/photos/${photoId}/file${qs ? `?${qs}` : ''}`;
}
