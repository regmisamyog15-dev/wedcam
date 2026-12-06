import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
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
  Sparkles,
  Heart,
  X,
  Download,
  Share2
} from 'lucide-react';
import { useI18n } from '../lib/i18n';
import { absorbUrlTokens, getLockedDeviceIdentity, getStoredSession, isStandaloneMode } from '../lib/session';
import { useResolvedEventId } from '../lib/useResolvedEventId';
import { AddToHomePopup } from '../components/AddToHomePopup';
import { KeepPhoneOnNotice } from '../components/KeepPhoneOnNotice';
import { usePwaInstall, openIosShareSheet } from '../lib/pwaInstall';
import {
  LocalPhotoRecord,
  getLocalPhotosForEvent,
  deleteLocalPhotoRecord,
  requestPersistentStorage
} from '../lib/storage';
import { triggerUploadDrain, subscribeUploadQueue } from '../lib/uploadEngine';
import {
  computeAspectCrop,
  persistCameraShotInBackground,
  importGalleryFilesToQueue
} from '../lib/cameraCapture';
import { capturePhotoBoothStrip } from '../lib/photoBooth';
import {
  MAX_VIDEO_RECORD_SECONDS,
  LiveVideoRecorderHandle,
  RecordedVideoResult,
  formatRecordingDuration,
  isLiveVideoRecordingSupported,
  startLiveVideoRecording
} from '../lib/videoRecorder';
import {
  FilmFilterId,
  FILM_FILTERS,
  ISPY_MISSIONS,
  formatVintageDateTimeStamp,
  playMechanicalShutterSound
} from '../lib/cameraEffects';
import {
  DogFacePose,
  ensureDogTrackerReady,
  detectDogFacesFromVideo,
  smoothDogPoses,
  drawSnapchatDogOverlay
} from '../lib/dogFilterEngine';
import { SendHdModalSheet, FallbackNameSheet } from '../components/CameraSheets';
import { InstantStoryViewer, StorySlide } from '../components/InstantStoryViewer';
import { isHandheldDevice } from '../lib/deviceDetect';
import { HandheldCameraGate } from '../components/HandheldCameraGate';
import { VoiceGuidePill } from '../components/VoiceGuidePill';
import { CameraFilterOverlays, QuartzLedStamp } from '../components/CameraFilterOverlays';
import { acquireFastCameraStream, consumePrewarmedStream } from '../lib/cameraPrewarm';
import { preloadGalleryPage } from '../App';

