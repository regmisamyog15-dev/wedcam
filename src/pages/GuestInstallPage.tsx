import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Camera, Download, ChevronRight } from 'lucide-react';
import { GlassBar, GlassCard, PrimaryButton, LanguageToggle, StateBanner, AppleBackButton } from '../design/components';
import { useI18n } from '../lib/i18n';
import { IosInstallGuideCard } from '../components/IosInstallGuideCard';
import { GuestFaqCard } from '../components/GuestFaqCard';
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

  const handleSaveNameAndPrepareInstall = async (goDirectToCamera: boolean) => {
    if (!guestName.trim()) return;
    setSaving(true);
    try {
      const existing = getStoredSession(eventId);
      const activeToken = token || existing?.token || '';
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
          displayName: guestName.trim(),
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

  return (
    <div className="min-h-dvh flex flex-col bg-[#F2F2F7] dark:bg-[#000000] text-[#1C1C1E] dark:text-white">
      <GlassBar className="px-4 py-2.5 flex items-center justify-between sticky top-0 z-20">
        <AppleBackButton to="/" label="Home" />
        <span className="font-semibold text-[16px] tracking-[-0.01em] truncate max-w-[180px]">
          {eventInfo ? eventInfo.couple_names : t('appName')}
        </span>
        <LanguageToggle />
      </GlassBar>

      <main className="flex-1 max-w-md w-full mx-auto px-5 py-6 flex flex-col justify-center space-y-5">
        {loading ? <StateBanner type="loading" title="Loading..." /> : error ? <StateBanner type="error" title="Could not open event" subtitle={error} /> : (
          <>
            <GlassCard className="space-y-6">
              <div className="text-center space-y-2 pt-1">
                <div className="w-16 h-16 mx-auto rounded-[18px] overflow-hidden shadow-xs border border-black/[0.08]">
                  <img src="/icons/icon-512.png" alt="Wedding Camera Icon" className="w-full h-full object-cover" />
                </div>
                <p className="text-[13px] font-medium text-neutral-500 pt-1">{eventInfo?.name}</p>
                <h1 className="text-[24px] font-bold tracking-[-0.02em]" data-testid="install-title">{t('installTitle')}</h1>
                <p className="text-[15px] text-neutral-500 dark:text-neutral-400 leading-relaxed">{t('installSubtitle')}</p>
              </div>

              <div className="space-y-2">
                <label className="block text-[13px] font-medium text-neutral-500 px-1" htmlFor="guest-name-input">{t('yourNameLabel')}</label>
                <input
                  id="guest-name-input"
                  data-testid="guest-name-input"
                  type="text"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder={t('yourNamePlaceholder')}
                  className="w-full min-h-[48px] px-4 rounded-[14px] bg-[#F2F2F7] dark:bg-[#2C2C2E] text-[16px] focus:outline-none focus:ring-2 focus:ring-black/20 dark:focus:ring-white/30"
                />
              </div>

              <div className="space-y-2.5">
                {!isStandaloneMode() && (
                  <PrimaryButton type="button" disabled={!guestName.trim() || saving} onClick={() => handleSaveNameAndPrepareInstall(false)} className="w-full" data-testid="install-app-btn">
                    <Download className="w-4 h-4" /> {t('installButtonAndroid')}
                  </PrimaryButton>
                )}
                <PrimaryButton type="button" variant={isStandaloneMode() ? 'primary' : 'secondary'} disabled={!guestName.trim() || saving} onClick={() => handleSaveNameAndPrepareInstall(true)} className="w-full" data-testid="continue-camera-btn">
                  <Camera className="w-4 h-4" /> {t('continueToCamera')}
                </PrimaryButton>
                <button
                  type="button"
                  onClick={() => navigate(`/e/${eventId}/gallery`)}
                  className="w-full min-h-[44px] text-[15px] font-medium text-neutral-500 hover:text-neutral-900 dark:hover:text-white flex items-center justify-center gap-1 cursor-pointer"
                  data-testid="view-gallery-link"
                >
                  <span>{t('mainGallery')}</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </GlassCard>
            {!isStandaloneMode() && (showIosGuide || isIOSDevice()) && <IosInstallGuideCard sessionReady={sessionReady} />}
            <GuestFaqCard />
          </>
        )}
      </main>
    </div>
  );
};
