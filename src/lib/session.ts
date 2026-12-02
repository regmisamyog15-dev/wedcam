// Manages per-event guest session state, PERMANENT device identity lock (localStorage + cookie),
// dynamic manifest link swapping, token extraction from URL (`?t=` or `?it=`), and URL stripping.

export interface StoredGuestSession {
  eventId: string;
  token: string;
  displayName: string;
  sessionId: string;
  consentFace: boolean;
}

export interface LockedDeviceIdentity {
  deviceId: string;
  displayName: string;
  lockedAt: string;
}

const STORAGE_PREFIX = 'wc_session_';
const DEVICE_LOCK_KEY = 'wc_locked_device_v1';
const DEVICE_LOCK_COOKIE = 'wc_device_lock';
const ACTIVE_EVENT_KEY = 'wc_active_event_key';

export function getActiveEventKey(): string | null {
  try {
    const val = localStorage.getItem(ACTIVE_EVENT_KEY);
    return val && val.trim() ? val.trim() : null;
  } catch {
    return null;
  }
}

export function setActiveEventKey(key: string): void {
  if (!key || !key.trim()) return;
  try {
    localStorage.setItem(ACTIVE_EVENT_KEY, key.trim());
  } catch {
    /* ignore */
  }
}

function sanitizeDeviceName(raw: string): string {
  return raw.trim().replace(/[<>]/g, '').slice(0, 60);
}

