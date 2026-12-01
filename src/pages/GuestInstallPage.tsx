import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Camera, Download, ChevronRight, Volume2, Square, FolderPlus, HelpCircle, ChevronDown } from 'lucide-react';
import { GlassBar, GlassCard, PrimaryButton, LanguageToggle, StateBanner, AppleBackButton } from '../design/components';
import { useI18n } from '../lib/i18n';
import { IosInstallGuideCard } from '../components/IosInstallGuideCard';
import { GuestFaqCard } from '../components/GuestFaqCard';
import { ELDER_KINSHIP_CHIPS, speakVoiceGuide, stopVoiceGuide } from '../lib/elderHelper';
import { importGalleryFilesToQueue } from '../lib/cameraCapture';
import {
  absorbUrlTokens,
  getStoredSession,
  saveStoredSession,
  updateManifestLink,
  isStandaloneMode
} from '../lib/session';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export const GuestInstallPage: React.FC = () => {
  const { eventId = '' } = useParams<{ eventId: string }>();
  const navigate = useNavigate();
  const { lang, t } = useI18n();
  const quickGalleryInputRef = useRef<HTMLInputElement | null>(null);

  const [eventInfo, setEventInfo] = useState<{
    id: string;
    name: string;
    couple_names: string;
    gallery_state: 'collecting' | 'published';
  } | null>(null);
  const [guestName, setGuestName] = useState('');
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingQuick, setUploadingQuick] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showIosGuide, setShowIosGuide] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [sessionReady, setSessionReady] = useState(false);
  const [voiceState, setVoiceState] = useState<'idle' | 'loading' | 'playing'>('idle');

  useEffect(() => {
    return () => stopVoiceGuide();
  }, [lang]);

  const handleToggleVoice = async () => {
    if (voiceState !== 'idle') {
      stopVoiceGuide();
      setVoiceState('idle');
      return;
    }
    setVoiceState('loading');
    const mode = await speakVoiceGuide(lang, () => setVoiceState('idle'));
    if (mode === 'unavailable') setVoiceState('idle');
    else setVoiceState('playing');
  };

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  useEffect(() => {
    if (!eventId) return;
    const { token: urlOrStoredToken, restoredName } = absorbUrlTokens(eventId);
    setToken(urlOrStoredToken);
    if (restoredName) {
      setGuestName(restoredName);
      setSessionReady(true);
    }
    updateManifestLink(eventId, urlOrStoredToken);
    if (isStandaloneMode() && restoredName) {
      navigate(`/e/${eventId}/camera`, { replace: true });
      return;
    }

    fetch(`/api/events/${eventId}${urlOrStoredToken ? `?t=${encodeURIComponent(urlOrStoredToken)}` : ''}`)
      .then(async (res) => {
        const data = (await res.json()) as {
          error?: string;
          event: { id: string; name: string; couple_names: string; gallery_state: 'collecting' | 'published' };
          session?: { token?: string; name?: string };
        };
        if (!res.ok) throw new Error(data.error || 'Could not load wedding event');
        setEventInfo(data.event);
        if (data.session?.token) {
          setToken(data.session.token);
          updateManifestLink(eventId, data.session.token);
        }
        if (data.session?.name && !restoredName) {
          setGuestName(data.session.name);
          setSessionReady(true);
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load event'))
      .finally(() => setLoading(false));
  }, [eventId, navigate]);

  const handleSaveNameAndPrepareInstall = async (goDirectToCamera: boolean, nameOverride?: string) => {
    const effectiveName = (nameOverride ?? guestName).trim() || (lang === 'ne' ? 'पाहुना' : 'Wedding Guest');
    if (!guestName.trim()) setGuestName(effectiveName);
    setSaving(true);
    try {
      const existing = getStoredSession(eventId);
      const activeToken = token || existing?.token || '';
      if (activeToken) {
        const res = await fetch(`/api/events/${eventId}/session`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            display_name: effectiveName,
            token: activeToken,
            consent_face: existing?.consentFace || false
          })
        });
        if (res.ok) {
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
        }
      } else {
        saveStoredSession({
          eventId,
          token: '',
          displayName: effectiveName,
          sessionId: existing?.sessionId || 'local',
          consentFace: false
        });
      }
      setSessionReady(true);
      if (goDirectToCamera) navigate(`/e/${eventId}/camera`);
      else if (deferredPrompt) await deferredPrompt.prompt();
      else setShowIosGuide(true);
    } finally {
      setSaving(false);
    }
  };

  const handleDirectGalleryUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadingQuick(true);
    const effectiveName = guestName.trim() || (lang === 'ne' ? 'आन्टी र परिवार' : 'Family Guest');
    await handleSaveNameAndPrepareInstall(false, effectiveName);
    await importGalleryFilesToQueue(eventId, effectiveName, files, async () => {});
    setUploadingQuick(false);
    navigate(`/e/${eventId}/gallery`);
  };

  return (
    <div className="min-h-dvh flex flex-col bg-[#F5F5F7] dark:bg-[#000000] text-[#1D1D1F] dark:text-[#F5F5F7]">
      <GlassBar className="px-4 py-2.5 flex items-center justify-between sticky top-0 z-20">
        <AppleBackButton to="/" label="Home" />
        <span className="font-semibold text-[15px] tracking-[-0.01em] truncate max-w-[160px]">
          {eventInfo ? eventInfo.couple_names : t('appName')}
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
            title="Listen to audio instructions"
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

      <main className="flex-1 max-w-[420px] w-full mx-auto px-5 py-8 flex flex-col justify-center space-y-5">
        {loading ? (
          <StateBanner type="loading" title="Loading..." />
        ) : error ? (
          <StateBanner type="error" title="Could not open event" subtitle={error} />
        ) : (
          <>
            <GlassCard className="space-y-5 p-6">
              <div className="text-center space-y-1.5">
                <div className="w-14 h-14 mx-auto rounded-[16px] overflow-hidden shadow-xs border border-black/[0.08]">
                  <img src="/icons/icon-512.png" alt="Wedding Camera Icon" className="w-full h-full object-cover" />
                </div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0071E3] dark:text-[#2997FF] pt-1">
                  {eventInfo?.name}
                </p>
                <h1 className="text-[22px] font-bold tracking-[-0.02em]" data-testid="install-title">
                  {t('installTitle')}
                </h1>
              </div>

              {/* Simple Name Input + Single-Row Scrollable Quick Kinship Chips */}
              <div className="space-y-2">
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
                  className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar"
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
                        className={`min-h-[32px] px-3 rounded-full text-[12px] font-semibold flex items-center gap-1 shrink-0 transition cursor-pointer ${
                          active
                            ? 'bg-[#0071E3] text-white'
                            : 'bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[#6E6E73] dark:text-[#A1A1A6]'
                        }`}
                      >
                        <span>{chip.emoji}</span>
                        <span>{lang === 'ne' ? chip.ne : chip.en}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Clean Hierarchy: 1 Primary CTA + Compact 2-Column Secondary Row */}
              <div className="space-y-2.5">
                <PrimaryButton
                  type="button"
                  variant="accent"
                  disabled={saving}
                  onClick={() => handleSaveNameAndPrepareInstall(true)}
                  className="w-full"
                  data-testid="continue-camera-btn"
                >
                  <Camera className="w-5 h-5" />
                  <span>{t('continueToCamera')}</span>
                </PrimaryButton>

                <input
                  ref={quickGalleryInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => handleDirectGalleryUpload(e.target.files)}
                />

                <div className={`grid gap-2 ${!isStandaloneMode() ? 'grid-cols-2' : 'grid-cols-1'}`}>
                  <button
                    type="button"
                    disabled={uploadingQuick}
                    onClick={() => quickGalleryInputRef.current?.click()}
                    data-testid="quick-auntie-upload-btn"
                    className="min-h-[44px] px-3 rounded-[14px] bg-[#34C759]/15 hover:bg-[#34C759]/25 text-[#248A3D] dark:text-[#30D158] font-semibold text-[13px] flex items-center justify-center gap-1.5 transition cursor-pointer"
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

                  {!isStandaloneMode() && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleSaveNameAndPrepareInstall(false)}
                      data-testid="install-app-btn"
                      className="min-h-[44px] px-3 rounded-[14px] bg-black/[0.06] dark:bg-white/[0.1] hover:bg-black/[0.1] font-semibold text-[13px] flex items-center justify-center gap-1.5 transition cursor-pointer"
                    >
                      <Download className="w-4 h-4 shrink-0" />
                      <span className="truncate">{lang === 'ne' ? 'होम स्क्रिनमा' : 'Add to Home'}</span>
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => navigate(`/e/${eventId}/gallery`)}
                  className="w-full min-h-[38px] text-[13px] font-semibold text-[#0071E3] dark:text-[#2997FF] hover:underline flex items-center justify-center gap-1 cursor-pointer pt-0.5"
                  data-testid="view-gallery-link"
                >
                  <span>{t('mainGallery')}</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </GlassCard>

            {/* Show install guide only after guest taps "Add to Home" (zero duplicate walls!) */}
            {!isStandaloneMode() && showIosGuide && (
              <IosInstallGuideCard sessionReady={sessionReady} coupleNames={eventInfo?.couple_names} />
            )}

            {/* Clean Collapsible Help Toggle */}
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => setShowHelp((s) => !s)}
                className="w-full flex items-center justify-center gap-1.5 text-[12px] font-medium text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-white py-1 cursor-pointer"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>{lang === 'ne' ? 'सहयोग र गाइड हेर्नुहोस्' : 'Need help? Device & install guide'}</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showHelp ? 'rotate-180' : ''}`} />
              </button>
              {showHelp && <GuestFaqCard />}
            </div>
          </>
        )}
      </main>
    </div>
  );
};
