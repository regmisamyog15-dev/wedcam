import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import QRCode from 'qrcode';
import { Camera, Sparkles, Copy, Check, ExternalLink } from 'lucide-react';
import { GlassBar, GlassCard, PrimaryButton, LanguageToggle } from '../design/components';

interface CreatedEventResponse {
  event: {
    id: string;
    name: string;
    couple_names: string;
    event_date: string;
    guest_count_expected: number;
    price_per_guest: number;
    test_mode: boolean;
  };
  owner_key: string;
  owner_url: string;
  guest_token: string;
  guest_url: string;
}

export const CreateEventPage: React.FC = () => {
  const navigate = useNavigate();
  const [coupleNames, setCoupleNames] = useState('Aarav & Sita');
  const [eventName, setEventName] = useState('Aarav & Sita Wedding Reception');
  const [eventDate, setEventDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [guestCount, setGuestCount] = useState(200);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<CreatedEventResponse | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copiedOwner, setCopiedOwner] = useState(false);

  useEffect(() => {
    if (created) {
      const fullGuestUrl = `${window.location.origin}${created.guest_url}`;
      QRCode.toDataURL(fullGuestUrl, { width: 240, margin: 2 }).then(setQrDataUrl).catch(() => {});
    }
  }, [created]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: eventName,
          couple_names: coupleNames,
          event_date: eventDate,
          guest_count_expected: Number(guestCount),
          price_per_guest: 25,
          test_mode: true
        })
      });
      const data = (await res.json()) as CreatedEventResponse & { error?: string };
      if (!res.ok) throw new Error(data.error || 'Failed to create event');
      setCreated(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error creating event');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh flex flex-col bg-[#FAF9F6] dark:bg-[#0A0A0A]">
      <GlassBar className="px-5 py-3.5 flex items-center justify-between sticky top-0 z-20">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#C97A63] flex items-center justify-center text-white">
            <Camera className="w-5 h-5" />
          </div>
          <span className="font-semibold text-lg tracking-tight">Wedding Camera</span>
        </div>
        <LanguageToggle />
      </GlassBar>

      <main className="flex-1 max-w-xl w-full mx-auto p-5 flex flex-col justify-center">
        {!created ? (
          <GlassCard className="space-y-5">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#C97A63] bg-[#C97A63]/10 px-3 py-1 rounded-full">
                <Sparkles className="w-3.5 h-3.5" /> Nepal Wedding Edition
              </span>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight mt-2">
                Every Guest Is a Photographer
              </h1>
              <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">
                Create an installable offline-first wedding camera &amp; shared face-search gallery in seconds.
              </p>
            </div>

            {error && (
              <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Couple Names</label>
                <input
                  type="text"
                  required
                  value={coupleNames}
                  onChange={(e) => setCoupleNames(e.target.value)}
                  className="w-full min-h-[48px] px-4 rounded-xl border border-black/15 dark:border-white/15 bg-white dark:bg-neutral-800 text-base"
                  placeholder="e.g. Aarav & Sita"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Event Title</label>
                <input
                  type="text"
                  required
                  value={eventName}
                  onChange={(e) => setEventName(e.target.value)}
                  className="w-full min-h-[48px] px-4 rounded-xl border border-black/15 dark:border-white/15 bg-white dark:bg-neutral-800 text-base"
                  placeholder="e.g. Aarav & Sita Wedding Reception"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium mb-1">Wedding Date</label>
                  <input
                    type="date"
                    required
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="w-full min-h-[48px] px-3.5 rounded-xl border border-black/15 dark:border-white/15 bg-white dark:bg-neutral-800 text-base"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Expected Guests</label>
                  <input
                    type="number"
                    min={10}
                    max={5000}
                    required
                    value={guestCount}
                    onChange={(e) => setGuestCount(Number(e.target.value))}
                    className="w-full min-h-[48px] px-3.5 rounded-xl border border-black/15 dark:border-white/15 bg-white dark:bg-neutral-800 text-base"
                  />
                </div>
              </div>
              <PrimaryButton type="submit" disabled={loading} className="w-full">
                {loading ? 'Creating Wedding Camera...' : 'Create Wedding Camera & QR'}
              </PrimaryButton>
            </form>
          </GlassCard>
        ) : (
          <GlassCard className="space-y-5" data-testid="event-created-card">
            <div className="text-center">
              <h2 className="text-2xl font-bold">{created.event.couple_names} Wedding Camera Ready!</h2>
              <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">
                Save your private Owner Dashboard link below—it is shown only once.
              </p>
            </div>

            {qrDataUrl && (
              <div className="flex flex-col items-center">
                <img
                  src={qrDataUrl}
                  alt="Guest Table QR Code"
                  className="w-48 h-48 rounded-2xl border border-black/10 bg-white p-2 shadow-sm"
                />
                <span className="text-xs text-neutral-500 mt-1.5">Guest Table QR Code</span>
              </div>
            )}

            <div className="p-4 rounded-2xl bg-amber-50/90 dark:bg-amber-950/40 border border-amber-300/80 dark:border-amber-800 space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-amber-900 dark:text-amber-300">
                Private Owner Key Link (Save This Now)
              </div>
              <div className="text-xs font-mono break-all bg-white/80 dark:bg-black/40 p-2.5 rounded-xl select-all" data-testid="owner-url">
                {window.location.origin}{created.owner_url}
              </div>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(`${window.location.origin}${created.owner_url}`);
                  setCopiedOwner(true);
                }}
                className="min-h-[44px] w-full rounded-xl bg-amber-900 text-white text-sm font-medium flex items-center justify-center gap-2 cursor-pointer"
              >
                {copiedOwner ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copiedOwner ? 'Copied Private Owner Link' : 'Copy Private Owner Link'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <PrimaryButton
                type="button"
                onClick={() => navigate(created.guest_url)}
                data-testid="open-guest-flow-btn"
              >
                <Camera className="w-4 h-4" /> Guest QR Landing
              </PrimaryButton>
              <PrimaryButton
                type="button"
                variant="secondary"
                onClick={() => navigate(created.owner_url)}
                data-testid="open-owner-dashboard-btn"
              >
                <ExternalLink className="w-4 h-4" /> Owner Dashboard
              </PrimaryButton>
            </div>
          </GlassCard>
        )}
      </main>
    </div>
  );
};
