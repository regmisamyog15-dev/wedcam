import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Heart,
  Eye,
  EyeOff,
  Trash2,
  CheckCircle2,
  FlaskConical,
  RefreshCw,
  ExternalLink,
  Camera,
  Tv,
  LogOut,
  Search,
  Users,
  Copy,
  Check,
  QrCode,
  Globe,
  Lock,
  Sparkles
} from 'lucide-react';
import { GlassBar, GlassCard, PrimaryButton, StateBanner, AppleBackButton, LanguageToggle } from '../design/components';
import {
  AdminExecutiveTelemetry,
  AdminEventTelemetryItem
} from '../components/AdminExecutiveTelemetry';
import { ThumbnailStudioCard } from '../components/ThumbnailStudioCard';
import { useI18n } from '../lib/i18n';

export const AdminPage: React.FC = () => {
  const navigate = useNavigate();
  const { lang } = useI18n();
  const isNe = lang === 'ne';

  const [adminKey, setAdminKey] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [events, setEvents] = useState<AdminEventTelemetryItem[]>([]);
  const [moments, setMoments] = useState<Array<{ moment: string; cnt: number }>>([]);
  const [totalBlessings, setTotalBlessings] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchEvents = useCallback(async (keyToUse = '') => {
    setLoading(true);
    setError(null);
    try {
      const headers: Record<string, string> = {};
      if (keyToUse) headers['X-Admin-Key'] = keyToUse;
      const res = await fetch('/api/admin/events', { headers });
      const data = (await res.json()) as {
        events?: AdminEventTelemetryItem[];
        telemetry?: {
          moments?: Array<{ moment: string; cnt: number }>;
          total_blessings?: number;
        };
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || 'Invalid couple passcode');
      setEvents(data.events || []);
      setMoments(data.telemetry?.moments || []);
      setTotalBlessings(data.telemetry?.total_blessings || 0);
      setUnlocked(true);
    } catch (err) {
      if (keyToUse) setError(err instanceof Error ? err.message : 'Invalid couple passcode');
      setUnlocked(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEvents('');
  }, [fetchEvents]);

  const updateEvent = async (
    eventId: string,
    patch: {
      payment_confirmed?: boolean;
      test_mode?: boolean;
      gallery_state?: 'collecting' | 'published';
      auto_publish?: boolean;
    }
  ) => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (adminKey) headers['X-Admin-Key'] = adminKey;
    await fetch('/api/admin/events', {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ event_id: eventId, ...patch })
    });
    await fetchEvents(adminKey);
  };

  const forceDelete = async (eventId: string) => {
    const headers: Record<string, string> = {};
    if (adminKey) headers['X-Admin-Key'] = adminKey;
    await fetch(`/api/admin/events?event_id=${encodeURIComponent(eventId)}`, {
      method: 'DELETE',
      headers
    });
    await fetchEvents(adminKey);
  };

  const handleLogout = async () => {
    await fetch('/api/admin/events?logout=1', { method: 'DELETE' });
    setUnlocked(false);
    setAdminKey('');
    setEvents([]);
  };

  const handleCopy = (fullUrl: string) => {
    navigator.clipboard?.writeText(fullUrl).catch(() => {});
    setCopiedUrl(fullUrl);
    setTimeout(() => setCopiedUrl((c) => (c === fullUrl ? null : c)), 1800);
  };

  const filteredEvents = events.filter(
    (e) =>
      !searchQuery.trim() ||
      e.couple_names.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (e.slug && e.slug.toLowerCase().includes(searchQuery.toLowerCase())) ||
      e.id.includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-dvh flex flex-col bg-[#F5F5F7] dark:bg-[#000000] text-[#1D1D1F] dark:text-[#F5F5F7]">
      <GlassBar className="px-4 sm:px-5 py-3 flex items-center justify-between gap-2 sticky top-0 z-20">
        <AppleBackButton to="/" label="Home" />
        <h1 className="font-semibold text-[15px] sm:text-[16px] tracking-[-0.015em] flex items-center gap-1.5 truncate">
          <Heart className="w-4 h-4 text-[#C97A63] fill-[#C97A63] shrink-0" />
          <span className="truncate">{isNe ? 'तपाईंको विवाह स्टुडियो' : 'Your Wedding Studio'}</span>
        </h1>
        <div className="flex items-center gap-1.5 shrink-0">
          <LanguageToggle />
          {unlocked && (
            <>
              <button
                type="button"
                onClick={() => fetchEvents(adminKey)}
                className="min-h-[32px] px-2.5 sm:px-3 rounded-full bg-black/[0.06] dark:bg-white/[0.12] text-[12px] font-semibold flex items-center gap-1 cursor-pointer"
                title="Refresh"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{isNe ? 'रिफ्रेस' : 'Refresh'}</span>
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="min-h-[32px] px-2.5 rounded-full bg-black/[0.06] dark:bg-white/[0.12] text-[12px] font-semibold flex items-center cursor-pointer"
                title={isNe ? 'लग आउट' : 'Sign Out'}
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>
      </GlassBar>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-5 py-6 sm:py-8 flex flex-col justify-center">
        {!unlocked ? (
          <GlassCard className="max-w-[400px] w-full mx-auto space-y-6 p-7 border border-[#C97A63]/20">
            <div className="text-center space-y-2">
              <div className="w-14 h-14 rounded-[20px] bg-gradient-to-br from-[#C97A63]/20 to-[#E5B95C]/25 text-[#C97A63] flex items-center justify-center mx-auto">
                <Sparkles className="w-6 h-6" />
              </div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#C97A63]">
                {isNe ? 'दम्पती निजी स्टुडियो' : 'Private Couple Access'}
              </p>
              <h2 className="font-serif text-[26px] font-bold tracking-[-0.02em]">
                {isNe ? 'तपाईंको विवाह स्टुडियो' : 'Your Wedding Studio'}
              </h2>
              <p className="text-[13px] text-[#86868B] leading-relaxed">
                {isNe
                  ? 'आफ्नो विवाह एल्बम, QR कार्ड, र समारोह कभरहरू व्यवस्थापन गर्न निजी पासकोड राख्नुहोस्।'
                  : 'Enter your private couple studio passcode to manage your wedding album, shareable links, QR cards, and ceremony covers.'}
              </p>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-[#FF3B30]/10 text-[#D70015] dark:text-[#FF453A] text-xs font-medium text-center">
                {error}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (adminKey) fetchEvents(adminKey);
              }}
              className="space-y-3"
            >
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={adminKey}
                  onChange={(e) => setAdminKey(e.target.value)}
                  placeholder={isNe ? 'दम्पती पासकोड' : 'Couple Studio Passcode'}
                  data-testid="admin-key-input"
                  className="w-full min-h-[48px] pl-4 pr-11 rounded-[14px] bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[15px] focus:outline-none focus:ring-2 focus:ring-[#C97A63]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-white cursor-pointer"
                  aria-label="Toggle passcode visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              <PrimaryButton
                type="submit"
                variant="accent"
                disabled={!adminKey || loading}
                className="w-full"
                data-testid="admin-unlock-btn"
              >
                {loading
                  ? isNe
                    ? 'खोल्दैछ...'
                    : 'Opening Studio...'
                  : isNe
                    ? 'स्टुडियो खोल्नुहोस्'
                    : 'Enter Wedding Studio'}
              </PrimaryButton>

              {window.location.hostname === 'localhost' && (
                <button
                  type="button"
                  onClick={() => {
                    const devKey = '676767';
                    setAdminKey(devKey);
                    fetchEvents(devKey);
                  }}
                  data-testid="admin-dev-quickfill-btn"
                  className="w-full min-h-[38px] rounded-xl text-[13px] font-medium text-[#C97A63] hover:underline cursor-pointer"
                >
                  {isNe ? 'लोकल डेभ पासकोड प्रयोग गर्नुहोस्' : 'Unlock with Local Studio Passcode'}
                </button>
              )}
            </form>
          </GlassCard>
        ) : (
          <div className="space-y-6 self-start w-full">
            {/* Couple Studio Overview & 10 GB Package Space */}
            <AdminExecutiveTelemetry
              events={events}
              moments={moments}
              totalBlessings={totalBlessings}
            />

            {/* Cover Thumbnails Studio (Ceremony + Directory Covers) */}
            <ThumbnailStudioCard ceremonyScope="global" adminKey={adminKey} showDirectoryGroup />

            {/* Wedding Events & Shareable Links */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-[18px] font-bold tracking-[-0.015em]">
                  {isNe ? 'तपाईंको विवाह एल्बमहरू' : 'Your Wedding Celebrations'}
                </h2>
                {events.length > 1 && (
                  <div className="relative w-full sm:w-72">
                    <Search className="w-4 h-4 text-[#86868B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={isNe ? 'विवाह खोज्नुहोस्...' : 'Filter by couple or slug...'}
                      className="w-full min-h-[38px] pl-9 pr-3.5 rounded-full bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.09] text-[13px] focus:outline-none focus:ring-2 focus:ring-[#C97A63]"
                    />
                  </div>
                )}
              </div>

              {filteredEvents.length === 0 ? (
                <StateBanner
                  type="empty"
                  title={isNe ? 'अहिलेसम्म विवाह एल्बम छैन' : 'No wedding albums yet'}
                />
              ) : (
                <div className="space-y-4" data-testid="admin-events-list">
                  {filteredEvents.map((ev) => {
                    const routeKey = ev.slug || ev.id;
                    const guestPct =
                      ev.guest_count_expected > 0
                        ? Math.min(100, Math.round(((ev.participants_active || 0) / ev.guest_count_expected) * 100))
                        : 0;
                    const shareItems = [
                      { label: isNe ? 'पाहुना लिङ्क' : 'Guest Invite', path: `/w/${routeKey}`, full: `${window.location.origin}${ev.guest_url}` },
                      { label: isNe ? 'क्यामेरा' : 'Camera', path: `/w/${routeKey}/camera`, full: `${window.location.origin}${ev.camera_url || `/w/${routeKey}/camera`}` },
                      { label: isNe ? 'एल्बम' : 'Album', path: `/w/${routeKey}/album`, full: `${window.location.origin}${ev.gallery_url}` },
                      { label: isNe ? 'प्रोजेक्टर' : 'Live Wall', path: `/w/${routeKey}/live`, full: `${window.location.origin}${ev.live_url}` }
                    ];

                    return (
                      <GlassCard
                        key={ev.id}
                        data-testid={`admin-event-row-${ev.id}`}
                        className="space-y-4 p-5"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div className="space-y-1.5 flex-1 min-w-[260px]">
                            <div className="flex flex-wrap items-center gap-2.5">
                              <span className="font-serif font-bold text-[20px] tracking-[-0.015em]">
                                {ev.couple_names}
                              </span>
                              <span
                                className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full uppercase tracking-wide ${
                                  ev.gallery_state === 'published'
                                    ? 'bg-[#34C759]/15 text-[#248A3D] dark:text-[#30D158]'
                                    : 'bg-black/[0.06] dark:bg-white/[0.12] text-[#86868B]'
                                }`}
                              >
                                {ev.gallery_state === 'published'
                                  ? isNe
                                    ? 'लाइभ एल्बम'
                                    : 'Album Live'
                                  : isNe
                                    ? 'निजी सङ्कलन'
                                    : 'Private Collecting'}
                              </span>
                            </div>
                            <p className="text-[13px] text-[#86868B]">
                              {ev.name} • {ev.event_date} • {isNe ? 'सुरक्षित मिति' : 'Archive Through'}:{' '}
                              {ev.expires_at.slice(0, 10)}
                            </p>
                            <div className="flex flex-wrap items-center gap-3 pt-1 text-[12px] font-medium">
                              <span className="inline-flex items-center gap-1 text-[#34C759]">
                                <Users className="w-3.5 h-3.5" /> {ev.participants_active || 0} /{' '}
                                {ev.guest_count_expected} {isNe ? 'पाहुना' : 'guests'} ({guestPct}%)
                              </span>
                              <span className="text-[#86868B]">•</span>
                              <span>
                                {ev.photo_count} {isNe ? 'फोटो' : 'Photos'} ({ev.hd_count} HD)
                              </span>
                              <span className="text-[#86868B]">•</span>
                              <span>{ev.estimated_mb} MB / 10 GB</span>
                              <span className="text-[#86868B]">•</span>
                              <span className="text-[#C97A63] font-semibold">
                                NPR {ev.total_price_npr}
                              </span>
                            </div>
                          </div>

                          {/* Couple Quick Toggles */}
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              data-testid={`toggle-live-btn-${ev.id}`}
                              onClick={() =>
                                updateEvent(ev.id, {
                                  gallery_state: ev.gallery_state === 'published' ? 'collecting' : 'published'
                                })
                              }
                              className={`min-h-[34px] px-3.5 rounded-full text-[12px] font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                                ev.gallery_state === 'published'
                                  ? 'bg-[#34C759] text-white'
                                  : 'bg-black/[0.06] dark:bg-white/[0.1] text-[#6E6E73] dark:text-[#A1A1A6]'
                              }`}
                            >
                              {ev.gallery_state === 'published' ? (
                                <Globe className="w-3.5 h-3.5" />
                              ) : (
                                <Lock className="w-3.5 h-3.5" />
                              )}
                              {ev.gallery_state === 'published'
                                ? isNe
                                  ? 'एल्बम लाइभ छ'
                                  : 'Album Live'
                                : isNe
                                  ? 'निजी मोड'
                                  : 'Private Mode'}
                            </button>

                            <button
                              type="button"
                              data-testid={`toggle-autopublish-btn-${ev.id}`}
                              onClick={() => updateEvent(ev.id, { auto_publish: !ev.auto_publish })}
                              className={`min-h-[34px] px-3.5 rounded-full text-[12px] font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                                ev.auto_publish
                                  ? 'bg-[#C97A63] text-white'
                                  : 'bg-black/[0.06] dark:bg-white/[0.1] text-[#6E6E73] dark:text-[#A1A1A6]'
                              }`}
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                              {ev.auto_publish
                                ? isNe
                                  ? 'अटो-पब्लिश अन'
                                  : 'Auto-Publish ON'
                                : isNe
                                  ? 'अटो-पब्लिश अफ'
                                  : 'Auto-Publish OFF'}
                            </button>
                          </div>
                        </div>

                        {/* Clean Short Shareable Links */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                          {shareItems.map((item) => {
                            const isCopied = copiedUrl === item.full;
                            return (
                              <div
                                key={item.path}
                                className="px-3 py-2 rounded-xl bg-[#F5F5F7] dark:bg-[#2C2C2E]/80 flex items-center justify-between gap-2"
                              >
                                <div className="min-w-0">
                                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#86868B]">
                                    {item.label}
                                  </p>
                                  <p className="text-[12px] font-mono font-semibold truncate text-[#1D1D1F] dark:text-white">
                                    {item.path}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleCopy(item.full)}
                                  className="w-7 h-7 rounded-lg bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.1] flex items-center justify-center shrink-0 cursor-pointer"
                                  title={`Copy ${item.label}`}
                                >
                                  {isCopied ? (
                                    <Check className="w-3.5 h-3.5 text-[#34C759]" />
                                  ) : (
                                    <Copy className="w-3.5 h-3.5 text-[#86868B]" />
                                  )}
                                </button>
                              </div>
                            );
                          })}
                        </div>

                        {/* Action Links + Studio Package Controls */}
                        <div className="pt-3 border-t border-black/[0.06] dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => navigate(ev.owner_url)}
                              className="min-h-[34px] px-3.5 rounded-xl bg-[#1D1D1F] dark:bg-white text-white dark:text-black text-[12px] font-semibold flex items-center gap-1.5 cursor-pointer"
                            >
                              <QrCode className="w-3.5 h-3.5" />
                              {isNe ? 'क्युआर प्रिन्ट र क्युरेशन' : 'Owner Curation & QR Kit'}
                            </button>
                            <button
                              type="button"
                              onClick={() => navigate(ev.gallery_url)}
                              className="min-h-[34px] px-3.5 rounded-xl bg-[#F5F5F7] dark:bg-[#2C2C2E] hover:bg-black/[0.08] text-[12px] font-semibold flex items-center gap-1.5 cursor-pointer"
                            >
                              <Camera className="w-3.5 h-3.5 text-[#C97A63]" />
                              {isNe ? 'पाहुना एल्बम' : 'Guest Album'}
                            </button>
                            <button
                              type="button"
                              onClick={() => navigate(ev.live_url)}
                              className="min-h-[34px] px-3.5 rounded-xl bg-[#F5F5F7] dark:bg-[#2C2C2E] hover:bg-black/[0.08] text-[12px] font-semibold flex items-center gap-1.5 cursor-pointer"
                            >
                              <Tv className="w-3.5 h-3.5 text-[#C97A63]" />
                              {isNe ? 'प्रोजेक्टर वाल' : 'Live Projector Wall'}
                            </button>
                            <button
                              type="button"
                              onClick={() => navigate(ev.guest_url)}
                              className="min-h-[34px] px-3 rounded-xl bg-[#F5F5F7] dark:bg-[#2C2C2E] hover:bg-black/[0.08] text-[12px] font-semibold flex items-center gap-1 cursor-pointer"
                            >
                              <ExternalLink className="w-3.5 h-3.5 text-[#86868B]" />
                              {isNe ? 'पाहुना पेज' : 'Guest Landing'}
                            </button>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              data-testid={`toggle-payment-btn-${ev.id}`}
                              onClick={() => updateEvent(ev.id, { payment_confirmed: !ev.payment_confirmed })}
                              className={`min-h-[32px] px-3 rounded-full text-[11px] font-semibold flex items-center gap-1 transition cursor-pointer ${
                                ev.payment_confirmed
                                  ? 'bg-[#34C759]/15 text-[#248A3D] dark:text-[#30D158]'
                                  : 'bg-black/[0.05] dark:bg-white/[0.08] text-[#86868B]'
                              }`}
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              {ev.payment_confirmed ? 'Payment Confirmed' : 'Unpaid'}
                            </button>
                            <button
                              type="button"
                              data-testid={`toggle-testmode-btn-${ev.id}`}
                              onClick={() => updateEvent(ev.id, { test_mode: !ev.test_mode })}
                              className={`min-h-[32px] px-3 rounded-full text-[11px] font-semibold flex items-center gap-1 transition cursor-pointer ${
                                ev.test_mode
                                  ? 'bg-[#0071E3]/15 text-[#0071E3] dark:text-[#2997FF]'
                                  : 'bg-black/[0.05] dark:bg-white/[0.08] text-[#86868B]'
                              }`}
                            >
                              <FlaskConical className="w-3.5 h-3.5" />
                              {ev.test_mode ? 'Preview Mode ON' : 'Preview Mode OFF'}
                            </button>
                            <button
                              type="button"
                              data-testid={`force-delete-btn-${ev.id}`}
                              onClick={() => forceDelete(ev.id)}
                              className="min-h-[32px] px-2.5 rounded-full bg-[#FF3B30]/10 hover:bg-[#FF3B30]/20 text-[#D70015] dark:text-[#FF453A] text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" /> {isNe ? 'हटाउनु' : 'Delete'}
                            </button>
                          </div>
                        </div>
                      </GlassCard>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