function generateDeviceId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `dev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
}

function readCookieLock(): LockedDeviceIdentity | null {
  if (typeof document === 'undefined') return null;
  try {
    const parts = document.cookie ? document.cookie.split('; ') : [];
    const hit = parts.find((p) => p.startsWith(`${DEVICE_LOCK_COOKIE}=`));
    if (!hit) return null;
    const raw = decodeURIComponent(hit.slice(DEVICE_LOCK_COOKIE.length + 1));
    const parsed = JSON.parse(raw) as Partial<LockedDeviceIdentity>;
    if (parsed && typeof parsed.deviceId === 'string' && parsed.deviceId.length >= 8 && typeof parsed.displayName === 'string' && parsed.displayName.trim()) {
      return {
        deviceId: parsed.deviceId,
        displayName: sanitizeDeviceName(parsed.displayName),
        lockedAt: parsed.lockedAt || new Date().toISOString()
      };
    }
    return null;
  } catch {
    return null;
  }
}

function writeCookieLock(profile: LockedDeviceIdentity): void {
  if (typeof document === 'undefined') return;
  try {
    const val = encodeURIComponent(JSON.stringify(profile));
    const maxAge = 60 * 60 * 24 * 365; // 1 year
    document.cookie = `${DEVICE_LOCK_COOKIE}=${val}; Path=/; Max-Age=${maxAge}; SameSite=Lax`;
  } catch {
    // Ignore cookie errors in restricted contexts
  }
}

/**
 * Returns the permanent locked identity for this device, if one has been set.
 * Checks localStorage first and falls back to the persistent 1-year cookie.
 */
export function getLockedDeviceIdentity(): LockedDeviceIdentity | null {
  try {
    const raw = localStorage.getItem(DEVICE_LOCK_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LockedDeviceIdentity>;
      if (parsed && typeof parsed.deviceId === 'string' && parsed.deviceId.length >= 8 && typeof parsed.displayName === 'string' && parsed.displayName.trim()) {
        const clean: LockedDeviceIdentity = {
          deviceId: parsed.deviceId,
          displayName: sanitizeDeviceName(parsed.displayName),
          lockedAt: parsed.lockedAt || new Date().toISOString()
        };
        return clean;
      }
    }
  } catch {
    // Fall through to cookie
  }
  const fromCookie = readCookieLock();
  if (fromCookie) {
    try {
      localStorage.setItem(DEVICE_LOCK_KEY, JSON.stringify(fromCookie));
    } catch {
      /* ignore */
    }
  }
  return fromCookie;
}

/**
 * Permanently locks a device identity (name + constant deviceId).
 * Once locked on this device, subsequent calls ALWAYS return the original locked
 * identity unchanged — never overwriting the name or deviceId.
 */
export function lockDeviceIdentity(displayName: string, preferredDeviceId?: string): LockedDeviceIdentity {
  const existing = getLockedDeviceIdentity();
  if (existing) {
    // Immutable once locked: keep constant no matter what
    writeCookieLock(existing);
    return existing;
  }

  const cleanName = sanitizeDeviceName(displayName) || 'Wedding Guest';
  const cleanPrefId =
    preferredDeviceId && preferredDeviceId !== 'local' && /^[a-zA-Z0-9_-]{8,64}$/.test(preferredDeviceId)
      ? preferredDeviceId
      : generateDeviceId();

  const locked: LockedDeviceIdentity = {
    deviceId: cleanPrefId,
    displayName: cleanName,
    lockedAt: new Date().toISOString()
  };

  try {
    localStorage.setItem(DEVICE_LOCK_KEY, JSON.stringify(locked));
  } catch {
    /* ignore */
  }
  writeCookieLock(locked);
  return locked;
}

export function isDeviceLocked(): boolean {
  return Boolean(getLockedDeviceIdentity());
}

export function getShortDeviceTag(deviceId: string): string {
  const clean = deviceId.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  return clean.slice(0, 6) || 'LOCKED';
}

export function getStoredSession(eventId: string): StoredGuestSession | null {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${eventId}`);
    const locked = getLockedDeviceIdentity();
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredGuestSession;
    if (locked) {
      return {
        ...parsed,
        displayName: locked.displayName,
        sessionId: parsed.sessionId && parsed.sessionId !== 'local' ? parsed.sessionId : locked.deviceId
      };
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveStoredSession(session: StoredGuestSession): void {
  try {
    const locked = getLockedDeviceIdentity();
    const toSave: StoredGuestSession = locked
      ? {
          ...session,
          displayName: locked.displayName,
          sessionId: session.sessionId && session.sessionId !== 'local' ? session.sessionId : locked.deviceId
        }
      : session;
    localStorage.setItem(`${STORAGE_PREFIX}${session.eventId}`, JSON.stringify(toSave));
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
  lockedProfile: LockedDeviceIdentity | null;
} {
  const url = new URL(window.location.href);
  const t = url.searchParams.get('t');
  const it = url.searchParams.get('it');
  const activeToken = it || t;

  let locked = getLockedDeviceIdentity();
  const existing = getStoredSession(eventId);
  let restoredName = locked?.displayName || existing?.displayName || null;

  if (activeToken) {
    const decoded = decodeTokenPayloadUnverified(activeToken);
    // If launched from Home Screen (`?it=`) on iOS where localStorage is isolated, lock to that exact identity!
    if (!locked && it && decoded?.name) {
      locked = lockDeviceIdentity(decoded.name, decoded.sid);
    }
    // Never overwrite a locked device's name with an incoming URL token
    if (!locked && decoded?.name) {
      restoredName = decoded.name;
    } else if (locked) {
      restoredName = locked.displayName;
    }

    saveStoredSession({
      eventId,
      token: activeToken,
      displayName: restoredName || '',
      sessionId: locked ? (decoded?.sid || existing?.sessionId || locked.deviceId) : (decoded?.sid || existing?.sessionId || ''),
      consentFace: existing?.consentFace || false
    });

    // Strip sensitive token from visible URL immediately
    url.searchParams.delete('t');
    url.searchParams.delete('it');
    window.history.replaceState({}, '', url.pathname + (url.search ? url.search : ''));
  } else if (locked && existing && existing.displayName !== locked.displayName) {
    saveStoredSession({
      ...existing,
      displayName: locked.displayName
    });
  }

  return {
    token: activeToken || existing?.token || null,
    restoredName,
    lockedProfile: locked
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
