import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import QRCode from 'qrcode';
import { Camera, Copy, Check, ChevronRight, RotateCcw } from 'lucide-react';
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
    <div className="min-h-dvh flex flex-col bg-[#F2F2F7] dark:bg-[#000000] text-[#1C1C1E] dark:text-white">
      <GlassBar className="px-5 py-3 flex items-center justify-between sticky top-0 z-20">
        <div className="flex items-center gap-2.5">
          <img src="/icons/icon-192.png" alt="Camera" className="w-7 h-7 rounded-lg" />
          <span className="font-semibold text-[17px] tracking-[-0.02em]">Wedding Camera</span>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/debug/capabilities" className="text-[13px] text-neutral-500 hover:text-neutral-900 dark:hover:text-white no-underline">
            Device Check
          </Link>
          <Link to="/admin" className="text-[13px] text-neutral-500 hover:text-neutral-900 dark:hover:text-white no-underline">
            Admin
          </Link>
          <LanguageToggle />
        </div>
      </GlassBar>

      <main className="flex-1 max-w-lg w-full mx-auto px-5 py-8 flex flex-col justify-center space-y-6">
        {!created ? (
          <div className="space-y-6">
            <div className="px-1">
              <h1 className="text-[32px] leading-[1.12] font-bold tracking-[-0.03em]">
                Every Guest Is a Photographer
              </h1>
              <p className="text-[16px] text-neutral-500 dark:text-neutral-400 mt-2 leading-relaxed">
                Disposable-style home-screen camera and shared photo album for your wedding.
              </p>
            </div>

            {error && (
              <div className="p-3.5 rounded-2xl bg-[#FF3B30]/10 text-[#D70015] text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleCreate} className="space-y-5">
              <div className="rounded-[18px] bg-white dark:bg-[#1C1C1E] border border-black/[0.05] dark:border-white/[0.08] divide-y divide-black/[0.06] dark:divide-white/[0.08] overflow-hidden">
                <div className="px-4 py-3 flex items-center justify-between gap-4">
                  <label className="text-[15px] text-neutral-500 shrink-0">Couple</label>
                  <input type="text" required value={coupleNames} onChange={(e) => setCoupleNames(e.target.value)} className="w-full text-right text-[16px] font-medium bg-transparent focus:outline-none" placeholder="e.g. Aarav & Sita" />
                </div>
                <div className="px-4 py-3 flex items-center justify-between gap-4">
                  <label className="text-[15px] text-neutral-500 shrink-0">Event</label>
                  <input type="text" required value={eventName} onChange={(e) => setEventName(e.target.value)} className="w-full text-right text-[16px] font-medium bg-transparent focus:outline-none" placeholder="e.g. Aarav & Sita Wedding Reception" />
                </div>
                <div className="px-4 py-3 flex items-center justify-between gap-4">
                  <label className="text-[15px] text-neutral-500 shrink-0">Date</label>
                  <input type="date" required value={eventDate} onChange={(e) => setEventDate(e.target.value)} className="text-right text-[16px] font-medium bg-transparent focus:outline-none" />
                </div>
                <div className="px-4 py-3 flex items-center justify-between gap-4">
                  <label className="text-[15px] text-neutral-500 shrink-0">Guests</label>
                  <input type="number" min={10} max={5000} required value={guestCount} onChange={(e) => setGuestCount(Number(e.target.value))} className="w-28 text-right text-[16px] font-medium bg-transparent focus:outline-none" />
                </div>
              </div>
              <PrimaryButton type="submit" disabled={loading} className="w-full">
                {loading ? 'Creating...' : 'Create Event & Table QR'}
              </PrimaryButton>
            </form>

            {recentEvents.length > 0 && (
              <div className="space-y-2">
                <p className="text-[12px] font-semibold uppercase tracking-wider text-neutral-400 px-1">
                  Your Recent Weddings on This Device
                </p>
                <div className="rounded-[18px] bg-white dark:bg-[#1C1C1E] border border-black/[0.05] dark:border-white/[0.08] divide-y divide-black/[0.06] dark:divide-white/[0.08] overflow-hidden">
                  {recentEvents.map((rev) => (
                    <div key={rev.event.id} className="px-4 py-3 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-[15px] font-semibold">{rev.event.couple_names}</p>
                        <p className="text-[12px] text-neutral-400">{rev.event.event_date}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button type="button" onClick={() => navigate(rev.guest_url)} className="min-h-[32px] px-3 rounded-full bg-black/[0.06] dark:bg-white/[0.1] text-xs font-semibold cursor-pointer">Guest QR</button>
                        <button type="button" onClick={() => navigate(rev.owner_url)} className="min-h-[32px] px-3 rounded-full bg-[#1C1C1E] dark:bg-white text-white dark:text-[#1C1C1E] text-xs font-semibold cursor-pointer">Owner</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <GlassCard className="space-y-6" data-testid="event-created-card">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-[22px] font-bold tracking-[-0.02em]">{created.event.couple_names}</h2>
                <p className="text-[14px] text-neutral-500">Camera &amp; Table QR Ready</p>
              </div>
              <button type="button" onClick={() => setCreated(null)} className="min-h-[36px] px-3 rounded-full bg-black/[0.05] dark:bg-white/[0.1] text-[13px] font-medium flex items-center gap-1 cursor-pointer">
                <RotateCcw className="w-3.5 h-3.5" /> New
              </button>
            </div>
            {qrDataUrl && (
              <div className="flex flex-col items-center py-2">
                <img src={qrDataUrl} alt="Guest Table QR Code" className="w-44 h-44 rounded-2xl border border-black/[0.08] bg-white p-2.5" />
                <span className="text-[12px] text-neutral-400 mt-2">Scan with iPhone or Android Camera</span>
              </div>
            )}
            <div className="p-4 rounded-2xl bg-[#F2F2F7] dark:bg-[#2C2C2E] space-y-2.5">
              <div className="text-[12px] font-medium text-neutral-500">Private Owner Key Link (Save once to curate &amp; publish)</div>
              <div className="text-[12px] font-mono break-all bg-white dark:bg-black/40 p-2.5 rounded-xl select-all" data-testid="owner-url">{window.location.origin}{created.owner_url}</div>
              <button type="button" onClick={() => { navigator.clipboard?.writeText(`${window.location.origin}${created.owner_url}`); setCopiedOwner(true); }} className="min-h-[42px] w-full rounded-xl bg-white dark:bg-[#3A3A3C] text-[14px] font-medium flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer">
                {copiedOwner ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                {copiedOwner ? 'Copied Link' : 'Copy Owner Link'}
              </button>
            </div>
            <div className="space-y-2.5">
              <PrimaryButton type="button" onClick={() => navigate(created.guest_url)} className="w-full" data-testid="open-guest-flow-btn"><Camera className="w-4 h-4" /> Open Guest QR Page</PrimaryButton>
              <PrimaryButton type="button" variant="secondary" onClick={() => navigate(created.owner_url)} className="w-full" data-testid="open-owner-dashboard-btn"><span>Open Owner Curation</span><ChevronRight className="w-4 h-4" /></PrimaryButton>
            </div>
          </GlassCard>
        )}
      </main>
    </div>
  );
};
