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
  ShieldCheck,
  Users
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
  guest_count?: number;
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

const DEFAULT_BRAND_TITLE = 'WEDCAM BETA';

function sanitizeDisplayCouple(raw?: string | null): string {
  const trimmed = (raw || '').trim();
  return trimmed || DEFAULT_BRAND_TITLE;
}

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

  const [featuredEvent, setFeaturedEvent] = useState<FeaturedWeddingEvent | null>(null);
  const [loadingFeatured, setLoadingFeatured] = useState(true);
  const [showSetupForm, setShowSetupForm] = useState(false);

  const [coupleNames, setCoupleNames] = useState(DEFAULT_BRAND_TITLE);
  const [customTitle, setCustomTitle] = useState('');
  const [eventDate, setEventDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [guestCount, setGuestCount] = useState(200);
  const [showOptions, setShowOptions] = useState(false);
  const [openDrawer, setOpenDrawer] = useState<'none' | 'pitch' | 'faq'>('none');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<CreatedEventResponse | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copiedOwner, setCopiedOwner] = useState(false);

  const effectiveEventName = customTitle.trim() || `${coupleNames.trim() || DEFAULT_BRAND_TITLE} Wedding`;

  const loadFeatured = () => {
    setLoadingFeatured(true);
    fetch('/api/events/featured')
      .then((res) =>
        res.ok
          ? (res.json() as Promise<{ event: FeaturedWeddingEvent | null }>)
          : Promise.resolve({ event: null })
      )
      .then((data) => {
        setFeaturedEvent(data.event || null);
      })
      .catch(() => {
        setFeaturedEvent(null);
      })
      .finally(() => {
        setLoadingFeatured(false);
      });
  };

  useEffect(() => {
    loadFeatured();
  }, []);

  useEffect(() => {
    if (created) {
      const fullGuestUrl = `${window.location.origin}${getCleanGuestUrl(created)}`;
      QRCode.toDataURL(fullGuestUrl, { width: 240, margin: 2 }).then(setQrDataUrl).catch(() => {});
    }
  }, [created]);

  const activateFeaturedSession = (ev: FeaturedWeddingEvent) => {
    const routeKey = ev.route_key || ev.slug || ev.id;
    setActiveEventKey(routeKey);
    const locked = getLockedDeviceIdentity();
    const existing = getStoredSession(routeKey);
    saveStoredSession({
      eventId: routeKey,
      token: ev.guest_token,
      displayName: locked?.displayName || existing?.displayName || '',
      sessionId: locked?.deviceId || existing?.sessionId || '',
      consentFace: existing?.consentFace || false
    });
  };

  const handleOpenActiveCamera = () => {
    if (!featuredEvent) {
      navigate('/join');
      return;
    }
    activateFeaturedSession(featuredEvent);
    const locked = getLockedDeviceIdentity();
    navigate(locked?.displayName ? '/camera' : '/join');
  };

  const handleOpenActiveAlbum = () => {
    if (!featuredEvent) {
      navigate('/photos');
      return;
    }
    activateFeaturedSession(featuredEvent);
    navigate('/photos');
  };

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
          couple_names: coupleNames.trim() || DEFAULT_BRAND_TITLE,
          event_date: eventDate,
          guest_count_expected: Number(guestCount),
          price_per_guest: 25,
          test_mode: true
        })
      });
      const data = (await res.json()) as CreatedEventResponse & { error?: string };
      if (!res.ok) throw new Error(data.error || 'Failed to create event');
      setCreated(data);
      setShowSetupForm(false);
      loadFeatured();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error creating event');
    } finally {
      setLoading(false);
    }
  };

  const heroTitle = sanitizeDisplayCouple(featuredEvent?.couple_names);
  const photoCount = featuredEvent?.photo_count ?? 0;
  const guestsJoined = featuredEvent?.guest_count ?? 0;
  const shouldShowSetupForm = showSetupForm || (!loadingFeatured && !featuredEvent);

  return (
    <div className="min-h-dvh flex flex-col bg-[#F5F5F7] dark:bg-[#000000] text-[#1D1D1F] dark:text-[#F5F5F7] pb-24">
      <SiteNavbar />

      <main className="flex-1 max-w-[460px] w-full mx-auto px-5 py-8 sm:py-10 flex flex-col justify-center space-y-6">
        {!created ? (
          <div className="space-y-6">
            {/* Single-Couple Luxury Hero Card */}
            {featuredEvent && !showSetupForm ? (
              <GlassCard
                data-testid="active-wedding-card"
                className="p-6 sm:p-7 space-y-6 border-[#C97A63]/20 bg-gradient-to-b from-white via-white to-[#FAF7F3] dark:from-[#1C1C1E] dark:via-[#1C1C1E] dark:to-[#141416]"
              >
                <div className="text-center space-y-3">
                  <div className="w-16 h-16 mx-auto rounded-[18px] overflow-hidden shadow-md border border-black/[0.07] dark:border-white/[0.12]">
                    <img
                      src="/icons/icon-192.png?v=2"
                      alt="WEDCAM BETA"
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="flex items-center justify-center gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/[0.05] dark:bg-white/[0.09] text-[11px] font-semibold tracking-[0.06em] uppercase text-[#6E6E73] dark:text-[#A1A1A6]">
                      {DEFAULT_BRAND_TITLE}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                        featuredEvent.gallery_state === 'published'
                          ? 'bg-[#34C759]/15 text-[#248A3D] dark:text-[#30D158]'
                          : 'bg-[#0071E3]/12 text-[#0071E3] dark:text-[#2997FF]'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          featuredEvent.gallery_state === 'published' ? 'bg-[#34C759]' : 'bg-[#0071E3]'
                        }`}
                      />
                      {featuredEvent.gallery_state === 'published'
                        ? isNe
                          ? 'लाइभ एल्बम'
                          : 'Live Album'
                        : isNe
                          ? 'संकलन हुँदैछ'
                          : 'Collecting'}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <h1 className="text-[32px] sm:text-[34px] leading-[1.06] font-bold tracking-[-0.03em]">
                      {heroTitle}
                    </h1>
                    <p className="text-[14px] text-[#6E6E73] dark:text-[#98989D] leading-relaxed">
                      {isNe
                        ? 'हरेक पाहुना फोटोग्राफर — बिना एप र बिना लगइन विवाहका पलहरू सँगाल्नुहोस्।'
                        : 'Every guest is a photographer — snap candid moments and explore the shared wedding album.'}
                    </p>
                  </div>

                  {/* Live Wedding Stats Strip */}
                  <div className="inline-flex items-center justify-center gap-3 px-3.5 py-1.5 rounded-full bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[12px] font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
                    <span className="inline-flex items-center gap-1">
                      <Images className="w-3.5 h-3.5 text-[#C97A63]" />
                      <span>
                        {isNe
                          ? `${photoCount} पल सेयर`
                          : `${photoCount} ${photoCount === 1 ? 'moment' : 'moments'} shared`}
                      </span>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-[#0071E3] dark:text-[#2997FF]" />
                      <span>
                        {isNe
                          ? `${guestsJoined} पाहुना`
                          : `${guestsJoined} ${guestsJoined === 1 ? 'guest' : 'guests'} joined`}
                      </span>
                    </span>
                  </div>
                </div>

                {/* Primary Actions: Open Camera + Open Wedding Album */}
                <div className="space-y-2.5">
                  <PrimaryButton
                    type="button"
                    variant="accent"
                    data-testid="join-active-camera-btn"
                    onClick={handleOpenActiveCamera}
                    className="w-full min-h-[50px] text-[15px]"
                  >
                    <Camera className="w-4 h-4 shrink-0" />
                    <span>{isNe ? 'क्यामेरा खोल्नुहोस्' : 'Open Camera'}</span>
                  </PrimaryButton>

                  <PrimaryButton
                    type="button"
                    variant="secondary"
                    data-testid="join-active-album-btn"
                    onClick={handleOpenActiveAlbum}
                    className="w-full min-h-[48px] text-[15px]"
                  >
                    <Images className="w-4 h-4 shrink-0" />
                    <span>{isNe ? 'विवाह एल्बम खोल्नुहोस्' : 'Open Wedding Album'}</span>
                  </PrimaryButton>
                </div>

                {/* Discreet Couple Admin Row */}
                <div className="pt-3 border-t border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between text-[12px]">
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
            ) : loadingFeatured ? (
              <GlassCard className="p-7 text-center space-y-3 animate-pulse">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-black/[0.06] dark:bg-white/[0.08]" />
                <div className="h-7 w-44 mx-auto rounded-lg bg-black/[0.06] dark:bg-white/[0.08]" />
                <div className="h-4 w-60 mx-auto rounded-lg bg-black/[0.05] dark:bg-white/[0.06]" />
              </GlassCard>
            ) : null}

            {/* First-Run / Collapsed Setup Form (ONLY shown on empty DB or explicit footer trigger) */}
            {shouldShowSetupForm && (
              <div className="space-y-5">
                <div className="text-center space-y-2 px-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#C97A63]/15 text-[#A55841] dark:text-[#E89B84] text-[11px] font-semibold tracking-[0.06em] uppercase">
                    {DEFAULT_BRAND_TITLE}
                  </span>
                  <h1 className="text-[30px] leading-[1.08] font-bold tracking-[-0.03em]">
                    {isNe ? 'आफ्नो विवाह स्टुडियो सुरु गर्नुहोस्' : 'Set Up Your Wedding Studio.'}
                  </h1>
                  <p className="text-[14px] text-[#86868B] leading-relaxed">
                    {isNe
                      ? 'निजी QR विवाह क्यामेरा सेकेन्डमै तयार गर्नुहोस् — बिना एप र बिना लगइन।'
                      : 'Launch your private single-wedding camera & album in seconds — no app store, no login.'}
                  </p>
                </div>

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
                        placeholder="e.g. WEDCAM BETA"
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
                    {loading ? 'Setting Up Studio...' : 'Create Wedding Camera & QR'}
                  </PrimaryButton>

                  {featuredEvent && (
                    <button
                      type="button"
                      onClick={() => setShowSetupForm(false)}
                      className="w-full text-center text-[12px] font-medium text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-white py-1 cursor-pointer"
                    >
                      {isNe ? '← सक्रिय विवाहमा फर्कनुहोस्' : '← Back to Active Wedding'}
                    </button>
                  )}
                </form>
              </div>
            )}

            {/* Clean Collapsible Info Drawers */}
            <div className="pt-1 space-y-3">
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
                  <span>{isNe ? 'किन जोडीहरूले मन पराउँछन्' : 'Why Couples Love It'}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform ${openDrawer === 'pitch' ? 'rotate-180' : ''}`}
                  />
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
                  <span>{isNe ? 'पाहुना गाइड र FAQ' : 'Guest Guide & FAQ'}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform ${openDrawer === 'faq' ? 'rotate-180' : ''}`}
                  />
                </button>
              </div>

              {openDrawer === 'pitch' && <HostPitchDeckCard />}
              {openDrawer === 'faq' && <GuestFaqCard />}

              <SiteFooter compact />

              {/* Subtle Collapsed Setup Trigger in Footer (keeps single-wedding home uncluttered) */}
              {featuredEvent && !showSetupForm && (
                <div className="text-center pt-0.5">
                  <button
                    type="button"
                    data-testid="toggle-setup-wedding-btn"
                    onClick={() => setShowSetupForm(true)}
                    className="text-[11px] text-[#86868B]/80 hover:text-[#1D1D1F] dark:hover:text-white transition cursor-pointer"
                  >
                    {isNe ? 'नयाँ विवाह सेटअप' : 'Setup New Wedding'}
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : (
          <GlassCard className="space-y-5 p-6" data-testid="event-created-card">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#0071E3] dark:text-[#2997FF]">
                  Ready to Share
                </span>
                <h2 className="text-[22px] font-bold tracking-[-0.02em] mt-0.5">
                  {sanitizeDisplayCouple(created.event.couple_names)}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setCreated(null)}
                className="min-h-[32px] px-3 rounded-full bg-black/[0.05] dark:bg-white/[0.1] text-[12px] font-semibold flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Done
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
