import React, { useState, useEffect, useCallback, useMemo } from 'react';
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
  Sparkles,
  Download,
  X,
  ChevronLeft,
  ChevronRight,
  Images
} from 'lucide-react';
import { GlassBar, GlassCard, PrimaryButton, StateBanner, AppleBackButton, LanguageToggle } from '../design/components';
import {
  AdminExecutiveTelemetry,
  AdminEventTelemetryItem
} from '../components/AdminExecutiveTelemetry';
import { ThumbnailStudioCard } from '../components/ThumbnailStudioCard';
import { useI18n } from '../lib/i18n';

interface AdminPhotoItem {
  id: string;
  event_id: string;
  uploader_name: string;
  moment?: string;
  status: 'pending' | 'published' | 'hidden' | 'rejected_blur' | 'deleted';
  hd_status?: 'none' | 'pending' | 'done';
  hearts?: number;
  created_at: string;
  captured_at: string;
  couple_names?: string;
}

type PhotoFilterTab = 'all' | 'pending' | 'published' | 'hidden';

export const AdminPage: React.FC = () => {
  const navigate = useNavigate();
  const { lang } = useI18n();
  const isNe = lang === 'ne';

  const [adminKey, setAdminKey] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [events, setEvents] = useState<AdminEventTelemetryItem[]>([]);
  const [photos, setPhotos] = useState<AdminPhotoItem[]>([]);
  const [photoTab, setPhotoTab] = useState<PhotoFilterTab>('all');
  const [selectedEventId, setSelectedEventId] = useState<string>('ALL');
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);
  const [publishingAll, setPublishingAll] = useState(false);
  const [busyPhotoId, setBusyPhotoId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [moments, setMoments] = useState<Array<{ moment: string; cnt: number }>>([]);
  const [totalBlessings, setTotalBlessings] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg((cur) => (cur === msg ? null : cur)), 3200);
  };

  const fetchDashboard = useCallback(async (keyToUse = '') => {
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

      // Fetch all uploaded photos after /api/admin/events has set the wc_admin_session cookie
      const photosRes = await fetch('/api/admin/photos', { headers });
      const photosData = photosRes.ok
        ? ((await photosRes.json()) as { photos?: AdminPhotoItem[] })
        : { photos: [] };

      setEvents(data.events || []);
      setMoments(data.telemetry?.moments || []);
      setTotalBlessings(data.telemetry?.total_blessings || 0);
      setPhotos(photosData.photos || []);
      setUnlocked(true);
    } catch (err) {
      if (keyToUse) setError(err instanceof Error ? err.message : 'Invalid couple passcode');
      setUnlocked(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard('');
  }, [fetchDashboard]);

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
    await fetchDashboard(adminKey);
  };

  const handlePublishAll = async () => {
    setPublishingAll(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (adminKey) headers['X-Admin-Key'] = adminKey;
      const res = await fetch('/api/admin/photos', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          action: 'publish_all',
          event_id: selectedEventId !== 'ALL' ? selectedEventId : undefined
        })
      });
      if (res.ok) {
        await fetchDashboard(adminKey);
        showToast(
          isNe
            ? 'सबै फोटोहरू सबै पाहुनाको लागि लाइभ भए!'
            : 'All photos are now live for every guest on Phone & Mac!'
        );
      }
    } finally {
      setPublishingAll(false);
    }
  };

  const handleCurateSingle = async (
    photoId: string,
    status: 'published' | 'hidden' | 'deleted'
  ) => {
    setBusyPhotoId(photoId);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (adminKey) headers['X-Admin-Key'] = adminKey;
      const res = await fetch('/api/admin/photos', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          action: 'curate',
          photo_ids: [photoId],
          status
        })
      });
      if (res.ok) {
        if (status === 'deleted') {
          setPhotos((prev) => prev.filter((p) => p.id !== photoId));
          setPreviewIndex(null);
        } else {
          setPhotos((prev) => prev.map((p) => (p.id === photoId ? { ...p, status } : p)));
        }
        await fetchDashboard(adminKey);
      }
    } finally {
      setBusyPhotoId(null);
    }
  };

  const forceDelete = async (eventId: string) => {
    const headers: Record<string, string> = {};
    if (adminKey) headers['X-Admin-Key'] = adminKey;
    await fetch(`/api/admin/events?event_id=${encodeURIComponent(eventId)}`, {
      method: 'DELETE',
      headers
    });
    await fetchDashboard(adminKey);
  };

  const handleLogout = async () => {
    await fetch('/api/admin/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'logout' })
    }).catch(() => {});
    setUnlocked(false);
    setAdminKey('');
    setEvents([]);
    setPhotos([]);
  };

  const handleCopy = (fullUrl: string) => {
    navigator.clipboard?.writeText(fullUrl).catch(() => {});
    setCopiedUrl(fullUrl);
    setTimeout(() => setCopiedUrl((c) => (c === fullUrl ? null : c)), 1800);
  };

  const scopedPhotos = useMemo(() => {
    if (selectedEventId === 'ALL') return photos;
    return photos.filter((p) => p.event_id === selectedEventId);
  }, [photos, selectedEventId]);

  const photoCounts = useMemo(() => {
    let pending = 0;
    let published = 0;
    let hidden = 0;
    for (const p of scopedPhotos) {
      if (p.status === 'pending' || p.status === 'rejected_blur') pending++;
      else if (p.status === 'published') published++;
      else if (p.status === 'hidden') hidden++;
    }
    return { all: scopedPhotos.length, pending, published, hidden };
  }, [scopedPhotos]);

  const displayedPhotos = useMemo(() => {
    if (photoTab === 'all') return scopedPhotos;
    if (photoTab === 'pending') {
      return scopedPhotos.filter((p) => p.status === 'pending' || p.status === 'rejected_blur');
    }
    return scopedPhotos.filter((p) => p.status === photoTab);
  }, [scopedPhotos, photoTab]);

  const hasUnpublishedState = useMemo(() => {
    const targetEvents =
      selectedEventId === 'ALL' ? events : events.filter((e) => e.id === selectedEventId);
    return (
      photoCounts.pending > 0 ||
      targetEvents.some((e) => e.gallery_state !== 'published' || !e.auto_publish)
    );
  }, [events, selectedEventId, photoCounts.pending]);

  const activePreviewPhoto =
    previewIndex !== null ? displayedPhotos[previewIndex] || null : null;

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
        <h1
          data-testid="couple-studio-title"
          className="font-semibold text-[15px] sm:text-[16px] tracking-[-0.015em] flex items-center gap-1.5 truncate"
        >
          <Heart className="w-4 h-4 text-[#C97A63] fill-[#C97A63] shrink-0" />
          <span className="truncate">{isNe ? 'तपाईंको विवाह स्टुडियो' : 'Your Wedding Studio'}</span>
        </h1>
        <div className="flex items-center gap-1.5 shrink-0">
          <LanguageToggle />
          {unlocked && (
            <>
              <button
                type="button"
                onClick={() => fetchDashboard(adminKey)}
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
                  ? 'पाहुनाले खिचेका सबै फोटो हेर्न, लाइभ गर्न, QR कार्ड प्रिन्ट र कभर व्यवस्थापन गर्न निजी पासकोड राख्नुहोस्।'
                  : 'Enter your private couple passcode to view every guest photo, publish your live album, and manage ceremony covers.'}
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
                if (adminKey) fetchDashboard(adminKey);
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
                    fetchDashboard(devKey);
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
            {toastMsg && (
              <div
                data-testid="couple-toast-banner"
                className="px-4 py-3 rounded-2xl bg-[#34C759]/15 border border-[#34C759]/30 text-[#1F7A36] dark:text-[#30D158] text-[13px] font-semibold flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{toastMsg}</span>
              </div>
            )}

            {/* ALL UPLOADED PHOTOS — Immediately visible to the Couple on Mac & Phone */}
            <GlassCard className="p-5 sm:p-6 space-y-4" data-testid="couple-photos-section">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#C97A63]">
                    <Images className="w-3.5 h-3.5" />
                    <span>{isNe ? 'सबै अपलोड गरिएका फोटोहरू' : 'All Uploaded Wedding Photos'}</span>
                  </div>
                  <h2 className="text-[20px] font-bold tracking-[-0.02em]">
                    {isNe
                      ? `${photoCounts.all} फोटोहरू प्राप्त भएका छन्`
                      : `${photoCounts.all} ${photoCounts.all === 1 ? 'Photo' : 'Photos'} Uploaded`}
                  </h2>
                  <p className="text-[12.5px] text-[#86868B]">
                    {isNe
                      ? 'हरेक फोनबाट अपलोड भएका फोटोहरू यहाँ तुरुन्तै देखिन्छन् — एक क्लिकमा सबै पाहुनाको लागि लाइभ गर्नुहोस्।'
                      : 'Every guest photo from every phone appears here immediately. Publish with one tap so everyone on Phone & Mac sees the full album.'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {events.length > 1 && (
                    <select
                      value={selectedEventId}
                      onChange={(e) => setSelectedEventId(e.target.value)}
                      aria-label="Filter photos by event"
                      className="min-h-[38px] px-3 rounded-full bg-[#F5F5F7] dark:bg-[#2C2C2E] border border-black/[0.08] dark:border-white/[0.1] text-[12px] font-semibold"
                    >
                      <option value="ALL">
                        {isNe ? `सबै विवाह (${photos.length})` : `All Celebrations (${photos.length})`}
                      </option>
                      {events.map((ev) => (
                        <option key={ev.id} value={ev.id}>
                          {ev.couple_names} ({ev.photo_count})
                        </option>
                      ))}
                    </select>
                  )}

                  <button
                    type="button"
                    disabled={publishingAll}
                    onClick={handlePublishAll}
                    data-testid="couple-publish-all-btn"
                    className={`min-h-[40px] px-4 rounded-full text-[12.5px] font-bold flex items-center gap-1.5 transition cursor-pointer active:scale-[0.98] disabled:opacity-50 ${
                      hasUnpublishedState
                        ? 'bg-[#34C759] hover:bg-[#2DB84E] text-white shadow-sm'
                        : 'bg-black/[0.06] dark:bg-white/[0.12] text-[#1D1D1F] dark:text-white'
                    }`}
                  >
                    <Globe className="w-4 h-4" />
                    <span>
                      {publishingAll
                        ? isNe
                          ? 'लाइभ हुँदैछ...'
                          : 'Publishing...'
                        : hasUnpublishedState
                          ? isNe
                            ? `सबै फोटो लाइभ गर्नुहोस्${photoCounts.pending > 0 ? ` (${photoCounts.pending})` : ''}`
                            : `Publish All Photos Live${photoCounts.pending > 0 ? ` (${photoCounts.pending})` : ''}`
                          : isNe
                            ? 'सबै फोटो लाइभ छन् ✓'
                            : 'All Photos Live ✓'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Filter Tabs */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                {([
                  ['all', isNe ? `सबै (${photoCounts.all})` : `All (${photoCounts.all})`],
                  ['pending', isNe ? `समीक्षामा (${photoCounts.pending})` : `Pending Review (${photoCounts.pending})`],
                  ['published', isNe ? `लाइभ (${photoCounts.published})` : `Live in Album (${photoCounts.published})`],
                  ['hidden', isNe ? `लुकाइएको (${photoCounts.hidden})` : `Hidden (${photoCounts.hidden})`]
                ] as const).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    data-testid={`couple-photos-tab-${key}`}
                    onClick={() => setPhotoTab(key)}
                    className={`min-h-[32px] px-3.5 rounded-full text-[12px] font-semibold transition cursor-pointer shrink-0 ${
                      photoTab === key
                        ? 'bg-[#1D1D1F] dark:bg-white text-white dark:text-black'
                        : 'bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[#6E6E73] dark:text-[#A1A1A6]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Live Photo Grid */}
              {displayedPhotos.length === 0 ? (
                <div className="py-10 px-4 text-center rounded-2xl bg-[#F5F5F7]/70 dark:bg-[#1C1C1E]/60 border border-dashed border-black/[0.08] dark:border-white/[0.1] space-y-1.5">
                  <p className="text-[14px] font-semibold">
                    {isNe ? 'यस सूचीमा अहिले फोटो छैन' : 'No photos in this view yet'}
                  </p>
                  <p className="text-[12px] text-[#86868B]">
                    {isNe
                      ? 'पाहुनाहरूले फोटो खिच्नासाथ यहाँ स्वतः देखिनेछन्।'
                      : 'As soon as guests snap or upload photos, they appear here automatically.'}
                  </p>
                </div>
              ) : (
                <div
                  className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3"
                  data-testid="couple-admin-photos-grid"
                >
                  {displayedPhotos.map((p, idx) => {
                    const isBusy = busyPhotoId === p.id;
                    const imgUrl = `/api/photos/${p.id}/file`;
                    const downloadUrl = `/api/photos/${p.id}/file${p.hd_status === 'done' ? '?tier=hd' : ''}`;
                    const statusBadge =
                      p.status === 'published'
                        ? { text: isNe ? 'लाइभ' : 'Live', cls: 'bg-[#34C759]/90 text-white' }
                        : p.status === 'hidden'
                          ? { text: isNe ? 'लुकेको' : 'Hidden', cls: 'bg-black/75 text-white/90' }
                          : p.status === 'rejected_blur'
                            ? { text: isNe ? 'धमिलो' : 'Blur', cls: 'bg-[#FF9500]/90 text-white' }
                            : { text: isNe ? 'पर्खाइमा' : 'Pending', cls: 'bg-[#0071E3]/90 text-white' };

                    return (
                      <div
                        key={p.id}
                        data-testid={`couple-photo-card-${p.id}`}
                        className="rounded-2xl overflow-hidden bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-black/[0.07] dark:border-white/[0.09] flex flex-col shadow-xs"
                      >
                        <button
                          type="button"
                          onClick={() => setPreviewIndex(idx)}
                          className="relative aspect-[4/5] w-full bg-neutral-200 dark:bg-neutral-900 overflow-hidden cursor-pointer block group"
                        >
                          <img
                            src={imgUrl}
                            alt={`Uploaded by ${p.uploader_name}`}
                            loading={idx < 8 ? 'eager' : 'lazy'}
                            className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                          />
                          <span
                            className={`absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-bold backdrop-blur-xs ${statusBadge.cls}`}
                          >
                            {statusBadge.text}
                          </span>
                          {(p.hearts || 0) > 0 && (
                            <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-black/60 text-white text-[10px] font-bold inline-flex items-center gap-0.5 backdrop-blur-xs">
                              <Heart className="w-2.5 h-2.5 fill-rose-500 text-rose-500" />
                              {p.hearts}
                            </span>
                          )}
                          <div className="absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-black/75 via-black/30 to-transparent text-left text-white">
                            <p className="text-[11.5px] font-semibold truncate">{p.uploader_name}</p>
                            <p className="text-[10px] text-white/75 truncate">
                              {p.moment || 'Reception'}
                            </p>
                          </div>
                        </button>

                        <div className="p-2 flex items-center justify-between gap-1 bg-white dark:bg-[#18181B]">
                          {p.status !== 'published' ? (
                            <button
                              type="button"
                              disabled={isBusy}
                              data-testid={`couple-approve-photo-${p.id}`}
                              onClick={() => handleCurateSingle(p.id, 'published')}
                              className="flex-1 min-h-[30px] px-2 rounded-lg bg-[#34C759]/15 hover:bg-[#34C759] text-[#1F7A36] dark:text-[#30D158] hover:text-white text-[11px] font-bold flex items-center justify-center gap-1 transition cursor-pointer"
                              title="Publish Live"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>{isNe ? 'लाइभ' : 'Publish'}</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={isBusy}
                              data-testid={`couple-hide-photo-${p.id}`}
                              onClick={() => handleCurateSingle(p.id, 'hidden')}
                              className="flex-1 min-h-[30px] px-2 rounded-lg bg-black/[0.05] dark:bg-white/[0.08] hover:bg-[#FF9500]/20 text-[#6E6E73] dark:text-[#A1A1A6] text-[11px] font-semibold flex items-center justify-center gap-1 transition cursor-pointer"
                              title="Hide from public album"
                            >
                              <EyeOff className="w-3.5 h-3.5" />
                              <span>{isNe ? 'लुकाउनु' : 'Hide'}</span>
                            </button>
                          )}

                          <a
                            href={downloadUrl}
                            download={`wedding-${p.id.slice(0, 8)}.jpg`}
                            className="w-8 h-[30px] rounded-lg bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.1] text-[#1D1D1F] dark:text-white flex items-center justify-center transition"
                            title="Download Photo"
                            aria-label="Download photo"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </a>

                          <button
                            type="button"
                            disabled={isBusy}
                            data-testid={`couple-delete-photo-${p.id}`}
                            onClick={() => handleCurateSingle(p.id, 'deleted')}
                            className="w-8 h-[30px] rounded-lg bg-[#FF3B30]/10 hover:bg-[#FF3B30] text-[#D70015] dark:text-[#FF453A] hover:text-white flex items-center justify-center transition cursor-pointer"
                            title="Delete Photo"
                            aria-label="Delete photo"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </GlassCard>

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
                              className="min-h-[34px] px-3.5 rounded-xl bg-[#F5F5F7] dark:bg-[#2C2C2E] hover:bg-black/[0.08] text-[12px] font-semibold flex items-center gap-1 cursor-pointer"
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

      {/* Fullscreen Photo Preview Modal inside Couple Studio */}
      {activePreviewPhoto && previewIndex !== null && (
        <div
          className="fixed inset-0 z-50 bg-black/95 backdrop-blur-xl text-white flex flex-col justify-between p-4"
          data-testid="couple-photo-lightbox"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-semibold text-sm truncate">{activePreviewPhoto.uploader_name}</p>
              <p className="text-xs text-white/60">
                {activePreviewPhoto.moment || 'Reception'} • {previewIndex + 1} / {displayedPhotos.length}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {activePreviewPhoto.status !== 'published' ? (
                <button
                  type="button"
                  onClick={() => handleCurateSingle(activePreviewPhoto.id, 'published')}
                  className="min-h-[36px] px-3.5 rounded-full bg-[#34C759] text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" /> {isNe ? 'लाइभ गर्नुहोस्' : 'Publish'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleCurateSingle(activePreviewPhoto.id, 'hidden')}
                  className="min-h-[36px] px-3.5 rounded-full bg-white/15 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <EyeOff className="w-3.5 h-3.5" /> {isNe ? 'लुकाउनुहोस्' : 'Hide'}
                </button>
              )}
              <a
                href={`/api/photos/${activePreviewPhoto.id}/file${activePreviewPhoto.hd_status === 'done' ? '?tier=hd' : ''}`}
                download={`wedding-${activePreviewPhoto.id.slice(0, 8)}.jpg`}
                className="min-h-[36px] px-3.5 rounded-full bg-white text-black text-xs font-semibold flex items-center gap-1 no-underline"
              >
                <Download className="w-3.5 h-3.5" /> {isNe ? 'डाउनलोड' : 'Download'}
              </a>
              <button
                type="button"
                onClick={() => handleCurateSingle(activePreviewPhoto.id, 'deleted')}
                className="w-9 h-9 rounded-full bg-[#FF3B30]/20 hover:bg-[#FF3B30] text-white flex items-center justify-center cursor-pointer"
                aria-label="Delete photo"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setPreviewIndex(null)}
                className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
                aria-label="Close preview"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="relative flex-1 flex items-center justify-center my-4 overflow-hidden">
            {previewIndex > 0 && (
              <button
                type="button"
                onClick={() => setPreviewIndex(previewIndex - 1)}
                className="absolute left-2 z-10 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
                aria-label="Previous photo"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}
            <img
              src={`/api/photos/${activePreviewPhoto.id}/file`}
              alt={`Photo by ${activePreviewPhoto.uploader_name}`}
              className="max-h-[78dvh] max-w-full object-contain rounded-2xl"
            />
            {previewIndex < displayedPhotos.length - 1 && (
              <button
                type="button"
                onClick={() => setPreviewIndex(previewIndex + 1)}
                className="absolute right-2 z-10 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
                aria-label="Next photo"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            )}
          </div>
          <div className="text-center text-xs text-white/50">
            {activePreviewPhoto.couple_names || ''}
          </div>
        </div>
      )}
    </div>
  );
};
