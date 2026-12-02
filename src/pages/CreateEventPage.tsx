import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  Camera,
  Copy,
  Check,
  ChevronRight,
  ChevronDown,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  HelpCircle,
  Images,
  ShieldCheck
} from 'lucide-react';
import { GlassCard, PrimaryButton } from '../design/components';
import { SiteNavbar } from '../components/SiteNavbar';
import { SiteFooter } from '../components/SiteFooter';
import { WedCamConcierge } from '../components/WedCamConcierge';
import { GuestFaqCard } from '../components/GuestFaqCard';
import { HostPitchDeckCard } from '../components/HostPitchDeckCard';
import { useI18n } from '../lib/i18n';
import {
  getLockedDeviceIdentity,
  getStoredSession,
  saveStoredSession,
  setActiveEventKey
} from '../lib/session';

interface FeaturedWeddingEvent {
  id: string;
  slug: string | null;
  route_key: string;
  name: string;
  couple_names: string;
  event_date: string;
  gallery_state: 'collecting' | 'published';
  photo_count: number;
  guest_token: string;
}

interface CreatedEventResponse {
  event: {
    id: string;
    slug?: string | null;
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

function getCleanGuestUrl(item: CreatedEventResponse): string {
  if (item.guest_url?.startsWith('/w/')) return item.guest_url;
  const slugOrId = item.event.slug || item.event.id;
  return `/w/${slugOrId}?t=${encodeURIComponent(item.guest_token)}`;
}

function getCleanOwnerUrl(item: CreatedEventResponse): string {
  if (item.owner_url?.startsWith('/w/')) return item.owner_url;
  const slugOrId = item.event.slug || item.event.id;
  return `/w/${slugOrId}/manage?key=${encodeURIComponent(item.owner_key)}`;
}

export const CreateEventPage: React.FC = () => {
  const navigate = useNavigate();
  const { lang } = useI18n();
  const isNe = lang === 'ne';
  const [coupleNames, setCoupleNames] = useState('Aarav & Sita');
  const [customTitle, setCustomTitle] = useState('');
  const [eventDate, setEventDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [guestCount, setGuestCount] = useState(200);
  const [showOptions, setShowOptions] = useState(false);
  const [openDrawer, setOpenDrawer] = useState<'none' | 'pitch' | 'faq'>('none');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<CreatedEventResponse | null>(null);
  const [featuredEvent, setFeaturedEvent] = useState<FeaturedWeddingEvent | null>(null);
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

  const effectiveEventName = customTitle.trim() || `${coupleNames.trim() || 'Wedding'} Reception`;

  useEffect(() => {
    let active = true;
    fetch('/api/events/featured')
      .then((res) =>
        res.ok
          ? (res.json() as Promise<{ event: FeaturedWeddingEvent | null }>)
          : Promise.resolve({ event: null })
      )
      .then((data) => {
        if (active && data.event) {
          setFeaturedEvent(data.event);
        }
      })
      .catch(() => {
        // Non-blocking: home page works fine even when offline
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (created) {
      const fullGuestUrl = `${window.location.origin}${getCleanGuestUrl(created)}`;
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
          name: effectiveEventName,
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
      const updated = [data, ...recentEvents.filter((x) => x.event.id !== data.event.id)].slice(0, 4);
      setRecentEvents(updated);
      try {
        localStorage.setItem(RECENT_EVENTS_KEY, JSON.stringify(updated));
      } catch {
        /* ignore */
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error creating event');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh flex flex-col bg-[#F5F5F7] dark:bg-[#000000] text-[#1D1D1F] dark:text-[#F5F5F7] pb-24">
      <SiteNavbar />

      <main className="flex-1 max-w-[440px] w-full mx-auto px-5 py-8 sm:py-10 flex flex-col justify-center space-y-6">
        {!created ? (
          <div className="space-y-6">
            <div className="text-center space-y-2.5 px-2">
              <h1 className="text-[32px] leading-[1.08] font-bold tracking-[-0.03em]">
                Every Guest Is a Photographer.
              </h1>
              <p className="text-[14px] text-[#86868B] leading-relaxed">
                Create a private QR wedding camera in seconds. Guests scan on their phone — no app store, no login.
              </p>
            </div>

            {featuredEvent && (
              <GlassCard
                data-testid="active-wedding-card"
                className="p-5 space-y-4 border-[#C97A63]/25 bg-gradient-to-b from-white to-[#FAF8F5] dark:from-[#1C1C1E] dark:to-[#161618]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-0.5 min-w-0">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#C97A63]">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#34C759]" />
                      {isNe ? 'यस साइटको सक्रिय विवाह' : 'Active Wedding on This Site'}
                    </span>
                    <h2 className="text-[20px] font-bold tracking-[-0.02em] truncate">
                      {featuredEvent.couple_names}
                    </h2>
                    <p className="text-[12px] text-[#86868B]">
                      {featuredEvent.event_date} •{' '}
                      {isNe
                        ? `${featuredEvent.photo_count} पल सेयर गरियो`
                        : `${featuredEvent.photo_count} ${featuredEvent.photo_count === 1 ? 'moment' : 'moments'} shared`}
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0 ${
                      featuredEvent.gallery_state === 'published'
                        ? 'bg-[#34C759]/15 text-[#248A3D] dark:text-[#30D158]'
                        : 'bg-[#0071E3]/12 text-[#0071E3] dark:text-[#2997FF]'
                    }`}
                  >
                    {featuredEvent.gallery_state === 'published'
                      ? isNe
                        ? 'लाइभ एल्बम'
                        : 'Live Album'
                      : isNe
                        ? 'संकलन हुँदैछ'
                        : 'Collecting'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <PrimaryButton
                    type="button"
                    variant="accent"
                    data-testid="join-active-album-btn"
                    onClick={() => {
                      const key = featuredEvent.route_key;
                      const locked = getLockedDeviceIdentity();
                      const existing = getStoredSession(key);
                      setActiveEventKey(key);
                      saveStoredSession({
                        eventId: key,
                        token: featuredEvent.guest_token,
                        displayName: locked?.displayName || existing?.displayName || '',
                        sessionId: locked?.deviceId || existing?.sessionId || '',
                        consentFace: existing?.consentFace || false
                      });
                      navigate('/photos');
                    }}
                    className="w-full min-h-[44px] text-[14px]"
                  >
                    <Images className="w-4 h-4 shrink-0" />
                    <span>{isNe ? 'विवाह एल्बम खोल्नुहोस्' : 'Open Wedding Album'}</span>
                  </PrimaryButton>

                  <PrimaryButton
                    type="button"
                    variant="secondary"
                    data-testid="join-active-camera-btn"
                    onClick={() => {
                      const key = featuredEvent.route_key;
                      const locked = getLockedDeviceIdentity();
                      const existing = getStoredSession(key);
                      setActiveEventKey(key);
                      saveStoredSession({
                        eventId: key,
                        token: featuredEvent.guest_token,
                        displayName: locked?.displayName || existing?.displayName || '',
                        sessionId: locked?.deviceId || existing?.sessionId || '',
                        consentFace: existing?.consentFace || false
                      });
                      navigate(locked ? '/camera' : '/join');
                    }}
                    className="w-full min-h-[44px] text-[14px]"
                  >
                    <Camera className="w-4 h-4 shrink-0" />
                    <span>{isNe ? 'क्यामेरा खोल्नुहोस्' : 'Open Camera'}</span>
                  </PrimaryButton>
                </div>

                <div className="pt-2 border-t border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between text-[12px]">
                  <span className="text-[#86868B]">
                    {isNe ? 'बेहुला–बेहुली हुनुहुन्छ?' : 'Are you the couple?'}
                  </span>
                  <Link
                    to="/couple"
                    data-testid="active-wedding-couple-admin-link"
                    className="inline-flex items-center gap-1 font-semibold text-[#0071E3] dark:text-[#2997FF] hover:underline no-underline"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>{isNe ? 'जोडी एडमिन' : 'Couple Admin'}</span>
                  </Link>
                </div>
              </GlassCard>
            )}

            {error && (
              <div className="p-3.5 rounded-2xl bg-[#FF3B30]/10 text-[#D70015] text-sm text-center">
                {error}
              </div>
            )}

            <form onSubmit={handleCreate} className="space-y-3.5">
              <div className="apple-surface-card rounded-[20px] bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.09] divide-y divide-black/[0.06] dark:divide-white/[0.08] overflow-hidden">
                <div className="px-4 py-3.5 flex items-center justify-between gap-4">
                  <label className="text-[14px] text-[#86868B] shrink-0">Couple</label>
                  <input
                    type="text"
                    required
                    value={coupleNames}
                    onChange={(e) => setCoupleNames(e.target.value)}
                    className="w-full text-right text-[15px] font-medium bg-transparent focus:outline-none"
                    placeholder="e.g. Aarav & Sita"
                  />
                </div>
                <div className="px-4 py-3.5 flex items-center justify-between gap-4">
                  <label className="text-[14px] text-[#86868B] shrink-0">Date</label>
                  <input
                    type="date"
                    required
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="text-right text-[15px] font-medium bg-transparent focus:outline-none"
                  />
                </div>
                {showOptions && (
                  <>
                    <div className="px-4 py-3.5 flex items-center justify-between gap-4">
                      <label className="text-[14px] text-[#86868B] shrink-0">Album Title</label>
                      <input
                        type="text"
                        value={customTitle}
                        onChange={(e) => setCustomTitle(e.target.value)}
                        className="w-full text-right text-[15px] font-medium bg-transparent focus:outline-none"
                        placeholder={effectiveEventName}
                      />
                    </div>
                    <div className="px-4 py-3.5 flex items-center justify-between gap-4">
                      <label className="text-[14px] text-[#86868B] shrink-0">Guests</label>
                      <input
                        type="number"
                        min={10}
                        max={5000}
                        required
                        value={guestCount}
                        onChange={(e) => setGuestCount(Number(e.target.value))}
                        className="w-24 text-right text-[15px] font-medium bg-transparent focus:outline-none"
                      />
                    </div>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={() => setShowOptions((s) => !s)}
                className="w-full flex items-center justify-center gap-1.5 text-[12px] font-medium text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-white py-0.5 cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>{showOptions ? 'Hide extra details' : `Customize title & guests (${guestCount})`}</span>
              </button>

              <PrimaryButton type="submit" variant="accent" disabled={loading} className="w-full">
                {loading ? 'Creating Album...' : 'Create Wedding Camera & QR'}
              </PrimaryButton>
            </form>

            {recentEvents.length > 0 && (
              <div className="space-y-2 pt-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#86868B] px-1">
                  Recent Albums
                </p>
                <div className="apple-surface-card rounded-[18px] bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.09] divide-y divide-black/[0.06] dark:divide-white/[0.08] overflow-hidden">
                  {recentEvents.map((rev) => (
                    <div key={rev.event.id} className="px-4 py-2.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[14px] font-semibold truncate">{rev.event.couple_names}</p>
                        <p className="text-[11px] text-[#86868B]">{rev.event.event_date}</p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => navigate(getCleanGuestUrl(rev))}
                          className="min-h-[30px] px-3 rounded-full bg-black/[0.05] dark:bg-white/[0.1] text-[12px] font-semibold cursor-pointer"
                        >
                          Guest
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate(getCleanOwnerUrl(rev))}
                          className="min-h-[30px] px-3 rounded-full bg-[#0071E3] text-white text-[12px] font-semibold cursor-pointer"
                        >
                          Curate
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Clean Collapsible Info Drawers instead of long scrolling wall */}
            <div className="pt-2 space-y-3">
              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setOpenDrawer(openDrawer === 'pitch' ? 'none' : 'pitch')}
                  className={`min-h-[34px] px-3.5 rounded-full text-[12px] font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                    openDrawer === 'pitch'
                      ? 'bg-[#1D1D1F] dark:bg-white text-white dark:text-black'
                      : 'bg-black/[0.05] dark:bg-white/[0.09] text-[#6E6E73] dark:text-[#A1A1A6]'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Why Couples Love It</span>
                  <ChevronDown className={`w-3.5 h-3.5 transition-transform ${openDrawer === 'pitch' ? 'rotate-180' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={() => setOpenDrawer(openDrawer === 'faq' ? 'none' : 'faq')}
                  className={`min-h-[34px] px-3.5 rounded-full text-[12px] font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                    openDrawer === 'faq'
                      ? 'bg-[#1D1D1F] dark:bg-white text-white dark:text-black'
                      : 'bg-black/[0.05] dark:bg-white/[0.09] text-[#6E6E73] dark:text-[#A1A1A6]'
                  }`}
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>Guest Guide &amp; FAQ</span>
                  <ChevronDown className={`w-3.5 h-3.5 transition-transform ${openDrawer === 'faq' ? 'rotate-180' : ''}`} />
                </button>
              </div>

              {openDrawer === 'pitch' && <HostPitchDeckCard />}
              {openDrawer === 'faq' && <GuestFaqCard />}

              <SiteFooter compact />
            </div>
          </div>
        ) : (
          <GlassCard className="space-y-5 p-6" data-testid="event-created-card">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#0071E3] dark:text-[#2997FF]">
                  Ready to Share
                </span>
                <h2 className="text-[22px] font-bold tracking-[-0.02em] mt-0.5">{created.event.couple_names}</h2>
              </div>
              <button
                type="button"
                onClick={() => setCreated(null)}
                className="min-h-[32px] px-3 rounded-full bg-black/[0.05] dark:bg-white/[0.1] text-[12px] font-semibold flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> New
              </button>
            </div>
            {qrDataUrl && (
              <div className="flex flex-col items-center py-1">
                <div className="p-3 rounded-[22px] bg-white border border-black/[0.08] shadow-xs">
                  <img src={qrDataUrl} alt="Guest Table QR Code" className="w-44 h-44 rounded-xl block" />
                </div>
                <span className="text-[12px] text-[#86868B] mt-2">Guests scan on phone or tablet</span>
              </div>
            )}
            <div className="p-3.5 rounded-[16px] bg-[#F5F5F7] dark:bg-[#2C2C2E] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-semibold text-[#86868B]">Private Owner Link</span>
                <span className="text-[11px] text-[#86868B]">Save this</span>
              </div>
              <div
                className="text-[11px] font-mono break-all bg-white dark:bg-black/40 p-2 rounded-xl select-all border border-black/[0.04] dark:border-white/[0.06]"
                data-testid="owner-url"
              >
                {window.location.origin}
                {getCleanOwnerUrl(created)}
              </div>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(`${window.location.origin}${getCleanOwnerUrl(created)}`);
                  setCopiedOwner(true);
                }}
                className="min-h-[36px] w-full rounded-xl bg-white dark:bg-[#3A3A3C] text-[12px] font-semibold flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer"
              >
                {copiedOwner ? <Check className="w-3.5 h-3.5 text-[#34C759]" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedOwner ? 'Copied Link' : 'Copy Owner Link'}
              </button>
            </div>
            <div className="space-y-2">
              <PrimaryButton
                type="button"
                variant="accent"
                onClick={() => navigate(getCleanGuestUrl(created))}
                className="w-full"
                data-testid="open-guest-flow-btn"
              >
                <Camera className="w-4 h-4" /> Open Guest Entry
              </PrimaryButton>
              <PrimaryButton
                type="button"
                variant="secondary"
                onClick={() => navigate(getCleanOwnerUrl(created))}
                className="w-full"
                data-testid="open-owner-dashboard-btn"
              >
                <span>Open Owner Dashboard</span>
                <ChevronRight className="w-4 h-4" />
              </PrimaryButton>
            </div>
          </GlassCard>
        )}
      </main>

      <WedCamConcierge />
    </div>
  );
};