export const InstantCameraPage: React.FC = () => {
  const { eventId, isVanityRoute } = useResolvedEventId();
  const navigate = useNavigate();
  const backPath = isVanityRoute ? '/join' : `/w/${eventId}`;
  const albumPath = isVanityRoute ? '/photos' : `/w/${eventId}/album`;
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
  const dogCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const dogPosesRef = useRef<DogFacePose[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const burstTimerRef = useRef<number | null>(null);
  const burstDelayRef = useRef<number | null>(null);
  const burstFiredRef = useRef<boolean>(false);
  const cameraStartSeqRef = useRef<number>(0);
  const shutterCooldownUntilRef = useRef<number>(0);
  const hardwareZoomRangeRef = useRef<{ min: number; max: number } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const nativeVideoInputRef = useRef<HTMLInputElement | null>(null);
  const videoRecorderRef = useRef<LiveVideoRecorderHandle | null>(null);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [showGrid, setShowGrid] = useState(false);
  const [flashOn, setFlashOn] = useState(false);
  const [torchAvailable, setTorchAvailable] = useState(false);
  const [screenFlashActive, setScreenFlashActive] = useState(false);
  const [shutterBlink, setShutterBlink] = useState(false);
  const [zoomLevels, setZoomLevels] = useState<number[]>([1, 1.5, 2]);
  const [currentZoom, setCurrentZoom] = useState(1);
  const [digitalZoom, setDigitalZoom] = useState(1);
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

  // Curated 4 Filters (Vintage + Time, Viral Dog, Vivid, B&W) + Normal, swipeable like Instants
  const [activeMoment, setActiveMoment] = useState<string>('Reception');
  const [ownerCustomTags, setOwnerCustomTags] = useState<string[]>([]);
  const [cameraMode, setCameraMode] = useState<'photo' | 'video' | 'booth'>('photo');
  const [isRecordingVideo, setIsRecordingVideo] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [activeFilter, setActiveFilter] = useState<FilmFilterId>('natural');
  const [polaroidFrame, setPolaroidFrame] = useState(false);
  const [ispyIndex, setIspyIndex] = useState(0);
  const [boothStep, setBoothStep] = useState<number | null>(null);
  const [boothCountdown, setBoothCountdown] = useState<number | null>(null);
  const [boothJustClicked, setBoothJustClicked] = useState(false);
  const [boothFlashCount, setBoothFlashCount] = useState(0);
  const [showToolsTray, setShowToolsTray] = useState(false);

  // Instants-style UX polish: live retro date+time, center swipe HUD, "Use Vintage" popup, Dog AR state
  const [liveVintageStamp, setLiveVintageStamp] = useState(() => formatVintageDateTimeStamp());
  const [filterToast, setFilterToast] = useState<string | null>(null);
  const [showVintagePopup, setShowVintagePopup] = useState(() => {
    try {
      return sessionStorage.getItem('wc_vintage_prompt_seen') !== '1';
    } catch {
      return true;
    }
  });
  const [dogModelReady, setDogModelReady] = useState(false);
  const [dogFaceDetected, setDogFaceDetected] = useState(false);
  const [showSeeLikesHook, setShowSeeLikesHook] = useState(false);
  const [showCameraAddHome, setShowCameraAddHome] = useState(false);
  const prevUploadedRef = useRef<number>(0);
  const { canOneClickInstall, isInstalled, triggerInstall } = usePwaInstall();

  const handlePinFromCamera = async () => {
    if (canOneClickInstall) {
      const outcome = await triggerInstall();
      if (outcome !== 'unavailable') return;
    }
    openIosShareSheet();
    setShowCameraAddHome(true);
  };

  const handleShareTableFromCamera = async () => {
    const stored = getStoredSession(eventId);
    const shareUrl = `${window.location.origin}/w/${eventId}${stored?.token ? `?t=${encodeURIComponent(stored.token)}` : ''}`;
    const text =
      lang === 'ne'
        ? '📸 हाम्रो विवाह क्यामेरामा जोडिनुहोस् — एप डाउनलोड पर्दैन, सिधै फोटो र ४-स्ट्रिप बुथ खिच्नुहोस्!'
        : '📸 Snap candid photos & 4-Strip Photo Booth shots at this wedding — no app or login needed!';
    if (navigator.share) {
      try {
        await navigator.share({ title: 'WedCam Wedding Camera', text, url: shareUrl });
        return;
      } catch {
        // Fall back to WhatsApp
      }
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(`${text} ${shareUrl}`)}`, '_blank', 'noopener,noreferrer');
  };

  const clearBurstTimers = useCallback(() => {
    if (burstDelayRef.current) {
      window.clearTimeout(burstDelayRef.current);
      burstDelayRef.current = null;
    }
    if (burstTimerRef.current) {
      window.clearInterval(burstTimerRef.current);
      burstTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearBurstTimers();
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, [clearBurstTimers]);

  useEffect(() => {
    if (!eventId) return;
    fetch(`/api/events/${eventId}`)
      .then((res) =>
        res.ok ? (res.json() as Promise<{ event?: { custom_tags?: string[] } }>) : null
      )
      .then((data) => {
        const tags = Array.isArray(data?.event?.custom_tags)
          ? data.event.custom_tags
              .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
              .slice(0, 3)
          : [];
        if (tags.length > 0) {
          setOwnerCustomTags(tags);
          setActiveMoment((cur) => (tags.includes(cur) ? cur : tags[0]));
        }
      })
      .catch(() => {
        /* offline */
      });
  }, [eventId]);

  const handleSelectGalleryFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const MAX_VIDEO_BYTES = 25 * 1024 * 1024;
    const validFiles: File[] = [];
    let skippedTooBig = 0;
    for (const f of Array.from(files)) {
      const isVid =
        (f.type && f.type.toLowerCase().startsWith('video/')) ||
        /\.(mp4|mov|webm|m4v)$/i.test(f.name || '');
      if (isVid && f.size > MAX_VIDEO_BYTES) {
        skippedTooBig++;
        continue;
      }
      validFiles.push(f);
    }
    if (skippedTooBig > 0) {
      setFilterToast(
        lang === 'ne' ? 'भिडियो २५ MB भन्दा सानो हुनुपर्छ' : 'Videos must be 25 MB or smaller'
      );
      window.setTimeout(() => setFilterToast(null), 2800);
    }
    if (validFiles.length === 0) return;
    const dt = new DataTransfer();
    validFiles.forEach((f) => dt.items.add(f));
    await importGalleryFilesToQueue(eventId, guestName || 'Guest', dt.files, refreshQueueList);
  };

  const selectFilter = useCallback(
    (nextId: FilmFilterId, opts?: { silentToast?: boolean }) => {
      setActiveFilter(nextId);
      if (nextId !== 'natural') {
        setShowVintagePopup(false);
        try {
          sessionStorage.setItem('wc_vintage_prompt_seen', '1');
        } catch {
          /* ignore */
        }
      }
      if (!opts?.silentToast) {
        const preset = FILM_FILTERS.find((f) => f.id === nextId);
        if (preset) {
          const text = `${preset.badge ? `${preset.badge} ` : ''}${lang === 'ne' ? preset.labelNe : preset.labelEn}`;
          setFilterToast(text);
          if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
          toastTimerRef.current = window.setTimeout(() => setFilterToast(null), 900);
        }
      }
      if (navigator.vibrate) {
        try {
          navigator.vibrate(8);
        } catch {
          /* ignore */
        }
      }
    },
    [lang]
  );

  const stepFilter = useCallback(
    (delta: 1 | -1) => {
      const idx = FILM_FILTERS.findIndex((f) => f.id === activeFilter);
      const nextIdx = (idx + delta + FILM_FILTERS.length) % FILM_FILTERS.length;
      selectFilter(FILM_FILTERS[nextIdx].id);
    },
    [activeFilter, selectFilter]
  );

  // Live clock for Instagram Instants Vintage retro timestamp (updates every 15s)
  useEffect(() => {
    if (activeFilter !== 'vintage') return;
    setLiveVintageStamp(formatVintageDateTimeStamp());
    const id = window.setInterval(() => setLiveVintageStamp(formatVintageDateTimeStamp()), 15000);
    return () => window.clearInterval(id);
  }, [activeFilter]);

  // Keyboard arrow swipe support on Mac/laptops
  useEffect(() => {
    if (!canUseCamera) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (storyOpen || showHdSheet || needsNamePrompt) return;
      if (e.key === 'ArrowRight') stepFilter(1);
      else if (e.key === 'ArrowLeft') stepFilter(-1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [canUseCamera, storyOpen, showHdSheet, needsNamePrompt, stepFilter]);

  // Real-time Viral Snapchat Dog Filter face tracking & non-blocking overlay renderer
  useEffect(() => {
    if (activeFilter !== 'dog' || !canUseCamera) {
      dogPosesRef.current = [];
      setDogFaceDetected(false);
      const c = dogCanvasRef.current;
      if (c) {
        const ctx = c.getContext('2d');
        ctx?.clearRect(0, 0, c.width, c.height);
      }
      return;
    }

    let cancelled = false;
    let rafId = 0;
    let detectTimer = 0;
    let lastHadPoses = false;

    ensureDogTrackerReady().then((api) => {
      if (!cancelled && api) setDogModelReady(true);
    });

    const runDetect = async () => {
      if (cancelled) return;
      if (performance.now() < shutterCooldownUntilRef.current || !videoRef.current || videoRef.current.readyState < 2) {
        detectTimer = window.setTimeout(runDetect, 160);
        return;
      }
      try {
        const found = await detectDogFacesFromVideo(videoRef.current);
        if (!cancelled) {
          dogPosesRef.current = smoothDogPoses(dogPosesRef.current, found, 0.45);
          setDogFaceDetected(dogPosesRef.current.length > 0);
        }
      } catch {
        // Ignore transient tracking error
      }
      if (!cancelled) {
        detectTimer = window.setTimeout(runDetect, 150);
      }
    };
    detectTimer = window.setTimeout(runDetect, 120);

    const renderLoop = (now: number) => {
      if (cancelled) return;
      const canvas = dogCanvasRef.current;
      const video = videoRef.current;
      const hasPoses = dogPosesRef.current.length > 0;
      if (canvas && video && (hasPoses || lastHadPoses)) {
        const rect = canvas.getBoundingClientRect();
        const cw = Math.max(1, Math.round(rect.width));
        const ch = Math.max(1, Math.round(rect.height));
        if (canvas.width !== cw || canvas.height !== ch) {
          canvas.width = cw;
          canvas.height = ch;
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, cw, ch);
          if (hasPoses) {
            drawSnapchatDogOverlay(ctx, cw, ch, dogPosesRef.current, {
              mirrorX: facingMode === 'user',
              timeMs: now,
              videoWidth: video.videoWidth || cw,
              videoHeight: video.videoHeight || ch,
              objectCover: true
            });
          }
        }
        lastHadPoses = hasPoses;
      }
      rafId = window.requestAnimationFrame(renderLoop);
    };
    rafId = window.requestAnimationFrame(renderLoop);

    return () => {
      cancelled = true;
      window.clearTimeout(detectTimer);
      window.cancelAnimationFrame(rafId);
    };
  }, [activeFilter, canUseCamera, facingMode]);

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
    const { restoredName, lockedProfile } = absorbUrlTokens(eventId);
    const stored = getStoredSession(eventId);
    const name = lockedProfile?.displayName || restoredName || stored?.displayName || '';
    setGuestName(name);
    setNeedsNamePrompt(!name);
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
      if (document.visibilityState === 'visible' && eventId) triggerUploadDrain(eventId);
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

  useEffect(() => {
    if (!canUseCamera) return;
    let wakeLock: WakeLockSentinel | null = null;
    if ('wakeLock' in navigator && document.visibilityState === 'visible') {
      navigator.wakeLock
        .request('screen')
        .then((w) => {
          wakeLock = w;
        })
        .catch(() => {});
    }
    return () => {
      wakeLock?.release().catch(() => {});
    };
  }, [canUseCamera]);

  const startCamera = useCallback(async () => {
    if (!canUseCamera) return;
    const seq = ++cameraStartSeqRef.current;
    setCameraError(null);
    streamRef.current?.getTracks().forEach((tr) => tr.stop());
    streamRef.current = null;
    hardwareZoomRangeRef.current = null;
    setCurrentZoom(1);
    setDigitalZoom(1);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera API unavailable');
      return;
    }

    // 1. Hand off already-warmed stream in 0ms if booted on GuestInstallPage, else fast single-shot acquisition
    const stream =
      (await consumePrewarmedStream(facingMode)) || (await acquireFastCameraStream(facingMode));

    // Bail out if user flipped camera or unmounted while getUserMedia was pending
    if (seq !== cameraStartSeqRef.current) {
      stream?.getTracks().forEach((tr) => tr.stop());
      return;
    }

    if (!stream) {
      setCameraError('Camera permission denied or no camera available');
      return;
    }

    streamRef.current = stream;
    if (videoRef.current) {
      videoRef.current.srcObject = stream;
      await videoRef.current.play().catch(() => {});
    }
    const track = stream.getVideoTracks()[0];
    const caps = (track?.getCapabilities ? track.getCapabilities() : {}) as Record<string, any>;
    setTorchAvailable(!!caps.torch);
    if (caps.zoom && typeof caps.zoom.min === 'number' && typeof caps.zoom.max === 'number') {
      hardwareZoomRangeRef.current = { min: caps.zoom.min, max: caps.zoom.max };
      const chips = [0.5, 1, 2].filter((z) => z >= caps.zoom.min && z <= caps.zoom.max);
      setZoomLevels(chips.length >= 2 ? chips : [1, 1.5, 2]);
    } else {
      setZoomLevels([1, 1.5, 2]);
    }
  }, [facingMode, canUseCamera]);

  const handleSelectZoom = useCallback(async (z: number) => {
    setCurrentZoom(z);
    const track = streamRef.current?.getVideoTracks()[0];
    const range = hardwareZoomRangeRef.current;
    if (track && range && z >= range.min && z <= range.max) {
      try {
        await track.applyConstraints({ advanced: [{ zoom: z } as any] });
        setDigitalZoom(1);
        return;
      } catch {
        // Fall through to smooth CSS + crop digital zoom
      }
    }
    setDigitalZoom(Math.max(1, z));
  }, []);

  useEffect(() => {
    startCamera();
    // Preload Gallery chunk quietly during idle time so switching to Album is instant
    const idleTimer = window.setTimeout(() => preloadGalleryPage(), 1200);
    return () => {
      cameraStartSeqRef.current++;
      window.clearTimeout(idleTimer);
      streamRef.current?.getTracks().forEach((tr) => tr.stop());
    };
  }, [startCamera]);

  const handleToggleFlash = async () => {
    const next = !flashOn;
    setFlashOn(next);
    const track = streamRef.current?.getVideoTracks()[0];
    if (track && torchAvailable && facingMode === 'environment') {
      try {
        await track.applyConstraints({ advanced: [{ torch: next } as any] });
      } catch {
        /* fallback to screen flash */
      }
    }
  };

  const persistRecordedVideoResult = useCallback(
    async (res: RecordedVideoResult | null) => {
      videoRecorderRef.current = null;
      setIsRecordingVideo(false);
      setRecordingSeconds(0);
      if (!res || res.blob.size === 0) return;

      const lockedName = getLockedDeviceIdentity()?.displayName || guestName.trim() || 'Guest';
      if (res.thumbDataUrl) {
        setFlyThumb(res.thumbDataUrl);
        setLastThumb(res.thumbDataUrl);
        window.setTimeout(() => setFlyThumb(null), 280);
      }
      setFilterToast(
        lang === 'ne'
          ? `भिडियो सेभ भयो (${formatRecordingDuration(res.durationSeconds)})`
          : `Video saved (${formatRecordingDuration(res.durationSeconds)})`
      );
      window.setTimeout(() => setFilterToast(null), 2400);

      await persistCameraShotInBackground({
        eventId,
        clientId: crypto.randomUUID(),
        capturedAt: new Date().toISOString(),
        uploaderName: lockedName,
        instantThumbUrl: res.thumbDataUrl,
        video: videoRef.current,
        stream: streamRef.current,
        moment: activeMoment,
        customBlob: res.blob,
        onUpdated: refreshQueueList
      });
    },
    [eventId, guestName, activeMoment, lang, refreshQueueList]
  );

  const handleVideoRecordToggle = useCallback(async () => {
    if (videoRecorderRef.current) {
      const activeHandle = videoRecorderRef.current;
      const result = await activeHandle.stop();
      await persistRecordedVideoResult(result);
      return;
    }

    if (!isLiveVideoRecordingSupported() || !streamRef.current) {
      nativeVideoInputRef.current?.click();
      return;
    }

    try {
      setRecordingSeconds(0);
      setIsRecordingVideo(true);
      const handle = await startLiveVideoRecording({
        videoStream: streamRef.current,
        videoEl: videoRef.current,
        mirrorX: facingMode === 'user',
        maxSeconds: MAX_VIDEO_RECORD_SECONDS,
        onTick: (sec) => setRecordingSeconds(sec),
        onAutoStop: (res) => {
          void persistRecordedVideoResult(res);
        }
      });
      videoRecorderRef.current = handle;
    } catch {
      videoRecorderRef.current = null;
      setIsRecordingVideo(false);
      setRecordingSeconds(0);
      nativeVideoInputRef.current?.click();
    }
  }, [facingMode, persistRecordedVideoResult]);

  useEffect(() => {
    return () => {
      if (videoRecorderRef.current) {
        videoRecorderRef.current.cancel();
        videoRecorderRef.current = null;
      }
    };
  }, []);

  const handleShutterTap = useCallback(async () => {
    if (cameraMode === 'video') {
      await handleVideoRecordToggle();
      return;
    }
    shutterCooldownUntilRef.current = performance.now() + 350;
    const lockedName = getLockedDeviceIdentity()?.displayName || guestName.trim() || 'Guest';
    const videoEl = videoRef.current;
    const rect = videoEl?.getBoundingClientRect();
    const viewfinderAspect =
      rect && rect.width > 20 && rect.height > 20 ? rect.width / rect.height : undefined;

    if (cameraMode === 'booth') {
      if (boothStep !== null) return;
      try {
        const triggerBoothShotFlash = async () => {
          playMechanicalShutterSound();
          // Full-screen bright white flash to clearly show the shot clicked after 3-2-1
          setBoothFlashCount((c) => c + 1);
          setScreenFlashActive(true);
          const track = streamRef.current?.getVideoTracks()[0];
          const useTorch = Boolean(track && torchAvailable && facingMode === 'environment');
          if (useTorch && track) {
            try {
              await track.applyConstraints({ advanced: [{ torch: true } as any] });
            } catch {
              /* screen flash still fires */
            }
          }
          window.setTimeout(() => {
            setScreenFlashActive(false);
            if (useTorch && track && !flashOn) {
              void track.applyConstraints({ advanced: [{ torch: false } as any] }).catch(() => {});
            }
          }, 320);
        };

        const { blob, thumbDataUrl } = await capturePhotoBoothStrip(videoEl, {
          footerTitle: `${activeMoment} • ${lockedName}`,
          filterId: activeFilter,
          mirrorX: facingMode === 'user',
          digitalZoom,
          targetAspect: viewfinderAspect,
          getDogPoses: () => [...dogPosesRef.current],
          countdownStepMs: 1000,
          onProgress: ({ shot, countdown, justClicked }) => {
            setBoothStep(shot);
            setBoothCountdown(countdown);
            setBoothJustClicked(Boolean(justClicked));
          },
          onShotFlash: triggerBoothShotFlash
        });
        setBoothStep(null);
        setBoothCountdown(null);
        setBoothJustClicked(false);
        setFlyThumb(thumbDataUrl);
        setLastThumb(thumbDataUrl);
        window.setTimeout(() => setFlyThumb(null), 280);
        await persistCameraShotInBackground({
          eventId,
          clientId: crypto.randomUUID(),
          capturedAt: new Date().toISOString(),
          uploaderName: lockedName,
          instantThumbUrl: thumbDataUrl,
          video: videoEl,
          stream: streamRef.current,
          moment: activeMoment,
          customBlob: blob,
          onUpdated: refreshQueueList
        });
      } catch {
        setBoothStep(null);
        setBoothCountdown(null);
        setBoothJustClicked(false);
      }
      return;
    }

    playMechanicalShutterSound();
    setShutterBlink(true);
    window.setTimeout(() => setShutterBlink(false), 110);
    if (flashOn && (facingMode === 'user' || !torchAvailable)) {
      setScreenFlashActive(true);
      window.setTimeout(() => setScreenFlashActive(false), 200);
    }

    const t0 = performance.now();
    const rawW = videoEl?.videoWidth || 1280;
    const rawH = videoEl?.videoHeight || 720;
    const thumbCrop = computeAspectCrop(rawW, rawH, viewfinderAspect, digitalZoom, 180);
    const quickCanvas = document.createElement('canvas');
    quickCanvas.width = thumbCrop.outW;
    quickCanvas.height = thumbCrop.outH;
    const qCtx = quickCanvas.getContext('2d');
    const filterPreset = FILM_FILTERS.find((f) => f.id === activeFilter) || FILM_FILTERS[0];
    if (qCtx && videoEl && videoEl.readyState >= 2 && videoEl.videoWidth > 0 && videoEl.videoHeight > 0) {
      qCtx.save();
      if (filterPreset.cssFilter !== 'none' && 'filter' in qCtx) {
        qCtx.filter = filterPreset.cssFilter;
      }
      if (facingMode === 'user') {
        qCtx.translate(thumbCrop.outW, 0);
        qCtx.scale(-1, 1);
      }
      qCtx.drawImage(
        videoEl,
        thumbCrop.sx,
        thumbCrop.sy,
        thumbCrop.sw,
        thumbCrop.sh,
        0,
        0,
        thumbCrop.outW,
        thumbCrop.outH
      );
      qCtx.restore();
    } else if (qCtx) {
      qCtx.fillStyle = '#C97A63';
      qCtx.fillRect(0, 0, thumbCrop.outW, thumbCrop.outH);
    }
    const instantThumbUrl = quickCanvas.toDataURL('image/jpeg', 0.6);
    setFlyThumb(instantThumbUrl);
    setLastThumb(instantThumbUrl);
    setLastCaptureLatencyMs(Math.round(performance.now() - t0));
    window.setTimeout(() => setFlyThumb(null), 280);

    const posesSnapshot = activeFilter === 'dog' ? [...dogPosesRef.current] : undefined;

    void persistCameraShotInBackground({
      eventId,
      clientId: crypto.randomUUID(),
      capturedAt: new Date().toISOString(),
      uploaderName: lockedName,
      instantThumbUrl,
      video: videoEl,
      stream: streamRef.current,
      moment: activeMoment,
      filterId: activeFilter,
      polaroidFrame,
      dogPoses: posesSnapshot,
      mirrorX: facingMode === 'user',
      digitalZoom,
      targetAspect: viewfinderAspect,
      onUpdated: refreshQueueList
    }).catch(() => {});
  }, [
    eventId,
    guestName,
    refreshQueueList,
    cameraMode,
    boothStep,
    activeMoment,
    activeFilter,
    polaroidFrame,
    flashOn,
    facingMode,
    torchAvailable,
    digitalZoom,
    handleVideoRecordToggle
  ]);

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
  const uploadedCount = photos.filter((p) => p.state === 'uploaded').length;
  const failedCount = photos.filter((p) => p.state === 'failed').length;

  // Show a glowing "See your likes here" hook right after a shot finishes uploading
  useEffect(() => {
    if (uploadedCount > prevUploadedRef.current) {
      prevUploadedRef.current = uploadedCount;
      setShowSeeLikesHook(true);
      const tId = window.setTimeout(() => setShowSeeLikesHook(false), 7000);
      return () => window.clearTimeout(tId);
    }
    prevUploadedRef.current = uploadedCount;
  }, [uploadedCount]);
  const uploadingCount = photos.filter((p) => p.state === 'uploading').length;
  const hdPending = photos.filter((p) => p.hdState === 'pending' || p.hdState === 'failed');
  const hdTotalMB = Math.round((hdPending.reduce((a, p) => a + (p.originalSize || 0), 0) / 1048576) * 10) / 10;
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
    <div
      className="fixed inset-0 bg-black text-white flex flex-col select-none overflow-hidden"
      data-booth-flashes={boothFlashCount}
      data-testid="instant-camera-root"
    >
      <KeepPhoneOnNotice pendingCount={pendingCount} isOnline={isOnline} />

      {/* Bright Full-Screen White Flash Overlay (Photo Booth & Selfie Flash) */}
      {screenFlashActive && (
        <div
          data-testid="camera-flash-overlay"
          className="fixed inset-0 z-[60] bg-white pointer-events-none"
        />
      )}

      {/* Minimal Top Bar (Back + Live Upload Status Pill + Voice Guide) */}
      <div className="relative z-20 px-4 pt-3 pb-2 flex items-center justify-between bg-gradient-to-b from-black/75 to-transparent">
        <button
          type="button"
          onClick={() => navigate(backPath)}
          className="w-9 h-9 rounded-full bg-black/45 backdrop-blur-md flex items-center justify-center cursor-pointer active:scale-90 transition"
          data-testid="camera-back-btn"
          aria-label="Back"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={() =>
            failedCount > 0 ? triggerUploadDrain(eventId, { includeFailed: true }) : setShowHdSheet(true)
          }
          className="px-3.5 py-1.5 rounded-full bg-black/50 backdrop-blur-xl border border-white/15 text-[11px] font-medium flex items-center gap-1.5 cursor-pointer"
          data-testid="upload-status-pill"
        >
          <UploadCloud className="w-3.5 h-3.5 text-[#25F4EE]" />
          <span>{failedCount > 0 ? `Retry (${failedCount})` : statusText}</span>
          {hdPending.length > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-[#0071E3]/30 text-[#2997FF] text-[9px] font-bold">
              HD {hdPending.length}
            </span>
          )}
          {lastCaptureLatencyMs !== null && (
            <span className="sr-only" data-testid="shutter-latency-ms">
              {lastCaptureLatencyMs}ms
            </span>
          )}
        </button>

        <VoiceGuidePill topic="camera" dark />
      </div>

      {lowStorage && (
        <div className="relative z-20 mx-4 px-3 py-2 rounded-xl bg-amber-500/90 text-black text-xs font-medium flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" /> <span>{t('lowStorageWarning')}</span>
        </div>
      )}

      {/* Swipeable Live Viewfinder (Swipe Left/Right like Instagram Instants!) */}
      <div
        className="relative flex-1 flex items-center justify-center overflow-hidden bg-neutral-950 p-2 touch-none"
        data-testid="camera-swipe-surface"
        onPointerDown={(e) => {
          const target = e.target as HTMLElement | null;
          if (
            target?.closest(
              'button, input, [data-testid="film-filter-bar"], [data-testid="camera-effects-tray"], [data-testid="use-vintage-popup"], [data-testid="camera-see-likes-hook"]'
            )
          ) {
            swipeStartRef.current = null;
            return;
          }
          swipeStartRef.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerUp={(e) => {
          if (!swipeStartRef.current) return;
          const dx = e.clientX - swipeStartRef.current.x;
          const dy = e.clientY - swipeStartRef.current.y;
          swipeStartRef.current = null;
          if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.25) {
            stepFilter(dx < 0 ? 1 : -1);
          }
        }}
        onPointerCancel={() => {
          swipeStartRef.current = null;
        }}
      >
        <div
          className={`relative overflow-hidden flex items-center justify-center transition-all ${
            polaroidFrame
              ? 'w-full h-full bg-[#FAF8F5] p-3 pb-12 rounded-2xl shadow-2xl max-w-md max-h-[76dvh]'
              : cameraMode === 'booth'
                ? 'aspect-[3/4] h-full max-w-full rounded-2xl ring-1 ring-white/15'
                : 'w-full h-full rounded-2xl'
          }`}
        >
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            style={{
              filter: currentFilterObj.cssFilter,
              transform: `${facingMode === 'user' ? 'scaleX(-1) ' : ''}scale(${digitalZoom})`.trim()
            }}
            className="w-full h-full object-cover rounded-xl transition-transform duration-150"
            data-testid="camera-viewfinder"
          />

          {/* Crisp 90ms Shutter Feedback Blink */}
          {shutterBlink && (
            <div className="pointer-events-none absolute inset-0 bg-white/25 rounded-xl z-20" />
          )}

          {/* Viral Snapchat Dog AR Live Canvas Overlay */}
          {activeFilter === 'dog' && (
            <canvas
              ref={dogCanvasRef}
              data-testid="dog-filter-canvas"
              className="pointer-events-none absolute inset-0 w-full h-full rounded-xl"
            />
          )}

          {/* Optional Rule-of-Thirds Grid */}
          {showGrid && (
            <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
              {Array.from({ length: 9 }).map((_, idx) => (
                <div key={idx} className="border border-white/20" />
              ))}
            </div>
          )}

          {/* Live 60FPS Studio Film Overlays (Instants Vintage + Quartz Time, Dog Glow, Vivid, B&W) */}
          <CameraFilterOverlays filterId={activeFilter} liveVintageStamp={liveVintageStamp} />
          {polaroidFrame && (
            <div className="pointer-events-none absolute bottom-3 inset-x-0 text-center text-black font-semibold text-xs tracking-wide">
              {activeMoment} • {guestName || 'Wedding Guest'}
            </div>
          )}
        </div>

        {/* Big Crisp 3 · 2 · 1 Photo Booth Timer & Click Confirmation Overlay */}
        {boothStep !== null && boothCountdown !== null && (
          <div
            data-testid="booth-countdown-overlay"
            className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 z-30"
          >
            <div className="w-28 h-28 rounded-full bg-black/60 backdrop-blur-md border-2 border-white/50 flex items-center justify-center shadow-2xl">
              <span
                data-testid="booth-countdown-number"
                className="text-6xl font-black text-white tabular-nums tracking-tight drop-shadow"
              >
                {boothCountdown}
              </span>
            </div>
            <span className="px-3 py-0.5 rounded-full bg-black/60 backdrop-blur-md text-white/90 text-[11px] font-bold tracking-wide">
              {lang === 'ne' ? `फोटो ${boothStep}/4 · पोज दिनुहोस्` : `Shot ${boothStep}/4 · Strike a pose`}
            </span>
          </div>
        )}
        {boothStep !== null && boothCountdown === null && boothJustClicked && (
          <div
            data-testid="booth-clicked-badge"
            className="pointer-events-none absolute inset-0 flex items-center justify-center z-30"
          >
            <div className="px-5 py-2 rounded-full bg-white text-black text-sm font-extrabold shadow-2xl">
              {lang === 'ne' ? `📸 फोटो ${boothStep}/4 खिचियो!` : `📸 Shot ${boothStep}/4 Clicked!`}
            </div>
          </div>
        )}

        {/* Center Instants-Style Filter Toast when Swiping or Selecting (hidden during booth countdown) */}
        {filterToast && boothStep === null && (
          <div
            data-testid="filter-swipe-toast"
            className="pointer-events-none absolute inset-0 flex items-center justify-center z-30"
          >
            <div className="px-4 py-1.5 rounded-full bg-black/60 backdrop-blur-md border border-white/15 text-white text-sm font-bold tracking-tight shadow-xl">
              {filterToast}
            </div>
          </div>
        )}

        {/* Compact Top Pill for Dog Filter */}
        {activeFilter === 'dog' && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5">
            <div
              data-testid="dog-filter-hint"
              className="px-3 py-1 rounded-full bg-black/60 backdrop-blur-md border border-white/15 text-[11px] font-semibold text-white flex items-center gap-1.5 shadow-lg whitespace-nowrap"
            >
              <span>🐶</span>
              <span>
                {!dogModelReady
                  ? lang === 'ne'
                    ? 'लोड हुँदै...'
                    : 'Loading...'
                  : dogFaceDetected
                    ? lang === 'ne'
                      ? 'मुख खोल्नुहोस्'
                      : 'Open mouth'
                    : lang === 'ne'
                      ? 'अनुहार देखाउनुहोस्'
                      : 'Find a face'}
              </span>
            </div>
            {facingMode === 'environment' && (
              <button
                type="button"
                onClick={() => setFacingMode('user')}
                className="px-2.5 py-1 rounded-full bg-[#FFD60A] text-black text-[11px] font-bold shadow cursor-pointer active:scale-95 transition whitespace-nowrap"
              >
                {lang === 'ne' ? 'सेल्फी' : 'Selfie'}
              </button>
            )}
          </div>
        )}

        {/* Post-Upload Glowing "Photo Live + Likes + Pin + Share Table" Hook Pill */}
        {showSeeLikesHook && activeFilter !== 'dog' && boothStep === null && !showVintagePopup && !showToolsTray && (
          <div
            data-testid="camera-see-likes-hook"
            className="absolute top-4 left-1/2 -translate-x-1/2 z-30 max-w-[calc(100%-5.5rem)]"
          >
            <div className="rounded-full bg-black/82 backdrop-blur-xl border border-rose-400/45 pl-1.5 pr-1.5 py-1 shadow-2xl flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => navigate(`${albumPath}?view=my-likes`)}
                className="flex items-center gap-1.5 min-w-0 text-left cursor-pointer"
              >
                <span className="w-6 h-6 rounded-full bg-gradient-to-tr from-[#FE2C55] to-[#FF9500] flex items-center justify-center shrink-0 shadow-[0_0_10px_rgba(254,44,85,0.8)] animate-pulse">
                  <Heart className="w-3 h-3 fill-white text-white" />
                </span>
                <span className="text-[11px] font-bold text-white leading-tight whitespace-nowrap">
                  {lang === 'ne' ? 'लाइक हेर्नुहोस्' : 'Saved! Likes'}
                </span>
              </button>
              {!isInstalled && !isStandaloneMode() && (
                <button
                  type="button"
                  data-testid="camera-pin-home-btn"
                  onClick={() => void handlePinFromCamera()}
                  className="px-2 py-0.5 rounded-full bg-[#0071E3] text-white text-[10px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer active:scale-95 transition"
                >
                  <Download className="w-2.5 h-2.5" />
                  <span>{lang === 'ne' ? 'पिन' : 'Pin'}</span>
                </button>
              )}
              <button
                type="button"
                data-testid="camera-invite-table-btn"
                onClick={() => void handleShareTableFromCamera()}
                aria-label="Share with table"
                className="w-6 h-6 rounded-full bg-[#25D366]/25 text-[#4ADE80] flex items-center justify-center shrink-0 cursor-pointer active:scale-95 transition"
              >
                <Share2 className="w-3 h-3" />
              </button>
              <button
                type="button"
                aria-label="Dismiss likes prompt"
                onClick={() => setShowSeeLikesHook(false)}
                className="w-5 h-5 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/75 shrink-0 cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          </div>
        )}

        {/* Compact Minimal "Use Vintage" Pill */}
        {showVintagePopup && activeFilter === 'natural' && !showToolsTray && (
          <div
            data-testid="use-vintage-popup"
            className="absolute bottom-[102px] left-1/2 -translate-x-1/2 z-30"
          >
            <div className="rounded-full bg-black/80 backdrop-blur-xl border border-amber-300/35 pl-3 pr-1.5 py-1.5 shadow-2xl flex items-center gap-2">
              <QuartzLedStamp text={liveVintageStamp} compact />
              <button
                type="button"
                data-testid="use-vintage-popup-btn"
                onClick={() => selectFilter('vintage')}
                className="px-3 py-1 rounded-full bg-gradient-to-r from-[#FF7A1A] to-[#FFD60A] text-black text-[11px] font-bold shadow cursor-pointer active:scale-95 transition whitespace-nowrap"
              >
                {lang === 'ne' ? '✦ भिन्टेज' : '✦ Vintage'}
              </button>
              <button
                type="button"
                aria-label="Dismiss Vintage suggestion"
                onClick={() => {
                  setShowVintagePopup(false);
                  try {
                    sessionStorage.setItem('wc_vintage_prompt_seen', '1');
                  } catch {
                    /* ignore */
                  }
                }}
                className="w-6 h-6 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/75 cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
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
              className="min-h-[48px] px-6 rounded-2xl bg-[#0071E3] text-white font-semibold flex items-center gap-2 cursor-pointer"
            >
              <FolderPlus className="w-5 h-5" /> {t('chooseFromGallery')}
            </button>
          </div>
        )}

        {/* Minimal Icon-Only Right Camera Rail (Flip, Flash, Tools) */}
        <div className="absolute right-3 top-4 z-20 flex flex-col items-center gap-2.5">
          <button
            type="button"
            disabled={isRecordingVideo}
            onClick={() => setFacingMode((f) => (f === 'environment' ? 'user' : 'environment'))}
            className="w-10 h-10 rounded-full bg-black/45 backdrop-blur-md flex items-center justify-center cursor-pointer active:scale-90 transition disabled:opacity-40 disabled:cursor-not-allowed"
            aria-label="Flip Camera"
            data-testid="flip-camera-btn"
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleToggleFlash}
            className={`w-10 h-10 rounded-full backdrop-blur-md flex items-center justify-center cursor-pointer active:scale-90 transition ${
              flashOn ? 'bg-[#FFD60A] text-black' : 'bg-black/45 text-white'
            }`}
            aria-label="Toggle Flash"
          >
            <Zap className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setShowToolsTray((s) => !s)}
            data-testid="toggle-effects-tray-btn"
            className={`w-10 h-10 rounded-full backdrop-blur-md flex items-center justify-center cursor-pointer active:scale-90 transition ${
              showToolsTray || polaroidFrame || showGrid ? 'bg-[#FE2C55] text-white' : 'bg-black/45 text-white'
            }`}
            aria-label="Camera Tools & Frame"
          >
            <Sparkles className="w-4 h-4" />
          </button>
        </div>

        {/* Bottom Viewfinder Deck: Optional Tools Tray + 1-Tap Swipeable Filter Strip + Zoom/Mode */}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 z-20 w-full px-3">
          {isRecordingVideo && (
            <div
              className="px-4 py-1.5 rounded-full bg-[#FF3B30]/95 backdrop-blur-md border border-white/25 text-white text-xs font-bold shadow-lg flex items-center gap-2 tabular-nums"
              data-testid="video-recording-pill"
            >
              <span className="w-2.5 h-2.5 rounded-full bg-white animate-pulse" />
              <span>
                REC {formatRecordingDuration(recordingSeconds)} / {formatRecordingDuration(MAX_VIDEO_RECORD_SECONDS)}
              </span>
            </div>
          )}
          {boothStep !== null && (
            <div
              className="px-4 py-1.5 rounded-full bg-black/75 backdrop-blur-md border border-white/20 text-white text-xs font-bold shadow-lg flex items-center gap-2.5"
              data-testid="booth-progress-pill"
            >
              <span>{lang === 'ne' ? `फोटो ${boothStep}/4` : `Shot ${boothStep}/4`}</span>
              <span className="flex items-center gap-1">
                {[1, 2, 3, 4].map((dot) => (
                  <span
                    key={dot}
                    className={`w-2 h-2 rounded-full transition-colors ${
                      dot < boothStep
                        ? 'bg-[#30D158]'
                        : dot === boothStep
                          ? 'bg-[#FFD60A] animate-pulse'
                          : 'bg-white/30'
                    }`}
                  />
                ))}
              </span>
            </div>
          )}

          {showToolsTray && (
            <div
              className="w-full max-w-sm rounded-2xl bg-black/80 backdrop-blur-xl border border-white/15 p-3 space-y-2.5 shadow-2xl"
              data-testid="camera-effects-tray"
            >
              {/* Owner Tags (max 3) or Default Ceremony Moments + Polaroid & Grid Toggles */}
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <div className="flex items-center gap-1 flex-wrap">
                  {(ownerCustomTags.length > 0
                    ? ownerCustomTags
                    : ['Party', 'Mehendi', 'Swayamvar', 'Reception']
                  ).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setActiveMoment(m)}
                      data-testid={`moment-chip-${m}`}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-semibold transition cursor-pointer ${
                        activeMoment === m ? 'bg-white text-black' : 'bg-white/10 text-white/75'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setPolaroidFrame(!polaroidFrame)}
                    data-testid="toggle-polaroid-btn"
                    className={`px-2.5 py-1 rounded-full text-[10px] font-semibold flex items-center gap-1 cursor-pointer ${
                      polaroidFrame ? 'bg-white text-black' : 'bg-white/10 text-white/80'
                    }`}
                  >
                    <Frame className="w-3 h-3" /> Polaroid
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowGrid(!showGrid)}
                    className={`w-7 h-7 rounded-full flex items-center justify-center cursor-pointer ${
                      showGrid ? 'bg-white text-black' : 'bg-white/10 text-white/80'
                    }`}
                    aria-label="Toggle Rule of Thirds Grid"
                  >
                    <Grid className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Optional "I Spy" Fun Prompt */}
              <button
                type="button"
                onClick={() => setIspyIndex((i) => i + 1)}
                data-testid="ispy-mission-pill"
                className="w-full px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-[11px] font-medium text-white/90 flex items-center justify-between gap-1.5 cursor-pointer"
              >
                <span className="truncate">{lang === 'ne' ? currentMission.ne : currentMission.en}</span>
                <ChevronRight className="w-3.5 h-3.5 text-white/60 shrink-0" />
              </button>
            </div>
          )}

          {/* Always-Accessible 1-Tap Filter Bar (touch-pan-x isolated from viewfinder swipe) */}
          <div
            className="flex items-center gap-1 bg-black/55 backdrop-blur-xl px-1.5 py-1 rounded-full border border-white/15 max-w-full overflow-x-auto touch-pan-x"
            data-testid="film-filter-bar"
            onPointerDown={(e) => e.stopPropagation()}
            onPointerUp={(e) => e.stopPropagation()}
          >
            {FILM_FILTERS.map((f) => {
              const selected = activeFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    selectFilter(f.id);
                  }}
                  data-testid={`filter-chip-${f.id}`}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0 transition cursor-pointer flex items-center gap-1 ${
                    selected
                      ? f.id === 'vintage'
                        ? 'bg-gradient-to-r from-[#FF942E] to-[#FFD60A] text-black shadow'
                        : 'bg-white text-black shadow'
                      : 'text-white/80 hover:text-white'
                  }`}
                >
                  {f.badge && <span className="text-[11px] leading-none">{f.badge}</span>}
                  <span>{lang === 'ne' ? f.labelNe : f.labelEn}</span>
                </button>
              );
            })}
          </div>

          {/* Working Zoom + Photo/4-Strip Bar */}
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-0.5 bg-black/55 backdrop-blur-md px-1.5 py-0.5 rounded-full border border-white/15">
              {zoomLevels.map((z) => (
                <button
                  key={z}
                  type="button"
                  data-testid={`zoom-btn-${z}`}
                  onClick={() => void handleSelectZoom(z)}
                  className={`w-7 h-7 rounded-full text-[10px] font-semibold cursor-pointer transition ${
                    currentZoom === z ? 'bg-white text-black' : 'text-white/75'
                  }`}
                >
                  {z}x
                </button>
              ))}
            </div>
            <div className="flex items-center gap-0.5 bg-black/55 backdrop-blur-md px-1.5 py-0.5 rounded-full border border-white/15">
              <button
                type="button"
                disabled={isRecordingVideo}
                onClick={() => setCameraMode('photo')}
                data-testid="mode-photo-btn"
                className={`px-2.5 py-1 rounded-full text-[10px] font-semibold cursor-pointer disabled:opacity-40 ${
                  cameraMode === 'photo' ? 'bg-white text-black' : 'text-white/70'
                }`}
              >
                PHOTO
              </button>
              <button
                type="button"
                disabled={isRecordingVideo}
                onClick={() => setCameraMode('video')}
                data-testid="mode-video-btn"
                className={`px-2.5 py-1 rounded-full text-[10px] font-semibold cursor-pointer disabled:opacity-40 ${
                  cameraMode === 'video' ? 'bg-[#FF3B30] text-white' : 'text-white/70'
                }`}
              >
                VIDEO
              </button>
              <button
                type="button"
                disabled={isRecordingVideo}
                onClick={() => setCameraMode('booth')}
                data-testid="mode-booth-btn"
                className={`px-2.5 py-1 rounded-full text-[10px] font-semibold cursor-pointer disabled:opacity-40 ${
                  cameraMode === 'booth' ? 'bg-[#FFD60A] text-black' : 'text-white/70'
                }`}
              >
                4-STRIP
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* TikTok-Style Bottom Shutter Deck (Story | Iconic Shutter | Upload) */}
      <div className="relative z-20 px-7 pt-3 pb-7 bg-black/95 backdrop-blur-xl flex items-center justify-between">
        <button
          type="button"
          onClick={() => (photos.length > 0 ? setStoryOpen(true) : navigate(albumPath))}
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
              {lastThumb ? (
                <img src={lastThumb} alt="Last shot" className="w-full h-full object-cover" />
              ) : (
                <ImageIcon className="w-5 h-5 text-white/80" />
              )}
            </div>
          </div>
          <span className="text-[11px] font-semibold text-white/90">
            {photos.length > 0 ? (lang === 'ne' ? 'स्टोरी' : 'Story') : lang === 'ne' ? 'एल्बम' : 'Album'}
          </span>
          {photos.length > 0 && (
            <span
              className="absolute -top-1 -right-1 bg-[#FE2C55] text-white text-[10px] font-bold min-w-[20px] px-1.5 py-0.5 rounded-full"
              data-testid="captured-count-badge"
            >
              {photos.length}
            </span>
          )}
        </button>

        <button
          type="button"
          data-testid="shutter-btn"
          aria-label={
            cameraMode === 'video'
              ? isRecordingVideo
                ? 'Stop Video Recording'
                : 'Start Video Recording'
              : 'Take Photo'
          }
          onClick={() => {
            if (burstFiredRef.current) {
              burstFiredRef.current = false;
              return;
            }
            void handleShutterTap();
          }}
          onPointerDown={() => {
            clearBurstTimers();
            burstFiredRef.current = false;
            if (cameraMode !== 'photo') return;
            burstDelayRef.current = window.setTimeout(() => {
              burstFiredRef.current = true;
              void handleShutterTap();
              burstTimerRef.current = window.setInterval(() => {
                void handleShutterTap();
              }, 280);
            }, 480);
          }}
          onPointerUp={clearBurstTimers}
          onPointerLeave={clearBurstTimers}
          onPointerCancel={clearBurstTimers}
          className="relative w-20 h-20 rounded-full p-1.5 border-[4px] border-white flex items-center justify-center active:scale-90 transition-transform cursor-pointer shrink-0 touch-manipulation"
        >
          {isRecordingVideo && (
            <svg
              className="pointer-events-none absolute -inset-[5px] w-[calc(100%+10px)] h-[calc(100%+10px)] -rotate-90"
              viewBox="0 0 88 88"
            >
              <circle
                cx="44"
                cy="44"
                r="40"
                fill="none"
                stroke="#FF3B30"
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 40}
                strokeDashoffset={
                  2 * Math.PI * 40 * (1 - Math.min(1, recordingSeconds / MAX_VIDEO_RECORD_SECONDS))
                }
              />
            </svg>
          )}
          <span
            className={`block shadow-inner transition-all duration-150 ${
              isRecordingVideo
                ? 'w-7 h-7 rounded-md bg-[#FF3B30]'
                : cameraMode === 'video'
                  ? 'w-full h-full rounded-full bg-[#FF3B30]'
                  : 'w-full h-full rounded-full bg-[#FE2C55]'
            }`}
          />
        </button>

        <div className="flex flex-col items-center gap-1">
          <input
            ref={nativeVideoInputRef}
            type="file"
            accept="video/*"
            capture="environment"
            className="hidden"
            onChange={(e) => {
              void handleSelectGalleryFiles(e.target.files);
              e.target.value = '';
            }}
          />
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,video/*"
            multiple
            className="hidden"
            data-testid="gallery-file-input"
            onChange={(e) => {
              void handleSelectGalleryFiles(e.target.files);
              e.target.value = '';
            }}
          />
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
            navigate(albumPath);
          }}
        />
      )}
      {showHdSheet && (
        <SendHdModalSheet
          eventId={eventId}
          hdCount={hdPending.length}
          hdTotalMB={hdTotalMB}
          onClose={() => setShowHdSheet(false)}
          onRefresh={refreshQueueList}
        />
      )}
      {needsNamePrompt && (
        <FallbackNameSheet
          eventId={eventId}
          guestName={guestName}
          setGuestName={setGuestName}
          onSaved={() => setNeedsNamePrompt(false)}
        />
      )}
      {showCameraAddHome && (
        <AddToHomePopup
          coupleNames="Wedding Camera"
          fullScreenBackdrop
          onClose={() => setShowCameraAddHome(false)}
        />
      )}
    </div>
  );
};
