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

    const existingActive = getActiveEventKey();
    if (existingActive) {
      setResolvedId(existingActive);
      setResolving(false);
      return;
    }

    let alive = true;
    setResolving(true);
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
