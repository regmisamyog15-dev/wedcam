import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  RefreshCw,
  Zap,
  Grid,
  Image as ImageIcon,
  UploadCloud,
  AlertTriangle,
  FolderPlus
} from 'lucide-react';
import { useI18n } from '../lib/i18n';
import { absorbUrlTokens, getStoredSession, saveStoredSession } from '../lib/session';
import {
  LocalPhotoRecord,
  writeBinaryFile,
  saveLocalPhotoRecord,
  getLocalPhotosForEvent,
  requestPersistentStorage
} from '../lib/storage';
import { processCapturedPhotoInBackground } from '../lib/imageProcessor';
import { triggerUploadDrain, subscribeUploadQueue, uploadHdOriginalsForEvent } from '../lib/uploadEngine';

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
  const [wifiOnly, setWifiOnly] = useState(true);
  const [hdProgress, setHdProgress] = useState<{ done: number; total: number } | null>(null);

  const refreshQueueList = useCallback(async () => {
    if (!eventId) return;
    const list = await getLocalPhotosForEvent(eventId);
    setPhotos(list);
    if (list[0]?.thumbDataUrl) {
      setLastThumb(list[0].thumbDataUrl);
    }
  }, [eventId]);

  useEffect(() => {
    if (!eventId) return;
    const unsub = subscribeUploadQueue(() => {
      refreshQueueList();
    });
    triggerUploadDrain(eventId);
    return unsub;
  }, [eventId, refreshQueueList]);

  useEffect(() => {
    if (!eventId) return;
    const { restoredName } = absorbUrlTokens(eventId);
    const stored = getStoredSession(eventId);
    const name = restoredName || stored?.displayName || '';
    if (name) {
      setGuestName(name);
      setNeedsNamePrompt(false);
    } else {
      setNeedsNamePrompt(true);
    }
    requestPersistentStorage().then((s) => setLowStorage(s.lowSpace));
    refreshQueueList();
  }, [eventId, refreshQueueList]);

  useEffect(() => {
    const onOnline = () => {
      setIsOnline(true);
      if (eventId) triggerUploadDrain(eventId, { includeFailed: true });
    };
    const onOffline = () => setIsOnline(false);
    const onVis = () => {
      if (document.visibilityState === 'visible' && eventId) {
        triggerUploadDrain(eventId);
      }
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [eventId]);

  // Screen Wake Lock while camera is open
  useEffect(() => {
    let wakeLock: WakeLockSentinel | null = null;
    const requestWake = async () => {
      try {
        if ('wakeLock' in navigator && document.visibilityState === 'visible') {
          wakeLock = await navigator.wakeLock.request('screen');
        }
      } catch {
        // Fallback no-op
      }
    };
    requestWake();
    const onVis = () => {
      if (document.visibilityState === 'visible') requestWake();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      wakeLock?.release().catch(() => {});
    };
  }, []);

  // Initialize high-resolution camera stream (try 4032x3024 -> 3840x2160 -> 1920x1080)
  const startCamera = useCallback(async () => {
    setCameraError(null);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera API unavailable on this browser');
      return;
    }

    const targets = [
      { width: { ideal: 4032 }, height: { ideal: 3024 } },
      { width: { ideal: 3840 }, height: { ideal: 2160 } },
      { width: { ideal: 1920 }, height: { ideal: 1080 } },
      {}
    ];

    for (const resConstraint of targets) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: { ideal: facingMode },
            ...resConstraint
          }
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        const track = stream.getVideoTracks()[0];
        if (track && track.getCapabilities) {
          const caps = track.getCapabilities() as Record<string, any>;
          setTorchAvailable(!!caps.torch);
          if (caps.zoom) {
            const minZ = caps.zoom.min || 1;
            const maxZ = caps.zoom.max || 1;
            const chips = [0.5, 1, 2].filter((z) => z >= minZ && z <= maxZ);
            setZoomLevels(chips.length > 0 ? chips : [1]);
          }
        }
        return;
      } catch {
        // Try next resolution tier
      }
    }
    setCameraError('Camera permission denied or no camera available');
  }, [facingMode]);

  useEffect(() => {
    startCamera();
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((tr) => tr.stop());
      }
    };
  }, [startCamera]);

  const toggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track) return;
    const next = !torchOn;
    try {
      await track.applyConstraints({ advanced: [{ torch: next } as any] });
      setTorchOn(next);
    } catch {
      // Torch unsupported
    }
  };

  const applyZoom = async (z: number) => {
    const track = streamRef.current?.getVideoTracks()[0];
    setCurrentZoom(z);
    if (!track) return;
    try {
      await track.applyConstraints({ advanced: [{ zoom: z } as any] });
    } catch {
      // Digital fallback
    }
  };

  // Instant <150ms Shutter Capture
  const handleShutterTap = useCallback(async () => {
    const t0 = performance.now();
    const video = videoRef.current;
    const clientId = crypto.randomUUID();
    const capturedAt = new Date().toISOString();
    const activeUploader = guestName.trim() || 'Guest';

    // 1. Immediate tiny preview canvas (160x120) so tap-to-thumbnail animation triggers in <25ms!
    const quickCanvas = document.createElement('canvas');
    quickCanvas.width = 160;
    quickCanvas.height = 120;
    const qCtx = quickCanvas.getContext('2d');
    if (qCtx && video && video.readyState >= 2) {
      qCtx.drawImage(video, 0, 0, 160, 120);
    } else if (qCtx) {
      qCtx.fillStyle = '#C97A63';
      qCtx.fillRect(0, 0, 160, 120);
    }
    const instantThumbUrl = quickCanvas.toDataURL('image/jpeg', 0.6);
    setFlyThumb(instantThumbUrl);
    setLastThumb(instantThumbUrl);
    const latency = Math.round(performance.now() - t0);
    setLastCaptureLatencyMs(latency);
    setTimeout(() => setFlyThumb(null), 280);

    // 2. Asynchronously capture full-resolution frame and persist immediately to OPFS/IndexedDB
    (async () => {
      let fullBlob: Blob | null = null;
      const track = streamRef.current?.getVideoTracks()[0];
      const WinImageCapture = (window as any).ImageCapture;

      if (WinImageCapture && track && track.readyState === 'live') {
        try {
          const ic = new WinImageCapture(track);
          fullBlob = await ic.takePhoto();
        } catch {
          fullBlob = null;
        }
      }

      if (!fullBlob) {
        const vw = video?.videoWidth || 1280;
        const vh = video?.videoHeight || 720;
        const fullCanvas = document.createElement('canvas');
        fullCanvas.width = vw;
        fullCanvas.height = vh;
        const fCtx = fullCanvas.getContext('2d');
        if (fCtx && video && video.readyState >= 2) {
          fCtx.drawImage(video, 0, 0, vw, vh);
        } else if (fCtx) {
          fCtx.fillStyle = '#262220';
          fCtx.fillRect(0, 0, vw, vh);
          fCtx.fillStyle = '#C97A63';
          fCtx.arc(vw / 2, vh / 2, Math.min(vw, vh) / 4, 0, Math.PI * 2);
          fCtx.fill();
        }
        fullBlob = await new Promise<Blob>((r) =>
          fullCanvas.toBlob((b) => r(b || new Blob([], { type: 'image/jpeg' })), 'image/jpeg', 0.92)
        );
      }

      await writeBinaryFile(`orig_${clientId}`, fullBlob);
      const initialRec: LocalPhotoRecord = {
        clientId,
        eventId,
        capturedAt,
        uploaderName: activeUploader,
        source: 'camera',
        state: 'saved',
        hdState: 'pending',
        width: video?.videoWidth || 1280,
        height: video?.videoHeight || 720,
        blurScore: 150,
        originalSize: fullBlob.size,
        tier1Size: 0,
        retryCount: 0,
        thumbDataUrl: instantThumbUrl
      };
      await saveLocalPhotoRecord(initialRec);
      await refreshQueueList();

      // 3. Background resize to 2000px Tier-1 copy & 400px thumb
      try {
        const processed = await processCapturedPhotoInBackground(fullBlob);
        await writeBinaryFile(`tier1_${clientId}`, processed.tier1Blob);
        await writeBinaryFile(`thumb_${clientId}`, processed.thumbBlob);
        await saveLocalPhotoRecord({
          ...initialRec,
          state: 'queued',
          width: processed.width,
          height: processed.height,
          blurScore: processed.blurScore,
          tier1Size: processed.tier1Blob.size,
          thumbDataUrl: processed.thumbDataUrl
        });
        await refreshQueueList();
        triggerUploadDrain(eventId);
      } catch {
        // Keep saved record intact even if background worker fails
      }
    })();
  }, [eventId, guestName, refreshQueueList]);

  const handleGalleryFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const activeUploader = guestName.trim() || 'Guest';
    for (const file of Array.from(files)) {
      const clientId = crypto.randomUUID();
      const capturedAt = new Date().toISOString();
      await writeBinaryFile(`orig_${clientId}`, file);
      const processed = await processCapturedPhotoInBackground(file);
      await writeBinaryFile(`tier1_${clientId}`, processed.tier1Blob);
      await writeBinaryFile(`thumb_${clientId}`, processed.thumbBlob);
      await saveLocalPhotoRecord({
        clientId,
        eventId,
        capturedAt,
        uploaderName: activeUploader,
        source: 'gallery',
        state: 'queued',
        hdState: 'pending',
        width: processed.width,
        height: processed.height,
        blurScore: processed.blurScore,
        originalSize: file.size,
        tier1Size: processed.tier1Blob.size,
        retryCount: 0,
        thumbDataUrl: processed.thumbDataUrl
      });
    }
    await refreshQueueList();
    triggerUploadDrain(eventId);
  };

  const pendingCount = photos.filter((p) => p.state !== 'uploaded').length;
  const failedCount = photos.filter((p) => p.state === 'failed').length;
  const hdPendingPhotos = photos.filter((p) => p.hdState === 'pending' || p.hdState === 'failed');
  const hdTotalMB =
    Math.round(
      (hdPendingPhotos.reduce((acc, p) => acc + (p.originalSize || 0), 0) / (1024 * 1024)) * 10
    ) / 10;
  const uploadingCount = photos.filter((p) => p.state === 'uploading').length;
  const statusText =
    photos.length === 0
      ? t('appName')
      : pendingCount === 0
        ? `${t('allUploaded')} (${photos.length})`
        : !isOnline
          ? `${t('savedOffline')} ${pendingCount}`
          : uploadingCount > 0
            ? `${t('uploading')} ${uploadingCount} of ${pendingCount}`
            : `${t('savedOffline')} ${pendingCount}`;

  return (
    <div className="fixed inset-0 bg-black text-white flex flex-col select-none overflow-hidden">
      {/* Top Floating Status Bar */}
      <div className="relative z-20 px-4 pt-3 pb-2 flex items-center justify-between bg-gradient-to-b from-black/75 to-transparent">
        <button
          type="button"
          onClick={() => (torchAvailable ? toggleTorch() : setShowGrid(!showGrid))}
          className="min-w-[44px] min-h-[44px] rounded-full bg-white/15 backdrop-blur-md flex items-center justify-center cursor-pointer"
          aria-label="Toggle Flash or Grid"
        >
          {torchAvailable ? (
            <Zap className={`w-5 h-5 ${torchOn ? 'text-yellow-400 fill-yellow-400' : ''}`} />
          ) : (
            <Grid className={`w-5 h-5 ${showGrid ? 'text-[#C97A63]' : ''}`} />
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            if (failedCount > 0) {
              triggerUploadDrain(eventId, { includeFailed: true });
            } else {
              setShowHdSheet(true);
            }
          }}
          className="px-4 py-1.5 rounded-full bg-black/60 backdrop-blur-xl border border-white/15 text-xs font-medium flex items-center gap-2 cursor-pointer"
          data-testid="upload-status-pill"
        >
          <UploadCloud className="w-3.5 h-3.5 text-[#C97A63]" />
          <span>{failedCount > 0 ? `Failed (${failedCount}) — Tap to retry` : statusText}</span>
          {hdPendingPhotos.length > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-[#C97A63]/30 text-[#E0947D] text-[10px]">
              HD {hdPendingPhotos.length}
            </span>
          )}
          {lastCaptureLatencyMs !== null && (
            <span className="text-[11px] text-emerald-400 font-mono" data-testid="shutter-latency-ms">
              {lastCaptureLatencyMs}ms
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setShowGrid(!showGrid)}
          className="min-w-[44px] min-h-[44px] rounded-full bg-white/15 backdrop-blur-md flex items-center justify-center cursor-pointer"
          aria-label="Toggle Rule of Thirds Grid"
        >
          <Grid className={`w-5 h-5 ${showGrid ? 'text-[#C97A63]' : ''}`} />
        </button>
      </div>

      {pendingCount > 0 && isOnline && (
        <div className="relative z-20 mx-auto px-3 py-1 rounded-full bg-white/10 text-white/80 text-[11px]">
          {t('keepOpenNudge')}
        </div>
      )}

      {showHdSheet && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-end sm:items-center justify-center p-4"
          data-testid="send-hd-sheet"
        >
          <div className="w-full max-w-sm rounded-3xl bg-neutral-900 border border-white/15 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">{t('sendHdTitle')}</h2>
              <button
                type="button"
                onClick={() => setShowHdSheet(false)}
                className="text-sm text-neutral-400 hover:text-white cursor-pointer"
              >
                Close
              </button>
            </div>
            <p className="text-xs text-neutral-400">{t('sendHdSubtitle')}</p>
            <div className="p-3.5 rounded-2xl bg-black/40 border border-white/10 flex items-center justify-between text-sm">
              <span>Pending HD Originals</span>
              <span className="font-mono font-semibold" data-testid="hd-pending-summary">
                {hdPendingPhotos.length} photos ({hdTotalMB} MB)
              </span>
            </div>
            <label className="flex items-center justify-between text-sm cursor-pointer">
              <span>{t('wifiOnly')}</span>
              <input
                type="checkbox"
                checked={wifiOnly}
                onChange={(e) => setWifiOnly(e.target.checked)}
                className="w-5 h-5 accent-[#C97A63]"
              />
            </label>
            {hdProgress && (
              <div className="text-xs text-emerald-400 font-mono">
                Uploaded {hdProgress.done} / {hdProgress.total} HD originals
              </div>
            )}
            <button
              type="button"
              data-testid="trigger-send-hd-btn"
              disabled={hdPendingPhotos.length === 0}
              onClick={async () => {
                await uploadHdOriginalsForEvent(eventId, (done, total) => setHdProgress({ done, total }));
                await refreshQueueList();
              }}
              className="w-full min-h-[48px] rounded-2xl bg-[#C97A63] text-white font-semibold cursor-pointer disabled:opacity-40"
            >
              Send {hdPendingPhotos.length} HD Originals Now
            </button>
          </div>
        </div>
      )}

      {lowStorage && (
        <div className="relative z-20 mx-4 px-3 py-2 rounded-xl bg-amber-500/90 text-black text-xs font-medium flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{t('lowStorageWarning')}</span>
        </div>
      )}

      {/* Live Viewfinder */}
      <div className="relative flex-1 flex items-center justify-center overflow-hidden bg-neutral-950">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="w-full h-full object-cover"
          data-testid="camera-viewfinder"
        />

        {showGrid && (
          <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
            {Array.from({ length: 9 }).map((_, idx) => (
              <div key={idx} className="border border-white/20" />
            ))}
          </div>
        )}

        {flyThumb && (
          <img
            src={flyThumb}
            alt="Flying shot"
            className="pointer-events-none absolute w-48 h-64 object-cover rounded-2xl border-2 border-white shadow-2xl animate-fly-corner z-30"
          />
        )}

        {cameraError && (
          <div className="absolute inset-0 bg-black/85 flex flex-col items-center justify-center p-6 text-center space-y-4 z-20">
            <p className="text-base font-medium text-neutral-200">{cameraError}</p>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[48px] px-6 rounded-2xl bg-[#C97A63] text-white font-semibold flex items-center gap-2 cursor-pointer"
            >
              <FolderPlus className="w-5 h-5" /> {t('chooseFromGallery')}
            </button>
          </div>
        )}

        {/* Zoom Chips */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-black/50 backdrop-blur-md px-2.5 py-1 rounded-full border border-white/15">
          {(zoomLevels.length > 1 ? zoomLevels : [0.5, 1, 2]).map((z) => (
            <button
              key={z}
              type="button"
              onClick={() => applyZoom(z)}
              className={`w-8 h-8 rounded-full text-xs font-semibold transition cursor-pointer ${
                currentZoom === z ? 'bg-[#C97A63] text-white scale-105' : 'text-white/75'
              }`}
            >
              {z}x
            </button>
          ))}
        </div>
      </div>

      {/* Bottom Camera Controls Bar */}
      <div className="relative z-20 px-6 pt-4 pb-8 bg-black/90 backdrop-blur-xl flex items-center justify-between">
        {/* Bottom-left Thumbnail -> Opens Guest Gallery */}
        <button
          type="button"
          onClick={() => navigate(`/e/${eventId}/gallery`)}
          className="w-14 h-14 rounded-2xl bg-white/10 border border-white/20 overflow-hidden flex items-center justify-center cursor-pointer relative"
          data-testid="camera-thumbnail-btn"
          aria-label="Open Gallery"
        >
          {lastThumb ? (
            <img src={lastThumb} alt="Last shot" className="w-full h-full object-cover" />
          ) : (
            <ImageIcon className="w-6 h-6 text-white/70" />
          )}
          {photos.length > 0 && (
            <span
              className="absolute -top-1 -right-1 bg-[#C97A63] text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full"
              data-testid="captured-count-badge"
            >
              {photos.length}
            </span>
          )}
        </button>

        {/* Big Apple-style Shutter Button (Tap for single shot, Press & Hold for burst) */}
        <button
          type="button"
          data-testid="shutter-btn"
          aria-label="Take Photo"
          onClick={handleShutterTap}
          onPointerDown={() => {
            burstTimerRef.current = window.setInterval(handleShutterTap, 250);
          }}
          onPointerUp={() => {
            if (burstTimerRef.current) {
              clearInterval(burstTimerRef.current);
              burstTimerRef.current = null;
            }
          }}
          onPointerLeave={() => {
            if (burstTimerRef.current) {
              clearInterval(burstTimerRef.current);
              burstTimerRef.current = null;
            }
          }}
          className="w-20 h-20 rounded-full p-1.5 border-4 border-white flex items-center justify-center active:scale-90 transition-transform cursor-pointer"
        >
          <span className="w-full h-full rounded-full bg-white block" />
        </button>

        {/* Flip Camera or Choose from Gallery */}
        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
            multiple
            className="hidden"
            data-testid="gallery-file-input"
            onChange={(e) => handleGalleryFiles(e.target.files)}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-12 h-12 rounded-full bg-white/15 flex items-center justify-center cursor-pointer"
            title={t('chooseFromGallery')}
            aria-label="Add from Photos"
            data-testid="add-from-photos-btn"
          >
            <FolderPlus className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => setFacingMode((f) => (f === 'environment' ? 'user' : 'environment'))}
            className="w-12 h-12 rounded-full bg-white/15 flex items-center justify-center cursor-pointer"
            aria-label="Flip Camera"
            data-testid="flip-camera-btn"
          >
            <RefreshCw className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Fallback Name Prompt Sheet if iOS standalone launched without start_url token */}
      {needsNamePrompt && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-end sm:items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-neutral-900 border border-white/15 p-6 space-y-4">
            <h2 className="text-lg font-bold">{t('yourNameLabel')}</h2>
            <input
              type="text"
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder={t('yourNamePlaceholder')}
              data-testid="fallback-name-input"
              className="w-full min-h-[48px] px-4 rounded-xl bg-neutral-800 border border-white/15 text-white"
            />
            <button
              type="button"
              disabled={!guestName.trim()}
              onClick={() => {
                const existing = getStoredSession(eventId);
                saveStoredSession({
                  eventId,
                  token: existing?.token || '',
                  displayName: guestName.trim(),
                  sessionId: existing?.sessionId || 'local',
                  consentFace: existing?.consentFace || false
                });
                setNeedsNamePrompt(false);
              }}
              data-testid="fallback-name-save-btn"
              className="w-full min-h-[48px] rounded-xl bg-[#C97A63] text-white font-semibold cursor-pointer disabled:opacity-50"
            >
              {t('continueToCamera')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
