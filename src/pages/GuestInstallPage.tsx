import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, Download, ChevronRight, Volume2, Square, FolderPlus, Lock, Share2 } from 'lucide-react';
import { GlassBar, GlassCard, PrimaryButton, LanguageToggle, StateBanner, AppleBackButton } from '../design/components';
import { useI18n } from '../lib/i18n';
import { AddToHomeBanner, AddToHomePopup } from '../components/AddToHomePopup';
import { ELDER_KINSHIP_CHIPS, speakVoiceGuide, stopVoiceGuide } from '../lib/elderHelper';
import { importGalleryFilesToQueue } from '../lib/cameraCapture';
import {
  absorbUrlTokens,
  getLockedDeviceIdentity,
  getShortDeviceTag,
  getStoredSession,
  lockDeviceIdentity,
  LockedDeviceIdentity,
  saveStoredSession,
  updateManifestLink,
  isStandaloneMode
} from '../lib/session';
import { useResolvedEventId } from '../lib/useResolvedEventId';
import { usePwaInstall, openIosShareSheet } from '../lib/pwaInstall';
import { prewarmCameraIfAlreadyPermitted, prewarmCameraStream } from '../lib/cameraPrewarm';
import { isHandheldDevice } from '../lib/deviceDetect';
import { preloadGalleryPage } from '../App';

