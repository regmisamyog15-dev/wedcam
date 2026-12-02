import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import {
  getActiveEventKey,
  getLockedDeviceIdentity,
  getStoredSession,
  saveStoredSession,
  setActiveEventKey
} from './session';

/**
 * Resolves the active wedding route key for BOTH:
 * - Clean vanity URLs: /camera, /photo, /photos, /album, /join, /live (zero digits in address bar!)
 * - Multi-wedding slug/QR URLs: /w/:slug/... and /e/:id/...
 */
export function useResolvedEventId(): {
  eventId: string;
  isVanityRoute: boolean;
  resolving: boolean;
} {
  const { eventId: paramEventId = '' } = useParams<{ eventId: string }>();
  const isVanityRoute = !paramEventId;
  const [resolvedId, setResolvedId] = useState<string>(() => paramEventId || getActiveEventKey() || '');
  const [resolving, setResolving] = useState<boolean>(() => !paramEventId && !getActiveEventKey());

  useEffect(() => {
    if (paramEventId) {
      setResolvedId(paramEventId);
      setActiveEventKey(paramEventId);
      setResolving(false);
      return;
    }

    // Vanity routes (/camera, /photos ...) ALWAYS re-check the single live wedding so a stale
    // remembered wedding on this device can never show an outdated / partial album.
    const existingActive = getActiveEventKey();
    if (existingActive) setResolvedId(existingActive);

    let alive = true;
    setResolving(!existingActive);
    fetch('/api/events/featured')
      .then((res) =>
        res.ok
          ? (res.json() as Promise<{
              event?: {
                id: string;
                route_key?: string;
                slug?: string | null;
                guest_token?: string;
              } | null;
            }>)
          : Promise.resolve({ event: null })
      )
      .then((data) => {
          if (!alive) return;
          const ev = data.event;
          if (ev) {
            const key = ev.route_key || ev.slug || ev.id;
            if (existingActive && existingActive !== key && existingActive !== ev.id) {
              // Remembered wedding is stale: drop its cached album so nothing outdated shows.
              try {
                localStorage.removeItem(`wc_gallery_cache_${existingActive}`);
              } catch {
                /* ignore */
              }
            }
            setActiveEventKey(key);
            const existingSession = getStoredSession(key);
            const locked = getLockedDeviceIdentity();
            if (ev.guest_token && !existingSession?.token) {
              saveStoredSession({
                eventId: key,
                token: ev.guest_token,
                displayName: locked?.displayName || existingSession?.displayName || '',
                sessionId: locked?.deviceId || existingSession?.sessionId || '',
                consentFace: existingSession?.consentFace || false
              });
            }
            setResolvedId(key);
          }
        }
      )
      .catch(() => {
        // Offline with no prior active wedding
      })
      .finally(() => {
        if (alive) setResolving(false);
      });

    return () => {
      alive = false;
    };
  }, [paramEventId]);

  return {
    eventId: paramEventId || resolvedId,
    isVanityRoute,
    resolving
  };
}
