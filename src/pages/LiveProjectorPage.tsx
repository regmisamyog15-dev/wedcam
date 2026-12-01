import React, { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import QRCode from 'qrcode';
import { Heart, Pause, Play } from 'lucide-react';
import { AppleBackButton } from '../design/components';
import { absorbUrlTokens, getStoredSession, buildPhotoFileUrl } from '../lib/session';

interface LivePhoto {
  id: string;
  uploader_name: string;
  moment?: string;
  caption?: string;
  hearts?: number;
  captured_at: string;
}

export const LiveProjectorPage: React.FC = () => {
  const { eventId = '' } = useParams<{ eventId: string }>();
  const [coupleNames, setCoupleNames] = useState('Wedding Live Wall');
  const [photos, setPhotos] = useState<LivePhoto[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [token, setToken] = useState('');
  const [guestName, setGuestName] = useState('');
  const [qrDataUrl, setQrDataUrl] = useState('');

  const fetchLiveFeed = useCallback(async () => {
    if (!eventId) return;
    const { token: urlToken, restoredName } = absorbUrlTokens(eventId);
    const stored = getStoredSession(eventId);
    const activeToken = urlToken || stored?.token || '';
    const activeName = restoredName || stored?.displayName || '';
    setToken(activeToken);
    setGuestName(activeName);

    const guestLanding = `${window.location.origin}/e/${eventId}${activeToken ? `?t=${encodeURIComponent(activeToken)}` : ''}`;
    QRCode.toDataURL(guestLanding, { width: 180, margin: 1 }).then(setQrDataUrl).catch(() => {});

    try {
      const res = await fetch(
        `/api/events/${eventId}/photos?t=${encodeURIComponent(activeToken)}&guest_name=${encodeURIComponent(activeName)}`
      );
      if (res.ok) {
        const data = (await res.json()) as { couple_names: string; photos: LivePhoto[] };
        setCoupleNames(data.couple_names);
        setPhotos(data.photos || []);
      }
    } catch {
      // Keep last feed on network blip
    }
  }, [eventId]);

  useEffect(() => {
    fetchLiveFeed();
    const poll = window.setInterval(fetchLiveFeed, 8000);
    return () => clearInterval(poll);
  }, [fetchLiveFeed]);

  useEffect(() => {
    if (!playing || photos.length <= 1) return;
    const timer = window.setInterval(() => {
      setCurrentIndex((i) => (i + 1) % photos.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [playing, photos.length]);

  const current = photos[currentIndex] || photos[0] || null;

  return (
    <div
      className="fixed inset-0 bg-black text-white flex flex-col justify-between p-6 select-none overflow-hidden"
      data-testid="live-projector-wall"
    >
      {/* Top Bar */}
      <div className="relative z-20 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <AppleBackButton to={`/e/${eventId}/gallery`} label="Gallery" dark />
          <div>
            <h1 className="text-xl font-bold tracking-tight">{coupleNames}</h1>
            <p className="text-xs text-white/60">Live Venue Photo Wall • Auto-updating</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="px-3 py-1 rounded-full bg-white/10 text-xs font-medium">
            {photos.length} Shared Moments
          </span>
          <button
            type="button"
            onClick={() => setPlaying(!playing)}
            className="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center cursor-pointer"
            aria-label={playing ? 'Pause slideshow' : 'Play slideshow'}
          >
            {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Main Projector Stage */}
      <div className="relative flex-1 flex items-center justify-center my-4 overflow-hidden">
        {!current ? (
          <div className="text-center space-y-2 text-white/60">
            <p className="text-xl font-semibold">Waiting for the first wedding photo...</p>
            <p className="text-sm">Scan the QR code in the corner to snap &amp; beam to this screen.</p>
          </div>
        ) : (
          <div className="relative max-h-full max-w-5xl w-full h-full flex items-center justify-center">
            <img
              key={current.id}
              src={buildPhotoFileUrl(current.id, token, { guestName })}
              alt={`Shot by ${current.uploader_name}`}
              className="max-h-[78dvh] max-w-full object-contain rounded-3xl shadow-2xl transition-all duration-700"
            />
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 px-5 py-2.5 rounded-full bg-black/70 backdrop-blur-xl border border-white/15 flex items-center gap-3">
              <span className="text-sm font-semibold">{current.uploader_name}</span>
              {current.moment && (
                <span className="px-2.5 py-0.5 rounded-full bg-white/15 text-xs font-medium">
                  {current.moment}
                </span>
              )}
              {(current.hearts || 0) > 0 && (
                <span className="inline-flex items-center gap-1 text-xs text-rose-400 font-semibold">
                  <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-500" /> {current.hearts}
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Persistent Corner QR Card for Venue Guests */}
      {qrDataUrl && (
        <div className="fixed bottom-6 right-6 z-30 bg-white text-black p-3 rounded-2xl shadow-2xl flex items-center gap-3 border border-black/10">
          <img src={qrDataUrl} alt="Scan to Snap" className="w-20 h-20 rounded-lg" />
          <div className="pr-2 space-y-0.5">
            <p className="text-xs font-bold uppercase tracking-wider text-neutral-500">Join the Wall</p>
            <p className="text-sm font-bold leading-tight">Scan to Snap &amp;<br />Beam Photos Live</p>
          </div>
        </div>
      )}
    </div>
  );
};
