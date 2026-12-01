import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  RefreshCw,
  Zap,
  Grid,
  Image as ImageIcon,
  UploadCloud,
  AlertTriangle,
  FolderPlus,
  ChevronLeft,
  Frame,
  ChevronRight,
  Sparkles
} from 'lucide-react';
import { useI18n } from '../lib/i18n';
import { absorbUrlTokens, getStoredSession } from '../lib/session';
import {
  LocalPhotoRecord,
  getLocalPhotosForEvent,
  deleteLocalPhotoRecord,
  requestPersistentStorage
} from '../lib/storage';
import { triggerUploadDrain, subscribeUploadQueue } from '../lib/uploadEngine';
import { persistCameraShotInBackground, importGalleryFilesToQueue } from '../lib/cameraCapture';
import { capturePhotoBoothStrip } from '../lib/photoBooth';
import {
  FilmFilterId,
  FILM_FILTERS,
  ISPY_MISSIONS,
  playMechanicalShutterSound
} from '../lib/cameraEffects';
import { SendHdModalSheet, FallbackNameSheet } from '../components/CameraSheets';
import { InstantStoryViewer, StorySlide } from '../components/InstantStoryViewer';
import { isHandheldDevice } from '../lib/deviceDetect';
import { HandheldCameraGate } from '../components/HandheldCameraGate';
import { VoiceGuidePill } from '../components/VoiceGuidePill';