export const GuestInstallPage: React.FC = () => {
  const { eventId, isVanityRoute, resolving } = useResolvedEventId();
  const navigate = useNavigate();
  const cameraPath = isVanityRoute ? '/camera' : `/w/${eventId}/camera`;
  const albumPath = isVanityRoute ? '/photos' : `/w/${eventId}/album`;
  const { lang, t } = useI18n();
  const quickGalleryInputRef = useRef<HTMLInputElement | null>(null);
  const { canOneClickInstall, isInstalled, triggerInstall } = usePwaInstall();

  const [eventInfo, setEventInfo] = useState<{
    id: string;
    name: string;
    couple_names: string;
    gallery_state: 'collecting' | 'published';
  } | null>(null);
  const [liveStats, setLiveStats] = useState<{ active_guests: number; total_photos: number } | null>(null);
  const [lockedProfile, setLockedProfile] = useState<LockedDeviceIdentity | null>(() => getLockedDeviceIdentity());
  const [guestName, setGuestName] = useState(() => getLockedDeviceIdentity()?.displayName || '');
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingQuick, setUploadingQuick] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showAddHomePopup, setShowAddHomePopup] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [voiceState, setVoiceState] = useState<'idle' | 'loading' | 'playing'>('idle');

  useEffect(() => {
    return () => stopVoiceGuide();
  }, [lang]);

  // Silently pre-warm camera hardware if already permitted + preload gallery chunk in idle time
  useEffect(() => {
    if (isHandheldDevice()) {
      void prewarmCameraIfAlreadyPermitted('environment');
    }
    const idleId = window.setTimeout(() => preloadGalleryPage(), 900);
    return () => window.clearTimeout(idleId);
  }, []);

  const handleToggleVoice = async () => {
    if (voiceState !== 'idle') {
      stopVoiceGuide();
      setVoiceState('idle');
      return;
    }
    setVoiceState('loading');
    const mode = await speakVoiceGuide(lang, () => setVoiceState('idle'), 'guide');
    if (mode === 'unavailable') setVoiceState('idle');
    else setVoiceState('playing');
  };

  useEffect(() => {
    if (resolving) return;
    if (!eventId) {
      setLoading(false);
      setError('No active wedding found yet');
      return;
    }
    const { token: urlOrStoredToken, restoredName, lockedProfile: locked } = absorbUrlTokens(eventId);
    setToken(urlOrStoredToken);
    if (locked) {
      setLockedProfile(locked);
      setGuestName(locked.displayName);
    } else if (restoredName) {
      setGuestName(restoredName);
    }
    updateManifestLink(eventId, urlOrStoredToken);
    if (isStandaloneMode() && (locked?.displayName || restoredName)) {
      navigate(cameraPath, { replace: true });
      return;
    }

    fetch(`/api/events/${eventId}${urlOrStoredToken ? `?t=${encodeURIComponent(urlOrStoredToken)}` : ''}`)
      .then(async (res) => {
        const data = (await res.json()) as {
          error?: string;
          event: { id: string; name: string; couple_names: string; gallery_state: 'collecting' | 'published' };
          stats?: { active_guests: number; total_photos: number };
          locked_device?: { device_id: string; display_name: string } | null;
          session?: { token?: string; name?: string };
        };
        if (!res.ok) throw new Error(data.error || 'Could not load wedding event');
        setEventInfo(data.event);
        if (data.stats) setLiveStats(data.stats);
        // Restore permanent lock from HttpOnly server cookie if localStorage/cache was cleared
        if (!locked && data.locked_device?.display_name) {
          const restored = lockDeviceIdentity(data.locked_device.display_name, data.locked_device.device_id);
          setLockedProfile(restored);
          setGuestName(restored.displayName);
        }
        try {
          localStorage.setItem(
            `wc_event_meta_${eventId}`,
            JSON.stringify({ event: data.event, stats: data.stats || null })
          );
        } catch {
          /* ignore quota */
        }
        // Set iOS Home Screen icon title to the couple's actual name!
        const metaTitle = document.querySelector('meta[name="apple-mobile-web-app-title"]');
        if (metaTitle && data.event.couple_names) {
          metaTitle.setAttribute('content', data.event.couple_names.slice(0, 24));
        }
        if (data.session?.token) {
          setToken(data.session.token);
          updateManifestLink(eventId, data.session.token);
        }
        if (!locked && data.session?.name && !restoredName) {
          setGuestName(data.session.name);
        }
      })
      .catch((err) => {
        // Offline resilience: hydrate from local cache so Home Screen launches work 100% offline!
        try {
          const cachedRaw = localStorage.getItem(`wc_event_meta_${eventId}`);
          if (cachedRaw) {
            const cached = JSON.parse(cachedRaw) as {
              event?: { id: string; name: string; couple_names: string; gallery_state: 'collecting' | 'published' };
              stats?: { active_guests: number; total_photos: number } | null;
            };
            if (cached.event) {
              setEventInfo(cached.event);
              if (cached.stats) setLiveStats(cached.stats);
              return;
            }
          }
        } catch {
          /* ignore */
        }
        if (!navigator.onLine && (urlOrStoredToken || locked)) {
          setEventInfo({
            id: eventId,
            name: 'WEDCAM BETA',
            couple_names: 'WEDCAM BETA',
            gallery_state: 'collecting'
          });
          return;
        }
        setError(err instanceof Error ? err.message : 'Failed to load event');
      })
      .finally(() => setLoading(false));
  }, [eventId, resolving, cameraPath, navigate]);

  const syncSessionInBackground = (
    effectiveName: string,
    activeToken: string,
    consentFace: boolean,
    deviceId: string
  ) => {
    if (!activeToken) return;
    fetch(`/api/events/${eventId}/session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        display_name: effectiveName,
        token: activeToken,
        consent_face: consentFace,
        device_id: deviceId
      })
    })
      .then(async (res) => {
        if (!res.ok) return;
        const data = (await res.json()) as {
          install_token: string;
          display_name: string;
          session_id: string;
          consent_face: boolean;
        };
        saveStoredSession({
          eventId,
          token: data.install_token,
          displayName: data.display_name,
          sessionId: data.session_id,
          consentFace: data.consent_face
        });
        setToken(data.install_token);
        updateManifestLink(eventId, data.install_token);
      })
      .catch(() => {
        /* keep local session if offline */
      });
  };

  const handleSaveNameAndProceed = async (goDirectToCamera: boolean, nameOverride?: string) => {
    const rawName = (nameOverride ?? guestName).trim() || (lang === 'ne' ? 'पाहुना' : 'Wedding Guest');
    // Permanently lock device identity (immutable once set!)
    const locked = lockDeviceIdentity(rawName);
    setLockedProfile(locked);
    setGuestName(locked.displayName);

    const existing = getStoredSession(eventId);
    const activeToken = token || existing?.token || '';

    // Save local session immediately so navigation & Add-to-Home open in 0ms!
    saveStoredSession({
      eventId,
      token: activeToken,
      displayName: locked.displayName,
      sessionId: existing?.sessionId && existing.sessionId !== 'local' ? existing.sessionId : locked.deviceId,
      consentFace: existing?.consentFace || false
    });
    syncSessionInBackground(locked.displayName, activeToken, existing?.consentFace || false, locked.deviceId);

    if (goDirectToCamera) {
      if (isHandheldDevice()) prewarmCameraStream('environment');
      navigate(cameraPath);
      return;
    }

    // Direct 1-click native Add to Home Screen if browser supports beforeinstallprompt (Chrome/Android/Edge)
    if (canOneClickInstall) {
      const outcome = await triggerInstall();
      if (outcome !== 'unavailable') return;
    }

    // On Safari / iOS: open ultra-fast visual Add-to-Home popup in 0ms (manifest already updating in background)
    openIosShareSheet();
    setSaving(false);
    setShowAddHomePopup(true);
    void speakVoiceGuide(lang, undefined, 'addhome');
  };

  const handleDirectGalleryUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadingQuick(true);
    const effectiveName = guestName.trim() || (lang === 'ne' ? 'परिवार र साथीभाइ' : 'Family & Friends');
    await handleSaveNameAndProceed(false, effectiveName);
    await importGalleryFilesToQueue(eventId, effectiveName, files, async () => {});
    setUploadingQuick(false);
    navigate(albumPath);
  };

  const handleInviteTable = async () => {
    const activeToken = token || getStoredSession(eventId)?.token || '';
    const shareUrl = isVanityRoute
      ? `${window.location.origin}/join`
      : `${window.location.origin}/w/${eventId}${activeToken ? `?t=${encodeURIComponent(activeToken)}` : ''}`;
    const rawCouple = eventInfo?.couple_names?.trim() || '';
    const couple = rawCouple || 'WEDCAM BETA';
    const text =
      lang === 'ne'
        ? `📸 ${couple} को विवाह क्यामेरामा जोडिनुहोस्! एप डाउनलोड पर्दैन — सिधै फोटो र ४-स्ट्रिप बुथ खिच्नुहोस्:`
        : `📸 Snap candid photos & 4-Strip Photo Booth shots at ${couple}'s wedding — no app or login needed!`;
    if (navigator.share) {
      try {
        await navigator.share({ title: `${couple} Wedding Camera`, text, url: shareUrl });
        return;
      } catch {
        // User cancelled or share failed; fall through to WhatsApp
      }
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(`${text} ${shareUrl}`)}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="min-h-dvh flex flex-col bg-[#F5F5F7] dark:bg-[#000000] text-[#1D1D1F] dark:text-[#F5F5F7] pb-24">
      <GlassBar className="px-4 py-2.5 flex items-center justify-between sticky top-0 z-20">
        <AppleBackButton to="/" label="Home" />
        <span className="font-semibold text-[15px] tracking-[-0.01em] truncate max-w-[160px]">
          {eventInfo?.couple_names?.trim() || 'WEDCAM BETA'}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleToggleVoice}
            data-testid="voice-guide-btn"
            className={`min-h-[32px] px-2.5 rounded-full text-[12px] font-semibold flex items-center gap-1 cursor-pointer transition ${
              voiceState === 'playing'
                ? 'bg-[#0071E3] text-white'
                : 'bg-[#0071E3]/12 text-[#0071E3] dark:text-[#2997FF]'
            }`}
          >
            {voiceState === 'playing' ? (
              <Square className="w-3 h-3 fill-current" />
            ) : (
              <Volume2 className={`w-3.5 h-3.5 ${voiceState === 'loading' ? 'animate-pulse' : ''}`} />
            )}
            <span>
              {voiceState === 'loading'
                ? '...'
                : voiceState === 'playing'
                  ? lang === 'ne'
                    ? 'रोक्नुहोस्'
                    : 'Stop'
                  : lang === 'ne'
                    ? 'सुन्नुहोस्'
                    : 'Listen'}
            </span>
          </button>
          <LanguageToggle />
        </div>
      </GlassBar>

      <main className="flex-1 max-w-[420px] w-full mx-auto px-5 py-8 flex flex-col justify-center">
        {loading ? (
          <StateBanner type="loading" title="Loading..." />
        ) : error ? (
          <StateBanner type="error" title="Could not open event" subtitle={error} />
        ) : (
          <GlassCard className="space-y-6 p-6">
            <div className="text-center space-y-2">
              <div className="w-[72px] h-[72px] mx-auto rounded-[20px] overflow-hidden shadow-md border border-black/[0.08] dark:border-white/[0.12]">
                <img src="/icons/icon-192.png?v=2" alt="WedCam App Icon" className="w-full h-full object-cover" />
              </div>

              {/* Live Social Proof Pill (Herd Effect: drives higher guest activation!) */}
              {liveStats && (
                <div className="pt-1 flex justify-center">
                  <span
                    data-testid="live-social-proof-pill"
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 text-[11px] font-semibold"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    {liveStats.total_photos > 0
                      ? lang === 'ne'
                        ? `${Math.max(1, liveStats.active_guests)} पाहुना · ${liveStats.total_photos} फोटो लाइभ`
                        : `${Math.max(1, liveStats.active_guests)} ${liveStats.active_guests === 1 ? 'guest' : 'guests'} · ${liveStats.total_photos} ${liveStats.total_photos === 1 ? 'photo' : 'photos'} live`
                      : lang === 'ne'
                        ? 'आजको पहिलो फोटोग्राफर बन्नुहोस् ✨'
                        : 'Be the first photographer tonight ✨'}
                  </span>
                </div>
              )}

              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0071E3] dark:text-[#2997FF] pt-0.5">
                {eventInfo?.name?.trim() || 'WEDCAM BETA'}
              </p>
              <h1 className="text-[23px] font-bold tracking-[-0.02em]" data-testid="install-title">
                {t('installTitle')}
              </h1>
              <p className="text-[13px] text-[#86868B]">
                {lockedProfile
                  ? lang === 'ne'
                    ? 'यो डिभाइसमा तपाईंको नाम सुरक्षित रूपमा लक भएको छ'
                    : 'Your identity is permanently locked to this device'
                  : lang === 'ne'
                    ? 'नाम लेख्नुहोस् वा समूह छानी फोटो खिच्नुहोस्'
                    : 'Enter your name or tap a group — zero login'}
              </p>
            </div>

            {/* Name Input (or Permanently Locked Device Identity Card) */}
            <div className="space-y-2.5">
              {lockedProfile ? (
                <div
                  data-testid="device-locked-badge"
                  className="rounded-[16px] bg-[#F5F5F7] dark:bg-[#2C2C2E] border border-emerald-500/30 px-4 py-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-8 h-8 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                      <Lock className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <input
                        id="guest-name-input"
                        data-testid="guest-name-input"
                        type="text"
                        value={lockedProfile.displayName}
                        readOnly
                        aria-readonly="true"
                        className="w-full bg-transparent text-[15px] font-bold text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none truncate cursor-default"
                      />
                      <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                        {lang === 'ne' ? 'डिभाइस लक' : 'Locked to device'} · ID {getShortDeviceTag(lockedProfile.deviceId)}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <input
                    id="guest-name-input"
                    data-testid="guest-name-input"
                    type="text"
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder={t('yourNamePlaceholder')}
                    className="w-full min-h-[48px] px-4 rounded-[14px] bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[15px] focus:outline-none focus:ring-2 focus:ring-[#0071E3]"
                  />
                  <div
                    className="flex flex-wrap justify-center gap-1.5"
                    data-testid="elder-kinship-chips"
                  >
                    {ELDER_KINSHIP_CHIPS.map((chip) => {
                      const chipVal = lang === 'ne' ? chip.valueNe : chip.valueEn;
                      const active = guestName === chipVal;
                      return (
                        <button
                          key={chip.id}
                          type="button"
                          data-testid={`kinship-chip-${chip.id}`}
                          onClick={() => setGuestName(chipVal)}
                          className={`min-h-[34px] px-3 rounded-full text-[12px] font-semibold flex items-center gap-1 transition cursor-pointer ${
                            active
                              ? 'bg-[#0071E3] text-white shadow-xs'
                              : 'bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[#6E6E73] dark:text-[#A1A1A6]'
                          }`}
                        >
                          <span>{chip.emoji}</span>
                          <span>{lang === 'ne' ? chip.ne : chip.en}</span>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>

            {/* Clean Primary Actions: Instant Start Camera + Direct 1-Click Add to Home Screen */}
            <div className="space-y-2.5">
              <PrimaryButton
                type="button"
                variant="accent"
                disabled={saving}
                onPointerDown={() => {
                  if (isHandheldDevice()) prewarmCameraStream('environment');
                }}
                onClick={() => handleSaveNameAndProceed(true)}
                className="w-full"
                data-testid={showAddHomePopup ? 'continue-camera-btn-bg' : 'continue-camera-btn'}
              >
                <Camera className="w-5 h-5" />
                <span>{lang === 'ne' ? 'फोटो खिच्न सुरु गर्नुहोस्' : 'Start Taking Photos'}</span>
              </PrimaryButton>
              <p className="text-center text-[11px] text-[#86868B] font-medium">
                {lang === 'ne'
                  ? '✓ एप डाउनलोड पर्दैन · ✓ लगइन पर्दैन · २ सेकेन्डमा सुरु'
                  : '✓ No app store · ✓ No login · Starts in 2 seconds'}
              </p>

              {!isInstalled && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSaveNameAndProceed(false)}
                  data-testid="install-app-btn"
                  className="w-full min-h-[48px] px-4 rounded-[14px] bg-[#1C1C1E] dark:bg-white text-white dark:text-[#1C1C1E] font-semibold text-[14px] flex items-center justify-center gap-2 shadow-xs hover:opacity-95 active:scale-[0.99] transition cursor-pointer"
                >
                  <img src="/icons/icon-192.png?v=2" alt="" className="w-5 h-5 rounded-[6px] shrink-0" />
                  <Download className="w-4 h-4 shrink-0" />
                  <span>
                    {canOneClickInstall
                      ? lang === 'ne'
                        ? '१-ट्यापमा होम स्क्रिनमा राख्नुहोस्'
                        : 'Add to Home Screen (1-Click)'
                      : lang === 'ne'
                        ? 'होम स्क्रिनमा राख्नुहोस्'
                        : 'Add to Home Screen'}
                  </span>
                </button>
              )}

              <input
                ref={quickGalleryInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => handleDirectGalleryUpload(e.target.files)}
              />

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={uploadingQuick}
                  onClick={() => quickGalleryInputRef.current?.click()}
                  data-testid="quick-auntie-upload-btn"
                  className="min-h-[42px] px-3 rounded-[14px] bg-[#34C759]/15 hover:bg-[#34C759]/25 text-[#248A3D] dark:text-[#30D158] font-semibold text-[13px] flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <FolderPlus className="w-4 h-4 shrink-0" />
                  <span className="truncate">
                    {uploadingQuick
                      ? lang === 'ne'
                        ? 'पठाउँदै...'
                        : 'Sending...'
                      : lang === 'ne'
                        ? 'ग्यालरीबाट'
                        : 'From Photos'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => navigate(albumPath)}
                  className="min-h-[42px] px-3 rounded-[14px] bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.09] text-[13px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] flex items-center justify-center gap-1 cursor-pointer transition"
                  data-testid="view-gallery-link"
                >
                  <span className="truncate">{t('mainGallery')}</span>
                  <ChevronRight className="w-4 h-4 shrink-0" />
                </button>
              </div>

              {/* Viral Table Multiplier: 1 guest shares with their whole wedding table! */}
              <button
                type="button"
                onClick={() => void handleInviteTable()}
                data-testid="invite-table-btn"
                className="w-full min-h-[40px] px-3 rounded-[14px] border border-dashed border-[#25D366]/45 bg-[#25D366]/8 hover:bg-[#25D366]/14 text-[#15803D] dark:text-[#4ADE80] text-[12.5px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition"
              >
                <Share2 className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {lang === 'ne'
                    ? 'टेबलका साथी र परिवारलाई लिंक पठाउनुहोस्'
                    : 'Share Camera Link with Your Table'}
                </span>
              </button>
            </div>
          </GlassCard>
        )}

        <footer className="pt-5 text-center">
          <button
            type="button"
            onClick={() => navigate('/couple')}
            data-testid="footer-couple-admin-link"
            className="text-[12px] font-medium text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-white transition cursor-pointer"
          >
            {lang === 'ne' ? 'जोडी एडमिन' : 'Couple Admin'}
          </button>
        </footer>
      </main>

      {/* Non-blocking Floating Add-to-Home Prompt Bar */}
      {!loading && !error && !isStandaloneMode() && !bannerDismissed && !showAddHomePopup && (
        <AddToHomeBanner
          onOpenPopup={() => handleSaveNameAndProceed(false)}
          onDismiss={() => setBannerDismissed(true)}
        />
      )}

      {/* Full Add-to-Home Popup with Floating Arrow Animation & Nepali Voice */}
      {showAddHomePopup && (
        <AddToHomePopup
          coupleNames={eventInfo?.couple_names?.trim() || 'WEDCAM BETA'}
          onClose={() => {
            stopVoiceGuide();
            setShowAddHomePopup(false);
          }}
          onStartPhotos={() => {
            stopVoiceGuide();
            setShowAddHomePopup(false);
            navigate(cameraPath);
          }}
        />
      )}
    </div>
  );
};
