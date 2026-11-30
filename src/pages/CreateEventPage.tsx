import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import QRCode from 'qrcode';
import { Camera, Copy, Check, ChevronRight, RotateCcw, Shield, Smartphone } from 'lucide-react';
import { GlassBar, GlassCard, PrimaryButton, LanguageToggle } from '../design/components';
import { GuestFaqCard } from '../components/GuestFaqCard';
import { HostPitchDeckCard } from '../components/HostPitchDeckCard';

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

const RECENT_EVENTS_KEY = 'wc_recent_created_events';

export const CreateEventPage: React.FC = () => {
  const navigate = useNavigate();
  const [coupleNames, setCoupleNames] = useState('Aarav & Sita');
  const [eventName, setEventName] = useState('Aarav & Sita Wedding Reception');
  const [eventDate, setEventDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [guestCount, setGuestCount] = useState(200);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<CreatedEventResponse | null>(null);
  const [recentEvents, setRecentEvents] = useState<CreatedEventResponse[]>(() => {
    try {
      const raw = localStorage.getItem(RECENT_EVENTS_KEY);
      return raw ? (JSON.parse(raw) as CreatedEventResponse[]) : [];
    } catch {
      return [];
    }
  });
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
      const updated = [data, ...recentEvents.filter((x) => x.event.id !== data.event.id)].slice(0, 5);
      setRecentEvents(updated);
      try {
        localStorage.setItem(RECENT_EVENTS_KEY, JSON.stringify(updated));
      } catch { /* ignore */ }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error creating event');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh flex flex-col bg-[#F5F5F7] dark:bg-[#000000] text-[#1D1D1F] dark:text-[#F5F5F7]">
      <GlassBar className="px-5 py-3 flex items-center justify-between sticky top-0 z-20">
        <div className="flex items-center gap-2.5">
          <img src="/icons/icon-192.png" alt="Camera" className="w-7 h-7 rounded-[8px] shadow-2xs" />
          <span className="font-semibold text-[16px] tracking-[-0.015em]">Wedding Camera</span>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/debug/capabilities"
            className="min-h-[32px] px-3 rounded-full bg-black/[0.05] dark:bg-white/[0.1] text-[12px] font-medium text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-black/[0.09] flex items-center gap-1 no-underline"
          >
            <Smartphone className="w-3.5 h-3.5 text-[#86868B]" />
            <span>Device</span>
          </Link>
          <Link
            to="/admin"
            className="min-h-[32px] px-3 rounded-full bg-black/[0.05] dark:bg-white/[0.1] text-[12px] font-medium text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-black/[0.09] flex items-center gap-1 no-underline"
          >
            <Shield className="w-3.5 h-3.5 text-[#86868B]" />
            <span>Studio Admin</span>
          </Link>
          <LanguageToggle />
        </div>
      </GlassBar>

      <main className="flex-1 max-w-[460px] w-full mx-auto px-5 py-10 flex flex-col justify-center space-y-7">
        {!created ? (
          <div className="space-y-6">
            <div className="text-center space-y-2 px-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/[0.05] dark:bg-white/[0.09] text-[12px] font-medium text-[#86868B]">
                <span>Instant Camera &amp; Shared Album</span>
              </div>
              <h1 className="text-[34px] leading-[1.08] font-bold tracking-[-0.03em]">
                Every Guest Is a Photographer.
              </h1>
              <p className="text-[15px] text-[#86868B] leading-relaxed">
                Guests scan a table QR to add an offline-capable camera to their Home Screen and share high-resolution photos.
              </p>
            </div>

            {error && (
              <div className="p-3.5 rounded-2xl bg-[#FF3B30]/10 text-[#D70015] text-sm text-center">
                {error}
              </div>
            )}

            <form onSubmit={handleCreate} className="space-y-4">
              <div className="apple-surface-card rounded-[20px] bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.09] divide-y divide-black/[0.06] dark:divide-white/[0.08] overflow-hidden">
                <div className="px-4 py-3.5 flex items-center justify-between gap-4">
                  <label className="text-[15px] text-[#86868B] shrink-0">Couple</label>
                  <input type="text" required value={coupleNames} onChange={(e) => setCoupleNames(e.target.value)} className="w-full text-right text-[15px] font-medium bg-transparent focus:outline-none" placeholder="e.g. Aarav & Sita" />
                </div>
                <div className="px-4 py-3.5 flex items-center justify-between gap-4">
                  <label className="text-[15px] text-[#86868B] shrink-0">Album Title</label>
                  <input type="text" required value={eventName} onChange={(e) => setEventName(e.target.value)} className="w-full text-right text-[15px] font-medium bg-transparent focus:outline-none" placeholder="e.g. Aarav & Sita Wedding Reception" />
                </div>
                <div className="px-4 py-3.5 flex items-center justify-between gap-4">
                  <label className="text-[15px] text-[#86868B] shrink-0">Date</label>
                  <input type="date" required value={eventDate} onChange={(e) => setEventDate(e.target.value)} className="text-right text-[15px] font-medium bg-transparent focus:outline-none" />
                </div>
                <div className="px-4 py-3.5 flex items-center justify-between gap-4">
                  <label className="text-[15px] text-[#86868B] shrink-0">Expected Guests</label>
                  <input type="number" min={10} max={5000} required value={guestCount} onChange={(e) => setGuestCount(Number(e.target.value))} className="w-24 text-right text-[15px] font-medium bg-transparent focus:outline-none" />
                </div>
              </div>
              <PrimaryButton type="submit" variant="accent" disabled={loading} className="w-full">
                {loading ? 'Creating Album...' : 'Create Wedding Camera & QR'}
              </PrimaryButton>
            </form>

            {recentEvents.length > 0 && (
              <div className="space-y-2 pt-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#86868B] px-1">
                  Recent Albums on This Device
                </p>
                <div className="apple-surface-card rounded-[20px] bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.09] divide-y divide-black/[0.06] dark:divide-white/[0.08] overflow-hidden">
                  {recentEvents.map((rev) => (
                    <div key={rev.event.id} className="px-4 py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[15px] font-semibold truncate">{rev.event.couple_names}</p>
                        <p className="text-[12px] text-[#86868B]">{rev.event.event_date}</p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button type="button" onClick={() => navigate(rev.guest_url)} className="min-h-[30px] px-3 rounded-full bg-black/[0.06] dark:bg-white/[0.1] text-[12px] font-semibold cursor-pointer">Guest QR</button>
                        <button type="button" onClick={() => navigate(rev.owner_url)} className="min-h-[30px] px-3 rounded-full bg-[#0071E3] text-white text-[12px] font-semibold cursor-pointer">Curate</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <HostPitchDeckCard />
            <GuestFaqCard />
          </div>
        ) : (
          <GlassCard className="space-y-6 p-6" data-testid="event-created-card">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#0071E3] dark:text-[#2997FF]">Ready to Share</span>
                <h2 className="text-[24px] font-bold tracking-[-0.02em] mt-0.5">{created.event.couple_names}</h2>
              </div>
              <button type="button" onClick={() => setCreated(null)} className="min-h-[32px] px-3 rounded-full bg-black/[0.05] dark:bg-white/[0.1] text-[12px] font-semibold flex items-center gap-1 cursor-pointer">
                <RotateCcw className="w-3.5 h-3.5" /> New
              </button>
            </div>
            {qrDataUrl && (
              <div className="flex flex-col items-center py-2">
                <div className="p-3 rounded-[24px] bg-white border border-black/[0.08] shadow-xs">
                  <img src={qrDataUrl} alt="Guest Table QR Code" className="w-44 h-44 rounded-xl block" />
                </div>
                <span className="text-[12px] text-[#86868B] mt-2.5">Table QR Code • Opens Instant Camera</span>
              </div>
            )}
            <div className="p-4 rounded-[18px] bg-[#F5F5F7] dark:bg-[#2C2C2E] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-semibold text-[#86868B]">Private Owner Curation Link</span>
                <span className="text-[11px] text-[#86868B]">Shown Once</span>
              </div>
              <div className="text-[11px] font-mono break-all bg-white dark:bg-black/40 p-2.5 rounded-xl select-all border border-black/[0.04] dark:border-white/[0.06]" data-testid="owner-url">{window.location.origin}{created.owner_url}</div>
              <button type="button" onClick={() => { navigator.clipboard?.writeText(`${window.location.origin}${created.owner_url}`); setCopiedOwner(true); }} className="min-h-[38px] w-full rounded-xl bg-white dark:bg-[#3A3A3C] text-[13px] font-semibold flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer">
                {copiedOwner ? <Check className="w-4 h-4 text-[#34C759]" /> : <Copy className="w-4 h-4" />}
                {copiedOwner ? 'Copied to Clipboard' : 'Copy Private Owner Link'}
              </button>
            </div>
            <div className="space-y-2.5">
              <PrimaryButton type="button" variant="accent" onClick={() => navigate(created.guest_url)} className="w-full" data-testid="open-guest-flow-btn"><Camera className="w-4 h-4" /> Open Guest QR Landing</PrimaryButton>
              <PrimaryButton type="button" variant="secondary" onClick={() => navigate(created.owner_url)} className="w-full" data-testid="open-owner-dashboard-btn"><span>Open Owner Curation</span><ChevronRight className="w-4 h-4" /></PrimaryButton>
            </div>
          </GlassCard>
        )}
      </main>
    </div>
  );
};
