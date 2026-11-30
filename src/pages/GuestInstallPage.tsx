import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Camera, Share, PlusSquare, CheckCircle2, Download, Sparkles, Image as ImageIcon } from 'lucide-react';
import { GlassBar, GlassCard, PrimaryButton, LanguageToggle, StateBanner } from '../design/components';
import { useI18n } from '../lib/i18n';
import {
  absorbUrlTokens,
  getStoredSession,
  saveStoredSession,
  updateManifestLink,
  isStandaloneMode,
  isIOSDevice
} from '../lib/session';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export const GuestInstallPage: React.FC = () => {
  const { eventId = '' } = useParams<{ eventId: string }>();
  const navigate = useNavigate();
  const { t } = useI18n();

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
  const [error, setError] = useState<string | null>(null);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showIosGuide, setShowIosGuide] = useState(false);
  const [sessionReady, setSessionReady] = useState(false);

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

    // If already running as installed standalone app and name is known, jump straight to camera
    if (isStandaloneMode() && restoredName) {
      navigate(`/e/${eventId}/camera`, { replace: true });
      return;
    }

    const fetchEvent = async () => {
      try {
        const res = await fetch(
          `/api/events/${eventId}${urlOrStoredToken ? `?t=${encodeURIComponent(urlOrStoredToken)}` : ''}`
        );
        const data = (await res.json()) as {
          error?: string;
          event: {
            id: string;
            name: string;
            couple_names: string;
            gallery_state: 'collecting' | 'published';
          };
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
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load event');
      } finally {
        setLoading(false);
      }
    };
    fetchEvent();
  }, [eventId, navigate]);

  const handleSaveNameAndPrepareInstall = async (goDirectToCamera: boolean) => {
    if (!guestName.trim()) return;
    setSaving(true);
    try {
      const existing = getStoredSession(eventId);
      const activeToken = token || existing?.token || '';
      let installToken = activeToken;

      if (activeToken) {
        const res = await fetch(`/api/events/${eventId}/session`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            display_name: guestName.trim(),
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
          installToken = data.install_token;
          saveStoredSession({
            eventId,
            token: installToken,
            displayName: data.display_name,
            sessionId: data.session_id,
            consentFace: data.consent_face
          });
          setToken(installToken);
          // Regenerate manifest link with signed install_token in start_url before Add to Home Screen!
          updateManifestLink(eventId, installToken);
        }
      } else {
        saveStoredSession({
          eventId,
          token: '',
          displayName: guestName.trim(),
          sessionId: existing?.sessionId || 'local',
          consentFace: false
        });
      }

      setSessionReady(true);
      if (goDirectToCamera) {
        navigate(`/e/${eventId}/camera`);
      } else if (deferredPrompt) {
        await deferredPrompt.prompt();
      } else {
        setShowIosGuide(true);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-dvh flex flex-col bg-[#FAF9F6] dark:bg-[#0A0A0A]">
      <GlassBar className="px-5 py-3.5 flex items-center justify-between sticky top-0 z-20">
        <div className="flex items-center gap-2.5">
          <img src="/icons/icon-192.png" alt="App Icon" className="w-9 h-9 rounded-xl shadow-xs" />
          <span className="font-semibold tracking-tight truncate max-w-[200px]">
            {eventInfo ? `${eventInfo.couple_names}` : t('appName')}
          </span>
        </div>
        <LanguageToggle />
      </GlassBar>

      <main className="flex-1 max-w-md w-full mx-auto p-5 flex flex-col justify-center space-y-5">
        {loading ? (
          <StateBanner type="loading" title="Loading Wedding Camera..." />
        ) : error ? (
          <StateBanner type="error" title="Could not open event" subtitle={error} />
        ) : (
          <>
            <GlassCard className="space-y-5">
              <div className="text-center space-y-2">
                <div className="w-20 h-20 mx-auto rounded-[22px] overflow-hidden shadow-md border border-black/10">
                  <img src="/icons/icon-512.png" alt="Wedding Camera Icon" className="w-full h-full object-cover" />
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-[#C97A63]">
                  <Sparkles className="w-3.5 h-3.5" /> {eventInfo?.name}
                </span>
                <h1 className="text-2xl font-bold tracking-tight" data-testid="install-title">
                  {t('installTitle')}
                </h1>
                <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
                  {t('installSubtitle')}
                </p>
              </div>

              <div className="space-y-3">
                <label className="block text-sm font-medium" htmlFor="guest-name-input">
                  {t('yourNameLabel')}
                </label>
                <input
                  id="guest-name-input"
                  data-testid="guest-name-input"
                  type="text"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder={t('yourNamePlaceholder')}
                  className="w-full min-h-[48px] px-4 rounded-2xl border border-black/15 dark:border-white/15 bg-white dark:bg-neutral-800 text-base focus:outline-none focus:ring-2 focus:ring-[#C97A63]"
                />
              </div>

              <div className="space-y-3 pt-1">
                {!isStandaloneMode() && (
                  <PrimaryButton
                    type="button"
                    disabled={!guestName.trim() || saving}
                    onClick={() => handleSaveNameAndPrepareInstall(false)}
                    className="w-full"
                    data-testid="install-app-btn"
                  >
                    <Download className="w-5 h-5" />
                    {t('installButtonAndroid')}
                  </PrimaryButton>
                )}

                <PrimaryButton
                  type="button"
                  variant={isStandaloneMode() ? 'primary' : 'secondary'}
                  disabled={!guestName.trim() || saving}
                  onClick={() => handleSaveNameAndPrepareInstall(true)}
                  className="w-full"
                  data-testid="continue-camera-btn"
                >
                  <Camera className="w-5 h-5" />
                  {t('continueToCamera')}
                </PrimaryButton>

                <button
                  type="button"
                  onClick={() => navigate(`/e/${eventId}/gallery`)}
                  className="w-full min-h-[44px] text-sm font-medium text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white flex items-center justify-center gap-1.5 cursor-pointer"
                  data-testid="view-gallery-link"
                >
                  <ImageIcon className="w-4 h-4" /> {t('mainGallery')}
                </button>
              </div>
            </GlassCard>

            {/* Animated 3-Step iOS Add to Home Screen Guide (shown on iOS or when user clicks Install without beforeinstallprompt) */}
            {!isStandaloneMode() && (showIosGuide || isIOSDevice()) && (
              <GlassCard className="space-y-4 border-[#C97A63]/40" data-testid="ios-install-guide">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#C97A63]">
                    iPhone / iPad Home Screen Guide
                  </span>
                  {sessionReady && (
                    <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                      ✓ Name linked to icon
                    </span>
                  )}
                </div>

                <div className="space-y-3 text-sm">
                  <div className="flex items-center gap-3.5 p-3 rounded-2xl bg-black/4 dark:bg-white/5">
                    <div className="w-10 h-10 rounded-xl bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 animate-bounce">
                      <Share className="w-5 h-5" />
                    </div>
                    <p className="font-medium">{t('iosStep1')}</p>
                  </div>

                  <div className="flex items-center gap-3.5 p-3 rounded-2xl bg-black/4 dark:bg-white/5">
                    <div className="w-10 h-10 rounded-xl bg-[#C97A63]/15 text-[#C97A63] flex items-center justify-center shrink-0">
                      <PlusSquare className="w-5 h-5" />
                    </div>
                    <p className="font-medium">{t('iosStep2')}</p>
                  </div>

                  <div className="flex items-center gap-3.5 p-3 rounded-2xl bg-black/4 dark:bg-white/5">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-5 h-5" />
                    </div>
                    <p className="font-medium">{t('iosStep3')}</p>
                  </div>
                </div>

                <p className="text-xs text-neutral-500 dark:text-neutral-400 text-center">
                  {t('iosPermNote')}
                </p>
              </GlassCard>
            )}
          </>
        )}
      </main>
    </div>
  );
};