export const InstantCameraPage: React.FC = () => {
  const { eventId = '' } = useParams<{ eventId: string }>();
  const navigate = useNavigate();
  const { lang, t } = useI18n();
  const handheld = useMemo(() => isHandheldDevice(), []);
  const [desktopAllowed, setDesktopAllowed] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem('wc_allow_desktop_camera') === '1';
    } catch {
      return false;
    }
  });
  const canUseCamera = handheld || desktopAllowed;
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const burstTimerRef = useRef<number | null>(null);
  const burstDelayRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [showGrid, setShowGrid] = useState(false);
  const [flashOn, setFlashOn] = useState(false);
  const [torchAvailable, setTorchAvailable] = useState(false);
  const [screenFlashActive, setScreenFlashActive] = useState(false);
  const [zoomLevels, setZoomLevels] = useState<number[]>([1]);
  const [currentZoom, setCurrentZoom] = useState(1);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [lastThumb, setLastThumb] = useState<string | null>(null);
  const [flyThumb, setFlyThumb] = useState<string | null>(null);
  const [lastCaptureLatencyMs, setLastCaptureLatencyMs] = useState<number | null>(null);
  const [photos, setPhotos] = useState<LocalPhotoRecord[]>([]);
  const [lowStorage, setLowStorage] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [guestName, setGuestName] = useState('');
  const [needsNamePrompt, setNeedsNamePrompt] = useState(false);
  const [showHdSheet, setShowHdSheet] = useState(false);
  const [storyOpen, setStoryOpen] = useState(false);

  // New Camera Aesthetics: Moment, Mode, Film LUT Filter, Polaroid Border, & "I Spy" Mission
  const [activeMoment, setActiveMoment] = useState<'Mehendi' | 'Swayamvar' | 'Reception'>('Reception');
  const [cameraMode, setCameraMode] = useState<'photo' | 'booth'>('photo');
  const [activeFilter, setActiveFilter] = useState<FilmFilterId>('natural');
  const [polaroidFrame, setPolaroidFrame] = useState(false);
  const [ispyIndex, setIspyIndex] = useState(0);
  const [boothStep, setBoothStep] = useState<number | null>(null);
  const [showEffectsTray, setShowEffectsTray] = useState(false);

  const refreshQueueList = useCallback(async () => {
    if (!eventId) return;
    const list = await getLocalPhotosForEvent(eventId);
    setPhotos(list);
    setLastThumb(list[0]?.thumbDataUrl || null);
  }, [eventId]);

  useEffect(() => {
    if (!eventId) return;
    const unsub = subscribeUploadQueue(() => refreshQueueList());
    triggerUploadDrain(eventId);
    return unsub;
  }, [eventId, refreshQueueList]);

  useEffect(() => {
    if (!eventId) return;
    const { restoredName } = absorbUrlTokens(eventId);
    const stored = getStoredSession(eventId);
    const name = restoredName || stored?.displayName || '';
    setGuestName(name);
    setNeedsNamePrompt(!name);
    requestPersistentStorage().then((s) => setLowStorage(s.lowSpace));
    refreshQueueList();
  }, [eventId, refreshQueueList]);

  useEffect(() => {
    const onOnline = () => { setIsOnline(true); if (eventId) triggerUploadDrain(eventId, { includeFailed: true }); };
    const onOffline = () => setIsOnline(false);
    const onVis = () => { if (document.visibilityState === 'visible' && eventId) triggerUploadDrain(eventId); };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [eventId]);

  useEffect(() => {
    if (!canUseCamera) return;
    let wakeLock: WakeLockSentinel | null = null;
    if ('wakeLock' in navigator && document.visibilityState === 'visible') {
      navigator.wakeLock.request('screen').then((w) => { wakeLock = w; }).catch(() => {});
    }
    return () => { wakeLock?.release().catch(() => {}); };
  }, [canUseCamera]);

  const startCamera = useCallback(async () => {
    if (!canUseCamera) return;
    setCameraError(null);
    streamRef.current?.getTracks().forEach((tr) => tr.stop());
    streamRef.current = null;
    if (!navigator.mediaDevices?.getUserMedia) { setCameraError('Camera API unavailable'); return; }
    const tiers = [{ width: { ideal: 4032 }, height: { ideal: 3024 } }, { width: { ideal: 3840 }, height: { ideal: 2160 } }, { width: { ideal: 1920 }, height: { ideal: 1080 } }, {}];
    for (const res of tiers) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: facingMode }, ...res } });
        streamRef.current = stream;
        if (videoRef.current) { videoRef.current.srcObject = stream; await videoRef.current.play().catch(() => {}); }
        const track = stream.getVideoTracks()[0];
        const caps = (track?.getCapabilities ? track.getCapabilities() : {}) as Record<string, any>;
        setTorchAvailable(!!caps.torch);
        if (caps.zoom) {
          const chips = [0.5, 1, 2].filter((z) => z >= (caps.zoom.min || 1) && z <= (caps.zoom.max || 1));
          setZoomLevels(chips.length > 0 ? chips : [1]);
        }
        return;
      } catch { /* next */ }
    }
    setCameraError('Camera permission denied or no camera available');
  }, [facingMode, canUseCamera]);

  useEffect(() => {
    startCamera();
    return () => { streamRef.current?.getTracks().forEach((tr) => tr.stop()); };
  }, [startCamera]);

  const handleToggleFlash = async () => {
    const next = !flashOn;
    setFlashOn(next);
    const track = streamRef.current?.getVideoTracks()[0];
    if (track && torchAvailable && facingMode === 'environment') {
      try {
        await track.applyConstraints({ advanced: [{ torch: next } as any] });
      } catch { /* fallback to screen flash */ }
    }
  };

  const handleShutterTap = useCallback(async () => {
    playMechanicalShutterSound();
    if (flashOn && (facingMode === 'user' || !torchAvailable)) {
      setScreenFlashActive(true);
      setTimeout(() => setScreenFlashActive(false), 160);
    }

    if (cameraMode === 'booth') {
      if (boothStep !== null) return;
      const { blob, thumbDataUrl } = await capturePhotoBoothStrip(
        videoRef.current,
        `${activeMoment} • ${guestName.trim() || 'Guest'}`,
        (shot) => setBoothStep(shot)
      );
      setBoothStep(null);
      setFlyThumb(thumbDataUrl);
      setLastThumb(thumbDataUrl);
      setTimeout(() => setFlyThumb(null), 280);
      await persistCameraShotInBackground({
        eventId,
        clientId: crypto.randomUUID(),
        capturedAt: new Date().toISOString(),
        uploaderName: guestName.trim() || 'Guest',
        instantThumbUrl: thumbDataUrl,
        video: videoRef.current,
        stream: streamRef.current,
        moment: activeMoment,
        customBlob: blob,
        onUpdated: refreshQueueList
      });
      return;
    }

    const t0 = performance.now();
    const video = videoRef.current;
    const quickCanvas = document.createElement('canvas');
    quickCanvas.width = 160;
    quickCanvas.height = 120;
    const qCtx = quickCanvas.getContext('2d');
    if (qCtx && video && video.readyState >= 2) qCtx.drawImage(video, 0, 0, 160, 120);
    else if (qCtx) { qCtx.fillStyle = '#C97A63'; qCtx.fillRect(0, 0, 160, 120); }
    const instantThumbUrl = quickCanvas.toDataURL('image/jpeg', 0.6);
    setFlyThumb(instantThumbUrl);
    setLastThumb(instantThumbUrl);
    setLastCaptureLatencyMs(Math.round(performance.now() - t0));
    setTimeout(() => setFlyThumb(null), 280);

    persistCameraShotInBackground({
      eventId,
      clientId: crypto.randomUUID(),
      capturedAt: new Date().toISOString(),
      uploaderName: guestName.trim() || 'Guest',
      instantThumbUrl,
      video,
      stream: streamRef.current,
      moment: activeMoment,
      filterId: activeFilter,
      polaroidFrame,
      onUpdated: refreshQueueList
    });
  }, [eventId, guestName, refreshQueueList, cameraMode, boothStep, activeMoment, activeFilter, polaroidFrame, flashOn, facingMode, torchAvailable]);

  const currentFilterObj = FILM_FILTERS.find((f) => f.id === activeFilter) || FILM_FILTERS[0];
  const currentMission = ISPY_MISSIONS[ispyIndex % ISPY_MISSIONS.length];
  const cameraStorySlides = useMemo<StorySlide[]>(
    () =>
      photos.map((p) => ({
        id: p.clientId,
        clientId: p.clientId,
        serverPhotoId: p.serverPhotoId,
        thumbDataUrl: p.thumbDataUrl,
        uploaderName: p.uploaderName || guestName || 'You',
        moment: p.moment,
        capturedAt: p.capturedAt,
        statusLabel:
          p.state === 'uploaded'
            ? 'uploaded'
            : p.state === 'uploading'
              ? 'uploading'
              : p.state === 'failed'
                ? 'failed'
                : 'offline',
        hdDone: p.hdState === 'done',
        isMine: true
      })),
    [photos, guestName]
  );

  const handleDeleteStorySlide = async (slide: StorySlide) => {
    if (slide.serverPhotoId) {
      const stored = getStoredSession(eventId);
      await fetch(`/api/events/${eventId}/photos`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json', 'X-Guest-Token': stored?.token || '' },
        body: JSON.stringify({ photo_id: slide.serverPhotoId, uploader_name: guestName })
      }).catch(() => {});
    }
    if (slide.clientId) await deleteLocalPhotoRecord(slide.clientId).catch(() => {});
    await refreshQueueList();
  };

  const pendingCount = photos.filter((p) => p.state !== 'uploaded').length;
  const failedCount = photos.filter((p) => p.state === 'failed').length;
  const uploadingCount = photos.filter((p) => p.state === 'uploading').length;
  const hdPending = photos.filter((p) => p.hdState === 'pending' || p.hdState === 'failed');
  const hdTotalMB = Math.round((hdPending.reduce((a, p) => a + (p.originalSize || 0), 0) / 1048576) * 10) / 10;
  const statusText = photos.length === 0 ? t('appName') : pendingCount === 0 ? `${t('allUploaded')} (${photos.length})` : !isOnline ? `${t('savedOffline')} ${pendingCount}` : uploadingCount > 0 ? `${t('uploading')} ${uploadingCount} of ${pendingCount}` : `${t('savedOffline')} ${pendingCount}`;

  if (!canUseCamera) {
    return (
      <HandheldCameraGate
        eventId={eventId}
        onContinueDesktop={() => {
          try {
            sessionStorage.setItem('wc_allow_desktop_camera', '1');
          } catch {
            /* ignore */
          }
          setDesktopAllowed(true);
        }}
      />
    );
  }

  return (
    <div className="fixed inset-0 bg-black text-white flex flex-col select-none overflow-hidden">
      {/* Retina Front-Screen Selfie Flash Overlay */}
      {screenFlashActive && (
        <div className="fixed inset-0 z-50 bg-[#FFF8E7] pointer-events-none transition-opacity" />
      )}

      {/* TikTok-Style Minimal Top Bar (Back + Live Status Pill only) */}
      <div className="relative z-20 px-4 pt-3 pb-2 flex items-center justify-between bg-gradient-to-b from-black/75 to-transparent">
        <button type="button" onClick={() => navigate(`/e/${eventId}`)} className="w-9 h-9 rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center cursor-pointer" data-testid="camera-back-btn" aria-label="Back">
          <ChevronLeft className="w-5 h-5" />
        </button>

        <button type="button" onClick={() => (failedCount > 0 ? triggerUploadDrain(eventId, { includeFailed: true }) : setShowHdSheet(true))} className="px-3.5 py-1.5 rounded-full bg-black/50 backdrop-blur-xl border border-white/15 text-[11px] font-medium flex items-center gap-1.5 cursor-pointer" data-testid="upload-status-pill">
          <UploadCloud className="w-3.5 h-3.5 text-[#25F4EE]" />
          <span>{failedCount > 0 ? `Retry (${failedCount})` : statusText}</span>
          {hdPending.length > 0 && <span className="px-1.5 py-0.5 rounded-full bg-[#0071E3]/30 text-[#2997FF] text-[9px] font-bold">HD {hdPending.length}</span>}
          {lastCaptureLatencyMs !== null && <span className="sr-only" data-testid="shutter-latency-ms">{lastCaptureLatencyMs}ms</span>}
        </button>

        <div className="w-9" />
      </div>

      {lowStorage && <div className="relative z-20 mx-4 px-3 py-2 rounded-xl bg-amber-500/90 text-black text-xs font-medium flex items-center gap-2"><AlertTriangle className="w-4 h-4 shrink-0" /> <span>{t('lowStorageWarning')}</span></div>}

      {/* Live Viewfinder with Live Analog Film LUT Preview & Optional Polaroid Frame */}
      <div className="relative flex-1 flex items-center justify-center overflow-hidden bg-neutral-950 p-2">
        <div
          className={`relative w-full h-full overflow-hidden flex items-center justify-center transition-all ${
            polaroidFrame
              ? 'bg-[#FAF8F5] p-3 pb-12 rounded-2xl shadow-2xl max-w-md max-h-[76dvh]'
              : 'rounded-2xl'
          }`}
        >
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            style={{ filter: currentFilterObj.cssFilter }}
            className="w-full h-full object-cover rounded-xl"
            data-testid="camera-viewfinder"
          />

          {/* Live Insta Vintage Matte Wash, Vignette, Light Leak & Retro Date Stamp Preview */}
          {currentFilterObj.matteWash && (
            <div className="pointer-events-none absolute inset-0 bg-[#F3B898]/15 mix-blend-screen" />
          )}
          {currentFilterObj.lightLeak && (
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-orange-500/22 via-transparent to-amber-400/10" />
          )}
          {currentFilterObj.vignette && (
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(circle, rgba(18,12,8,0) 48%, rgba(18,12,8,0.18) 76%, rgba(18,12,8,0.48) 100%)'
              }}
            />
          )}
          {currentFilterObj.dateStamp && (
            <div
              className="pointer-events-none absolute bottom-14 right-5 font-mono font-bold text-sm text-[#FF8A2B] drop-shadow-[0_0_6px_rgba(255,95,0,0.9)]"
              data-testid="retro-date-stamp"
            >
              ’26 12 01
            </div>
          )}
          {polaroidFrame && (
            <div className="pointer-events-none absolute bottom-3 inset-x-0 text-center text-black font-semibold text-xs tracking-wide">
              {activeMoment} • {guestName || 'Wedding Guest'}
            </div>
          )}
        </div>

        {flyThumb && <img src={flyThumb} alt="Flying shot" className="pointer-events-none absolute w-48 h-64 object-cover rounded-2xl border-2 border-white shadow-2xl animate-fly-corner z-30" />}
        {cameraError && (
          <div className="absolute inset-0 bg-black/85 flex flex-col items-center justify-center p-6 text-center space-y-4 z-20">
            <p className="text-base font-medium text-neutral-200">{cameraError}</p>
            <button type="button" onClick={() => fileInputRef.current?.click()} className="min-h-[48px] px-6 rounded-2xl bg-[#0071E3] text-white font-semibold flex items-center gap-2 cursor-pointer"><FolderPlus className="w-5 h-5" /> {t('chooseFromGallery')}</button>
          </div>
        )}

        {/* Iconic TikTok Right-Edge Vertical Camera Rail (Flip, Flash, Effects) */}
        <div className="absolute right-3 top-4 z-20 flex flex-col items-center gap-3.5">
          <button
            type="button"
            onClick={() => setFacingMode((f) => (f === 'environment' ? 'user' : 'environment'))}
            className="flex flex-col items-center gap-0.5 cursor-pointer active:scale-90 transition"
            aria-label="Flip Camera"
            data-testid="flip-camera-btn"
          >
            <span className="w-10 h-10 rounded-full bg-black/45 backdrop-blur-md flex items-center justify-center">
              <RefreshCw className="w-4 h-4" />
            </span>
            <span className="text-[10px] font-semibold drop-shadow">{lang === 'ne' ? 'घुमाउनु' : 'Flip'}</span>
          </button>

          <button
            type="button"
            onClick={handleToggleFlash}
            className="flex flex-col items-center gap-0.5 cursor-pointer active:scale-90 transition"
            aria-label="Toggle Flash"
          >
            <span className={`w-10 h-10 rounded-full backdrop-blur-md flex items-center justify-center ${flashOn ? 'bg-[#FFD60A] text-black' : 'bg-black/45 text-white'}`}>
              <Zap className="w-4 h-4" />
            </span>
            <span className="text-[10px] font-semibold drop-shadow">{lang === 'ne' ? 'फ्ल्यास' : 'Flash'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowEffectsTray((s) => !s)}
            data-testid="toggle-effects-tray-btn"
            className="flex flex-col items-center gap-0.5 cursor-pointer active:scale-90 transition"
            aria-label="Camera Effects & Tools"
          >
            <span className={`w-10 h-10 rounded-full backdrop-blur-md flex items-center justify-center ${showEffectsTray || activeFilter !== 'natural' || polaroidFrame || showGrid ? 'bg-[#FE2C55] text-white' : 'bg-black/45 text-white'}`}>
              <Sparkles className="w-4 h-4" />
            </span>
            <span className="text-[10px] font-semibold drop-shadow">{lang === 'ne' ? 'फिल्टर' : 'Effects'}</span>
          </button>
        </div>

        {/* Minimal Bottom Viewfinder Controls (Zoom + Photo/4-Strip) + Collapsible Effects Drawer */}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 z-20 w-full px-3">
          {boothStep !== null && (
            <div className="px-4 py-1.5 rounded-full bg-white text-black text-xs font-bold shadow-lg animate-pulse" data-testid="booth-progress-pill">
              Booth Strip Shot {boothStep} of 4...
            </div>
          )}

          {showEffectsTray && (
            <div
              className="w-full max-w-sm rounded-2xl bg-black/80 backdrop-blur-xl border border-white/15 p-3 space-y-2.5 shadow-2xl"
              data-testid="camera-effects-tray"
            >
              {/* Film Filters */}
              <div className="flex items-center gap-1 overflow-x-auto" data-testid="film-filter-bar">
                {FILM_FILTERS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setActiveFilter(f.id)}
                    data-testid={`filter-chip-${f.id}`}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0 transition cursor-pointer ${
                      activeFilter === f.id ? 'bg-[#FFD60A] text-black' : 'bg-white/10 text-white/80'
                    }`}
                  >
                    {lang === 'ne' ? f.labelNe : f.labelEn}
                  </button>
                ))}
              </div>

              {/* Ceremony Moments + Polaroid & Grid Toggles */}
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <div className="flex items-center gap-1">
                  {(['Mehendi', 'Swayamvar', 'Reception'] as const).map((m) => (
                    <button key={m} type="button" onClick={() => setActiveMoment(m)} data-testid={`moment-chip-${m}`} className={`px-2.5 py-1 rounded-full text-[10px] font-semibold transition cursor-pointer ${activeMoment === m ? 'bg-white text-black' : 'bg-white/10 text-white/75'}`}>{m}</button>
                  ))}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setPolaroidFrame(!polaroidFrame)}
                    data-testid="toggle-polaroid-btn"
                    className={`px-2.5 py-1 rounded-full text-[10px] font-semibold flex items-center gap-1 cursor-pointer ${polaroidFrame ? 'bg-white text-black' : 'bg-white/10 text-white/80'}`}
                  >
                    <Frame className="w-3 h-3" /> Polaroid
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowGrid(!showGrid)}
                    className={`w-7 h-7 rounded-full flex items-center justify-center cursor-pointer ${showGrid ? 'bg-white text-black' : 'bg-white/10 text-white/80'}`}
                    aria-label="Toggle Rule of Thirds Grid"
                  >
                    <Grid className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Optional "I Spy" Fun Prompt + Voice Guide */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setIspyIndex((i) => i + 1)}
                  data-testid="ispy-mission-pill"
                  className="flex-1 min-w-0 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-[11px] font-medium text-white/90 flex items-center justify-between gap-1.5 cursor-pointer"
                >
                  <span className="truncate">{lang === 'ne' ? currentMission.ne : currentMission.en}</span>
                  <ChevronRight className="w-3.5 h-3.5 text-white/60 shrink-0" />
                </button>
                <VoiceGuidePill topic="camera" dark />
              </div>
            </div>
          )}

          {/* Whisper-Clean Single Bottom Bar: Zoom + Photo/4-Strip */}
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-0.5 bg-black/55 backdrop-blur-md px-1.5 py-0.5 rounded-full border border-white/15">
              {(zoomLevels.length > 1 ? zoomLevels : [0.5, 1, 2]).map((z) => (
                <button key={z} type="button" onClick={() => setCurrentZoom(z)} className={`w-7 h-7 rounded-full text-[10px] font-semibold cursor-pointer ${currentZoom === z ? 'bg-white text-black' : 'text-white/75'}`}>{z}x</button>
              ))}
            </div>
            <div className="flex items-center gap-0.5 bg-black/55 backdrop-blur-md px-1.5 py-0.5 rounded-full border border-white/15">
              <button type="button" onClick={() => setCameraMode('photo')} data-testid="mode-photo-btn" className={`px-2.5 py-1 rounded-full text-[10px] font-semibold cursor-pointer ${cameraMode === 'photo' ? 'bg-white text-black' : 'text-white/70'}`}>PHOTO</button>
              <button type="button" onClick={() => setCameraMode('booth')} data-testid="mode-booth-btn" className={`px-2.5 py-1 rounded-full text-[10px] font-semibold cursor-pointer ${cameraMode === 'booth' ? 'bg-[#FFD60A] text-black' : 'text-white/70'}`}>4-STRIP</button>
            </div>
          </div>
        </div>
      </div>

      {/* TikTok-Style Bottom Shutter Deck (Story | Iconic Shutter | Upload) */}
      <div className="relative z-20 px-7 pt-3 pb-7 bg-black/95 backdrop-blur-xl flex items-center justify-between">
        <button
          type="button"
          onClick={() => (photos.length > 0 ? setStoryOpen(true) : navigate(`/e/${eventId}/gallery`))}
          className="flex flex-col items-center gap-1 cursor-pointer relative"
          data-testid="camera-thumbnail-btn"
          aria-label={photos.length > 0 ? 'View Instant Story' : 'Open Gallery'}
        >
          <div
            className={`w-12 h-12 rounded-full p-[2.5px] flex items-center justify-center shrink-0 ${
              photos.length > 0
                ? 'bg-gradient-to-tr from-[#FF9500] via-[#FF2D55] to-[#AF52DE]'
                : 'bg-white/20'
            }`}
          >
            <div className="w-full h-full rounded-full overflow-hidden bg-black/60 border-2 border-black flex items-center justify-center">
              {lastThumb ? <img src={lastThumb} alt="Last shot" className="w-full h-full object-cover" /> : <ImageIcon className="w-5 h-5 text-white/80" />}
            </div>
          </div>
          <span className="text-[11px] font-semibold text-white/90">
            {photos.length > 0 ? (lang === 'ne' ? 'स्टोरी' : 'Story') : (lang === 'ne' ? 'एल्बम' : 'Album')}
          </span>
          {photos.length > 0 && <span className="absolute -top-1 -right-1 bg-[#FE2C55] text-white text-[10px] font-bold min-w-[20px] px-1.5 py-0.5 rounded-full" data-testid="captured-count-badge">{photos.length}</span>}
        </button>

        <button
          type="button"
          data-testid="shutter-btn"
          aria-label="Take Photo"
          onClick={handleShutterTap}
          onPointerDown={() => {
            if (burstDelayRef.current) clearTimeout(burstDelayRef.current);
            if (burstTimerRef.current) clearInterval(burstTimerRef.current);
            burstDelayRef.current = window.setTimeout(() => {
              burstTimerRef.current = window.setInterval(handleShutterTap, 280);
            }, 450);
          }}
          onPointerUp={() => {
            if (burstDelayRef.current) clearTimeout(burstDelayRef.current);
            if (burstTimerRef.current) clearInterval(burstTimerRef.current);
          }}
          onPointerLeave={() => {
            if (burstDelayRef.current) clearTimeout(burstDelayRef.current);
            if (burstTimerRef.current) clearInterval(burstTimerRef.current);
          }}
          onPointerCancel={() => {
            if (burstDelayRef.current) clearTimeout(burstDelayRef.current);
            if (burstTimerRef.current) clearInterval(burstTimerRef.current);
          }}
          className="w-20 h-20 rounded-full p-1.5 border-[4px] border-white flex items-center justify-center active:scale-90 transition-transform cursor-pointer shrink-0"
        >
          <span className="w-full h-full rounded-full bg-[#FE2C55] block shadow-inner" />
        </button>

        <div className="flex flex-col items-center gap-1">
          <input ref={fileInputRef} type="file" accept="image/*" multiple className="hidden" data-testid="gallery-file-input" onChange={(e) => e.target.files && importGalleryFilesToQueue(eventId, guestName || 'Guest', e.target.files, refreshQueueList)} />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 text-white flex items-center justify-center cursor-pointer active:scale-95 transition"
            aria-label="Add from Photos"
            data-testid="add-from-photos-btn"
          >
            <FolderPlus className="w-5 h-5" />
          </button>
          <span className="text-[11px] font-semibold text-white/90">{lang === 'ne' ? 'अपलोड' : 'Upload'}</span>
        </div>
      </div>

      {storyOpen && cameraStorySlides.length > 0 && (
        <InstantStoryViewer
          slides={cameraStorySlides}
          initialIndex={0}
          onClose={() => setStoryOpen(false)}
          onDeleteSlide={handleDeleteStorySlide}
          onOpenFullAlbum={() => {
            setStoryOpen(false);
            navigate(`/e/${eventId}/gallery`);
          }}
        />
      )}
      {showHdSheet && <SendHdModalSheet eventId={eventId} hdCount={hdPending.length} hdTotalMB={hdTotalMB} onClose={() => setShowHdSheet(false)} onRefresh={refreshQueueList} />}
      {needsNamePrompt && <FallbackNameSheet eventId={eventId} guestName={guestName} setGuestName={setGuestName} onSaved={() => setNeedsNamePrompt(false)} />}
    </div>
  );
};
