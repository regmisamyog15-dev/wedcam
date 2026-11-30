import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { RefreshCw, Zap, Grid, Image as ImageIcon, UploadCloud, AlertTriangle, FolderPlus, ChevronLeft } from 'lucide-react';
import { useI18n } from '../lib/i18n';
import { absorbUrlTokens, getStoredSession } from '../lib/session';
import { LocalPhotoRecord, getLocalPhotosForEvent, requestPersistentStorage } from '../lib/storage';
import { triggerUploadDrain, subscribeUploadQueue } from '../lib/uploadEngine';
import { persistCameraShotInBackground, importGalleryFilesToQueue } from '../lib/cameraCapture';
import { capturePhotoBoothStrip } from '../lib/photoBooth';
import { SendHdModalSheet, FallbackNameSheet } from '../components/CameraSheets';

export const InstantCameraPage: React.FC = () => {
  const { eventId = '' } = useParams<{ eventId: string }>();
  const navigate = useNavigate();
  const { t } = useI18n();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const burstTimerRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [showGrid, setShowGrid] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [torchAvailable, setTorchAvailable] = useState(false);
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
  const [activeMoment, setActiveMoment] = useState<'Mehendi' | 'Swayamvar' | 'Reception'>('Reception');
  const [cameraMode, setCameraMode] = useState<'photo' | 'booth'>('photo');
  const [boothStep, setBoothStep] = useState<number | null>(null);

  const refreshQueueList = useCallback(async () => {
    if (!eventId) return;
    const list = await getLocalPhotosForEvent(eventId);
    setPhotos(list);
    if (list[0]?.thumbDataUrl) setLastThumb(list[0].thumbDataUrl);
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
    let wakeLock: WakeLockSentinel | null = null;
    if ('wakeLock' in navigator && document.visibilityState === 'visible') {
      navigator.wakeLock.request('screen').then((w) => { wakeLock = w; }).catch(() => {});
    }
    return () => { wakeLock?.release().catch(() => {}); };
  }, []);

  const startCamera = useCallback(async () => {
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
  }, [facingMode]);

  useEffect(() => {
    startCamera();
    return () => { streamRef.current?.getTracks().forEach((tr) => tr.stop()); };
  }, [startCamera]);

  const handleShutterTap = useCallback(async () => {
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
      onUpdated: refreshQueueList
    });
  }, [eventId, guestName, refreshQueueList, cameraMode, boothStep, activeMoment]);

  const pendingCount = photos.filter((p) => p.state !== 'uploaded').length;
  const failedCount = photos.filter((p) => p.state === 'failed').length;
  const uploadingCount = photos.filter((p) => p.state === 'uploading').length;
  const hdPending = photos.filter((p) => p.hdState === 'pending' || p.hdState === 'failed');
  const hdTotalMB = Math.round((hdPending.reduce((a, p) => a + (p.originalSize || 0), 0) / 1048576) * 10) / 10;
  const statusText = photos.length === 0 ? t('appName') : pendingCount === 0 ? `${t('allUploaded')} (${photos.length})` : !isOnline ? `${t('savedOffline')} ${pendingCount}` : uploadingCount > 0 ? `${t('uploading')} ${uploadingCount} of ${pendingCount}` : `${t('savedOffline')} ${pendingCount}`;

  return (
    <div className="fixed inset-0 bg-black text-white flex flex-col select-none overflow-hidden">
      <div className="relative z-20 px-4 pt-3 pb-2 flex items-center justify-between bg-gradient-to-b from-black/75 to-transparent">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(`/e/${eventId}`)}
            className="min-h-[40px] px-3 rounded-full bg-white/15 backdrop-blur-md text-xs font-medium flex items-center gap-0.5 cursor-pointer"
            data-testid="camera-back-btn"
          >
            <ChevronLeft className="w-4 h-4 -ml-1" />
            <span>Back</span>
          </button>
          <button type="button" onClick={() => setTorchOn(!torchOn)} className="min-w-[40px] min-h-[40px] rounded-full bg-white/15 flex items-center justify-center cursor-pointer" aria-label="Toggle Flash or Grid">
            {torchAvailable ? <Zap className={`w-4 h-4 ${torchOn ? 'text-yellow-400' : ''}`} /> : <Grid className="w-4 h-4" />}
          </button>
        </div>
        <button type="button" onClick={() => (failedCount > 0 ? triggerUploadDrain(eventId, { includeFailed: true }) : setShowHdSheet(true))} className="px-3.5 py-1.5 rounded-full bg-black/60 backdrop-blur-xl border border-white/15 text-xs font-medium flex items-center gap-2 cursor-pointer" data-testid="upload-status-pill">
          <UploadCloud className="w-3.5 h-3.5 text-[#C97A63]" />
          <span>{failedCount > 0 ? `Failed (${failedCount}) — Tap to retry` : statusText}</span>
          {hdPending.length > 0 && <span className="px-1.5 py-0.5 rounded-full bg-[#C97A63]/30 text-[#E0947D] text-[10px]">HD {hdPending.length}</span>}
          {lastCaptureLatencyMs !== null && <span className="text-[11px] text-emerald-400 font-mono" data-testid="shutter-latency-ms">{lastCaptureLatencyMs}ms</span>}
        </button>
        <button type="button" onClick={() => setShowGrid(!showGrid)} className="min-w-[44px] min-h-[44px] rounded-full bg-white/15 flex items-center justify-center cursor-pointer" aria-label="Toggle Rule of Thirds Grid">
          <Grid className={`w-5 h-5 ${showGrid ? 'text-[#C97A63]' : ''}`} />
        </button>
      </div>
      {lowStorage && <div className="relative z-20 mx-4 px-3 py-2 rounded-xl bg-amber-500/90 text-black text-xs font-medium flex items-center gap-2"><AlertTriangle className="w-4 h-4 shrink-0" /> <span>{t('lowStorageWarning')}</span></div>}
      <div className="relative flex-1 flex items-center justify-center overflow-hidden bg-neutral-950">
        <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" data-testid="camera-viewfinder" />
        {flyThumb && <img src={flyThumb} alt="Flying shot" className="pointer-events-none absolute w-48 h-64 object-cover rounded-2xl border-2 border-white shadow-2xl animate-fly-corner z-30" />}
        {cameraError && (
          <div className="absolute inset-0 bg-black/85 flex flex-col items-center justify-center p-6 text-center space-y-4 z-20">
            <p className="text-base font-medium text-neutral-200">{cameraError}</p>
            <button type="button" onClick={() => fileInputRef.current?.click()} className="min-h-[48px] px-6 rounded-2xl bg-[#C97A63] text-white font-semibold flex items-center gap-2 cursor-pointer"><FolderPlus className="w-5 h-5" /> {t('chooseFromGallery')}</button>
          </div>
        )}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 z-20">
          {boothStep !== null && (
            <div className="px-4 py-1.5 rounded-full bg-white text-black text-xs font-bold shadow-lg animate-pulse" data-testid="booth-progress-pill">
              Booth Strip Shot {boothStep} of 4...
            </div>
          )}
          <div className="flex items-center gap-1.5 bg-black/55 backdrop-blur-md px-2 py-1 rounded-full border border-white/15">
            {(['Mehendi', 'Swayamvar', 'Reception'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setActiveMoment(m)}
                data-testid={`moment-chip-${m}`}
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold transition cursor-pointer ${
                  activeMoment === m ? 'bg-white text-black' : 'text-white/70'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 bg-black/55 backdrop-blur-md px-2 py-1 rounded-full border border-white/15">
              {(zoomLevels.length > 1 ? zoomLevels : [0.5, 1, 2]).map((z) => (
                <button key={z} type="button" onClick={() => setCurrentZoom(z)} className={`w-7 h-7 rounded-full text-[11px] font-semibold cursor-pointer ${currentZoom === z ? 'bg-white text-black' : 'text-white/75'}`}>{z}x</button>
              ))}
            </div>
            <div className="flex items-center gap-1 bg-black/55 backdrop-blur-md px-2 py-1 rounded-full border border-white/15">
              <button type="button" onClick={() => setCameraMode('photo')} data-testid="mode-photo-btn" className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${cameraMode === 'photo' ? 'bg-white text-black' : 'text-white/70'}`}>PHOTO</button>
              <button type="button" onClick={() => setCameraMode('booth')} data-testid="mode-booth-btn" className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${cameraMode === 'booth' ? 'bg-[#FFD60A] text-black' : 'text-white/70'}`}>4-STRIP</button>
            </div>
          </div>
        </div>
      </div>
      <div className="relative z-20 px-6 pt-4 pb-8 bg-black/90 backdrop-blur-xl flex items-center justify-between">
        <button type="button" onClick={() => navigate(`/e/${eventId}/gallery`)} className="h-14 px-3 rounded-2xl bg-white/15 border border-white/20 flex items-center gap-2 cursor-pointer relative" data-testid="camera-thumbnail-btn" aria-label="Open Gallery">
          <div className="w-9 h-9 rounded-xl overflow-hidden bg-black/40 flex items-center justify-center shrink-0">
            {lastThumb ? <img src={lastThumb} alt="Last shot" className="w-full h-full object-cover" /> : <ImageIcon className="w-5 h-5 text-white/80" />}
          </div>
          <span className="text-[12px] font-semibold text-white/90 pr-1">Album</span>
          {photos.length > 0 && <span className="absolute -top-1.5 -right-1.5 bg-[#0071E3] text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full" data-testid="captured-count-badge">{photos.length}</span>}
        </button>
        <button type="button" data-testid="shutter-btn" aria-label="Take Photo" onClick={handleShutterTap} onPointerDown={() => { burstTimerRef.current = window.setInterval(handleShutterTap, 250); }} onPointerUp={() => { if (burstTimerRef.current) clearInterval(burstTimerRef.current); }} className="w-20 h-20 rounded-full p-1.5 border-4 border-white flex items-center justify-center active:scale-90 transition-transform cursor-pointer shrink-0"><span className="w-full h-full rounded-full bg-white block" /></button>
        <div className="flex items-center gap-2">
          <input ref={fileInputRef} type="file" accept="image/*" multiple className="hidden" data-testid="gallery-file-input" onChange={(e) => e.target.files && importGalleryFilesToQueue(eventId, guestName || 'Guest', e.target.files, refreshQueueList)} />
          <button type="button" onClick={() => fileInputRef.current?.click()} className="h-12 px-3 rounded-2xl bg-[#34C759]/25 border border-[#34C759]/40 text-[#30D158] flex items-center gap-1.5 text-[12px] font-semibold cursor-pointer" aria-label="Add from Photos" data-testid="add-from-photos-btn">
            <FolderPlus className="w-4 h-4" />
            <span>Upload</span>
          </button>
          <button type="button" onClick={() => setFacingMode((f) => (f === 'environment' ? 'user' : 'environment'))} className="w-11 h-11 rounded-full bg-white/15 flex items-center justify-center cursor-pointer shrink-0" aria-label="Flip Camera" data-testid="flip-camera-btn"><RefreshCw className="w-4 h-4" /></button>
        </div>
      </div>
      {showHdSheet && <SendHdModalSheet eventId={eventId} hdCount={hdPending.length} hdTotalMB={hdTotalMB} onClose={() => setShowHdSheet(false)} onRefresh={refreshQueueList} />}
      {needsNamePrompt && <FallbackNameSheet eventId={eventId} guestName={guestName} setGuestName={setGuestName} onSaved={() => setNeedsNamePrompt(false)} />}
    </div>
  );
};
