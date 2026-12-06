import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Images, Smile, Heart, Trash2, Tv, Share2, MessageSquareHeart, HelpCircle, CheckSquare, Plus, Play } from 'lucide-react';
import { GlassBar, LanguageToggle, StateBanner, AppleBackButton } from '../design/components';
import { useI18n } from '../lib/i18n';
import { absorbUrlTokens, getStoredSession, saveStoredSession, buildPhotoFileUrl } from '../lib/session';
import { useResolvedEventId } from '../lib/useResolvedEventId';
import { LocalPhotoRecord, getLocalPhotosForEvent, deleteLocalPhotoRecord } from '../lib/storage';
import { subscribeUploadQueue, triggerUploadDrain } from '../lib/uploadEngine';
import { getLikedPhotoIds, isPhotoLiked, togglePhotoLiked } from '../lib/likesStore';
import {
  FaceRecord,
  FamilyProfile,
  fetchAndCacheEventFaces,
  extractEmbeddingFromImageBlob,
  extractEmbeddingFromBox,
  matchEmbeddingAgainstFaces,
  getFamilyProfiles,
  saveFamilyProfile,
  deleteFamilyProfile,
  clearLocalFaceCache
} from '../lib/faceEngine';
import {
  GalleryPhoto,
  canGuestDeletePhoto,
  FaceConsentGateCard,
  MyPhotosSelfieBar,
  FamilyProfilesBar,
  FullscreenPhotoViewer
} from '../components/GallerySections';
import { GuestPhotoGrid } from '../components/GuestPhotoGrid';
import { GuestbookBlessingsSection } from '../components/GuestbookSection';
import { GuestFaqCard } from '../components/GuestFaqCard';
import { InstantStoryViewer, StorySlide } from '../components/InstantStoryViewer';
import { RecentStoriesStrip } from '../components/RecentStoriesStrip';
import { VoiceGuidePill } from '../components/VoiceGuidePill';
import { TikTokPhotoFeed } from '../components/TikTokPhotoFeed';
import { MediaThumbnail } from '../components/ThumbnailStudioCard';
import { EngagementHooksBar, NewLikeNotificationToast } from '../components/EngagementHooksBar';

export const GuestGalleryPage: React.FC = () => {
  const { eventId, isVanityRoute } = useResolvedEventId();
  const navigate = useNavigate();
  const cameraPath = isVanityRoute ? '/camera' : `/w/${eventId}/camera`;
  const livePath = isVanityRoute ? '/live' : `/w/${eventId}/live`;
  const { lang, t } = useI18n();

  const [tab, setTab] = useState<'main' | 'my' | 'family' | 'blessings'>('main');
  const [coupleNames, setCoupleNames] = useState('');
  const [galleryState, setGalleryState] = useState<'collecting' | 'published'>('collecting');
  const [faceSearchEnabled, setFaceSearchEnabled] = useState(true);
  const [photos, setPhotos] = useState<GalleryPhoto[]>([]);
  const [uploaders, setUploaders] = useState<string[]>([]);
  const [selectedUploader, setSelectedUploader] = useState('ALL');
  const [selectedMoment, setSelectedMoment] = useState<'ALL' | 'MINE' | 'Party' | 'Mehendi' | 'Swayamvar' | 'Reception'>(() => {
    try {
      const v = new URLSearchParams(window.location.search).get('view');
      return v === 'my-likes' ? 'MINE' : 'ALL';
    } catch {
      return 'ALL';
    }
  });
  const [sortBy, setSortBy] = useState<'recent' | 'popular'>(() => {
    try {
      const v = new URLSearchParams(window.location.search).get('view');
      return v === 'popular' || v === 'my-likes' ? 'popular' : 'recent';
    } catch {
      return 'recent';
    }
  });
  const [newLikesToastDelta, setNewLikesToastDelta] = useState(0);
  const [unreadLikesCount, setUnreadLikesCount] = useState(0);
  const [ceremonyThumbs, setCeremonyThumbs] = useState<MediaThumbnail[]>([]);
  const [token, setToken] = useState('');
  const [guestName, setGuestName] = useState('');
  const [consentFace, setConsentFace] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [localPhotos, setLocalPhotos] = useState<LocalPhotoRecord[]>([]);
  const [activeStory, setActiveStory] = useState<{ kind: 'mine' | 'other'; uploaderName?: string; initialIndex: number } | null>(null);
  const [selectMode, setSelectMode] = useState(false);
  const [selectedDeleteIds, setSelectedDeleteIds] = useState<Set<string>>(new Set());
  const [showHelp, setShowHelp] = useState(false);
  const [reelMode, setReelMode] = useState(false);
  const [reelThumbFailed, setReelThumbFailed] = useState(false);
  const [likedPhotoIds, setLikedPhotoIds] = useState<Set<string>>(() => getLikedPhotoIds(eventId));
  const [eventFaces, setEventFaces] = useState<FaceRecord[]>([]);
  const [mySelfieEmbeddings, setMySelfieEmbeddings] = useState<Int8Array[]>([]);
  const [excludedMyPhotoIds, setExcludedMyPhotoIds] = useState<Set<string>>(new Set());
  const [familyProfiles, setFamilyProfiles] = useState<FamilyProfile[]>([]);
  const [activeProfileId, setActiveProfileId] = useState<string | null>(null);
  const [newPersonLabel, setNewPersonLabel] = useState('');
  const [faceBusy, setFaceBusy] = useState(false);

  const loadGallery = useCallback(async (silent = false) => {
    if (!eventId) return;
    if (!silent) setLoading(true);
    const { token: urlToken, restoredName } = absorbUrlTokens(eventId);
    const stored = getStoredSession(eventId);
    const activeToken = urlToken || stored?.token || '';
    const activeName = restoredName || stored?.displayName || '';
    setToken(activeToken);
    setGuestName(activeName);
    setConsentFace(!!stored?.consentFace);
    let serverRejected = false;
    try {
      const res = await fetch(`/api/events/${eventId}/photos?t=${encodeURIComponent(activeToken)}&guest_name=${encodeURIComponent(activeName)}`);
      const data = (await res.json()) as { error?: string; couple_names: string; gallery_state: 'collecting' | 'published'; face_search_enabled: boolean; photos: GalleryPhoto[]; uploaders: string[] };
      if (!res.ok) {
        // Server answered (e.g. 404/401): never fall back to a stale cached album.
        try {
          localStorage.removeItem(`wc_gallery_cache_${eventId}`);
        } catch {
          /* ignore */
        }
        serverRejected = true;
        throw new Error(data.error || 'Could not load gallery');
      }
      setCoupleNames(data.couple_names);
      setGalleryState(data.gallery_state);
      setFaceSearchEnabled(data.face_search_enabled);
      setPhotos(data.photos || []);
      setUploaders(data.uploaders || []);
      setError(null);
      try {
        localStorage.setItem(
          `wc_gallery_cache_${eventId}`,
          JSON.stringify({
            couple_names: data.couple_names,
            gallery_state: data.gallery_state,
            face_search_enabled: data.face_search_enabled,
            photos: (data.photos || []).slice(0, 200),
            uploaders: data.uploaders || []
          })
        );
      } catch {
        /* ignore quota */
      }
      if (data.face_search_enabled) {
        setEventFaces(await fetchAndCacheEventFaces(eventId, activeToken));
        setFamilyProfiles(await getFamilyProfiles(eventId));
      }
    } catch (err) {
      // Offline resilience: show cached album & locally captured offline photos instead of error screen
      try {
        const cachedRaw = serverRejected ? null : localStorage.getItem(`wc_gallery_cache_${eventId}`);
        if (cachedRaw) {
          const cached = JSON.parse(cachedRaw) as {
            couple_names?: string;
            gallery_state?: 'collecting' | 'published';
            face_search_enabled?: boolean;
            photos?: GalleryPhoto[];
            uploaders?: string[];
          };
          setCoupleNames(cached.couple_names || 'Wedding Album');
          setGalleryState(cached.gallery_state || 'collecting');
          setFaceSearchEnabled(Boolean(cached.face_search_enabled));
          setPhotos(cached.photos || []);
          setUploaders(cached.uploaders || []);
          setError(null);
          return;
        }
      } catch {
        /* ignore */
      }
      if (!navigator.onLine) {
        setCoupleNames((prev) => prev || 'Wedding Album');
        setError(null);
        return;
      }
      setError(err instanceof Error ? err.message : 'Failed to load gallery');
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => { loadGallery(); }, [loadGallery]);

  const refreshLocalPhotos = useCallback(async () => {
    if (!eventId) return;
    const list = await getLocalPhotosForEvent(eventId);
    setLocalPhotos(list);
    return list;
  }, [eventId]);

  const uploadedLocalCountRef = React.useRef<number>(0);
  const heartReqSeqRef = React.useRef<Record<string, number>>({});

  useEffect(() => {
    setLikedPhotoIds(getLikedPhotoIds(eventId));
    if (!eventId) return;
    fetch(`/api/thumbnails?scope=${encodeURIComponent(eventId)}&include_global=1`)
      .then((res) => (res.ok ? (res.json() as Promise<{ thumbnails?: MediaThumbnail[] }>) : null))
      .then((data) => {
        if (data?.thumbnails) setCeremonyThumbs(data.thumbnails);
      })
      .catch(() => {});
  }, [eventId]);

  useEffect(() => {
    refreshLocalPhotos().then((list) => {
      uploadedLocalCountRef.current = (list || []).filter((p) => p.state === 'uploaded').length;
    });
    if (!eventId) return;
    // Drain any in-flight or queued camera shots as soon as guest enters Gallery!
    void triggerUploadDrain(eventId, { includeFailed: true });
    return subscribeUploadQueue(() => {
      refreshLocalPhotos().then((list) => {
        const doneCount = (list || []).filter((p) => p.state === 'uploaded').length;
        if (doneCount > uploadedLocalCountRef.current) {
          uploadedLocalCountRef.current = doneCount;
          void loadGallery(true);
        }
      });
    });
  }, [eventId, refreshLocalPhotos, loadGallery]);

  const handleHeartPhoto = async (
    photoId: string,
    e?: React.MouseEvent,
    options?: { onlyLike?: boolean }
  ) => {
    e?.stopPropagation();
    if (options?.onlyLike && isPhotoLiked(eventId, photoId)) return;
    const nowLiked = togglePhotoLiked(eventId, photoId);
    const delta: 1 | -1 = nowLiked ? 1 : -1;
    setLikedPhotoIds(getLikedPhotoIds(eventId));
    setPhotos((prev) =>
      prev.map((p) => (p.id === photoId ? { ...p, hearts: Math.max(0, (p.hearts || 0) + delta) } : p))
    );
    const seq = (heartReqSeqRef.current[photoId] || 0) + 1;
    heartReqSeqRef.current[photoId] = seq;
    try {
      const res = await fetch(`/api/events/${eventId}/guestbook`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Guest-Token': token },
        body: JSON.stringify({ action: 'heart', photo_id: photoId, delta })
      });
      if (res.ok && heartReqSeqRef.current[photoId] === seq) {
        const data = (await res.json()) as { hearts?: number };
        if (typeof data.hearts === 'number') {
          setPhotos((prev) => prev.map((p) => (p.id === photoId ? { ...p, hearts: data.hearts } : p)));
        }
      }
    } catch {
      // Keep optimistic toggle when offline
    }
  };

  const handleDeleteSingle = async (photo: GalleryPhoto) => {
    const res = await fetch(`/api/events/${eventId}/photos`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json', 'X-Guest-Token': token },
      body: JSON.stringify({ photo_id: photo.id, uploader_name: guestName })
    });
    if (res.ok) {
      if (photo.client_id) await deleteLocalPhotoRecord(photo.client_id).catch(() => {});
      setPhotos((prev) => prev.filter((x) => x.id !== photo.id));
      setViewerIndex(null);
      await refreshLocalPhotos();
    }
  };

  const handleDeleteStorySlide = async (slide: StorySlide) => {
    if (slide.serverPhotoId) {
      const res = await fetch(`/api/events/${eventId}/photos`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json', 'X-Guest-Token': token },
        body: JSON.stringify({ photo_id: slide.serverPhotoId, uploader_name: guestName })
      });
      if (res.ok) setPhotos((prev) => prev.filter((x) => x.id !== slide.serverPhotoId));
    }
    if (slide.clientId) await deleteLocalPhotoRecord(slide.clientId).catch(() => {});
    await refreshLocalPhotos();
  };

  const handleBulkDeleteSelected = async () => {
    const ids = Array.from(selectedDeleteIds);
    if (ids.length === 0) return;
    const res = await fetch(`/api/events/${eventId}/photos`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json', 'X-Guest-Token': token },
      body: JSON.stringify({ photo_ids: ids, uploader_name: guestName })
    });
    if (res.ok) {
      for (const p of photos.filter((x) => selectedDeleteIds.has(x.id))) {
        if (p.client_id) await deleteLocalPhotoRecord(p.client_id).catch(() => {});
      }
      setPhotos((prev) => prev.filter((x) => !selectedDeleteIds.has(x.id)));
      setSelectedDeleteIds(new Set());
      setSelectMode(false);
      await refreshLocalPhotos();
    }
  };

  const handleShareWhatsApp = () => {
    const shareUrl = `${window.location.origin}/w/${eventId}${token ? `?t=${encodeURIComponent(token)}` : ''}`;
    const text = `Snap & view photos from ${coupleNames || 'our'} Wedding Album: ${shareUrl}`;
    if (navigator.share) navigator.share({ title: `${coupleNames} Wedding Album`, text, url: shareUrl }).catch(() => {});
    else window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  const handleSelfieUpload = async (file: File | null, target: 'me' | 'family') => {
    if (!file) return;
    setFaceBusy(true);
    try {
      const emb = await extractEmbeddingFromImageBlob(file);
      if (target === 'me') setMySelfieEmbeddings((prev) => [...prev.slice(-2), emb]);
      else if (newPersonLabel.trim()) {
        const prof = await saveFamilyProfile({ id: crypto.randomUUID(), eventId, label: newPersonLabel.trim(), embedding: Array.from(emb) });
        setFamilyProfiles((prev) => [...prev, prof]);
        setActiveProfileId(prof.id);
        setNewPersonLabel('');
      }
      setEventFaces(await fetchAndCacheEventFaces(eventId, token));
    } finally {
      setFaceBusy(false);
    }
  };

  const handleLabelFaceFromViewer = async (photo: GalleryPhoto, label: string) => {
    setFaceBusy(true);
    try {
      const photoFace = eventFaces.find((f) => f.photo_id === photo.id);
      const emb = photoFace ? new Int8Array(photoFace.embedding) : await extractEmbeddingFromBox(await (await fetch(buildPhotoFileUrl(photo.id, token, { guestName }))).blob());
      const prof = await saveFamilyProfile({ id: crypto.randomUUID(), eventId, label: label.trim(), embedding: Array.from(emb) });
      setFamilyProfiles((prev) => [...prev, prof]);
      setActiveProfileId(prof.id);
      setTab('family');
      setViewerIndex(null);
    } finally {
      setFaceBusy(false);
    }
  };

  const myUploadsCount = useMemo(() => photos.filter((p) => p.is_mine).length, [photos]);
  const myDeletableCount = useMemo(() => photos.filter((p) => canGuestDeletePhoto(p)).length, [photos]);
  const myTotalLikes = useMemo(
    () => photos.filter((p) => p.is_mine).reduce((sum, p) => sum + (p.hearts || 0), 0),
    [photos]
  );

  // Detect new likes received on this guest's uploads (0 storage bytes, lightweight visibility-aware check)
  useEffect(() => {
    if (!eventId || myUploadsCount === 0) return;
    const key = `wc_seen_likes_${eventId}`;
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) {
        localStorage.setItem(key, String(myTotalLikes));
        return;
      }
      const prev = parseInt(raw, 10) || 0;
      if (myTotalLikes > prev) {
        const delta = myTotalLikes - prev;
        setUnreadLikesCount((u) => Math.max(u, delta));
        setNewLikesToastDelta(delta);
        try {
          navigator.vibrate?.(12);
        } catch {
          /* ignore */
        }
        const tId = window.setTimeout(() => setNewLikesToastDelta(0), 5500);
        return () => window.clearTimeout(tId);
      } else if (myTotalLikes < prev) {
        localStorage.setItem(key, String(myTotalLikes));
      }
    } catch {
      /* ignore storage restrictions */
    }
  }, [eventId, myUploadsCount, myTotalLikes]);

  // Lightweight 25s visibility-gated poll ONLY when guest has uploads and tab is active
  useEffect(() => {
    if (!eventId || myUploadsCount === 0) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void loadGallery(true);
      }
    }, 25000);
    return () => window.clearInterval(id);
  }, [eventId, myUploadsCount, loadGallery]);

  const markLikesSeen = useCallback(() => {
    if (!eventId) return;
    setUnreadLikesCount(0);
    setNewLikesToastDelta(0);
    try {
      localStorage.setItem(`wc_seen_likes_${eventId}`, String(myTotalLikes));
    } catch {
      /* ignore */
    }
  }, [eventId, myTotalLikes]);

  const localThumbMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const lp of localPhotos) {
      if (lp.thumbDataUrl) {
        map[lp.clientId] = lp.thumbDataUrl;
        if (lp.serverPhotoId) map[lp.serverPhotoId] = lp.thumbDataUrl;
      }
    }
    return map;
  }, [localPhotos]);

  const myStorySlides = useMemo<StorySlide[]>(() => {
    const seenClient = new Set<string>();
    const seenServer = new Set<string>();
    const slides: StorySlide[] = [];
    for (const lp of localPhotos) {
      seenClient.add(lp.clientId);
      if (lp.serverPhotoId) seenServer.add(lp.serverPhotoId);
      const serverMatch = lp.serverPhotoId ? photos.find((x) => x.id === lp.serverPhotoId) : undefined;
      slides.push({
        id: lp.clientId,
        clientId: lp.clientId,
        serverPhotoId: lp.serverPhotoId,
        src: lp.serverPhotoId ? buildPhotoFileUrl(lp.serverPhotoId, token, { guestName }) : undefined,
        thumbDataUrl: lp.thumbDataUrl,
        uploaderName: lp.uploaderName || guestName || 'You',
        moment: lp.moment || serverMatch?.moment,
        capturedAt: lp.capturedAt,
        statusLabel:
          lp.state === 'uploaded'
            ? 'uploaded'
            : lp.state === 'uploading'
              ? 'uploading'
              : lp.state === 'failed'
                ? 'failed'
                : 'offline',
        hdDone: lp.hdState === 'done',
        isMine: true,
        canDelete: serverMatch ? canGuestDeletePhoto(serverMatch) : Date.now() - Date.parse(lp.capturedAt) <= 7 * 86400 * 1000,
        hearts: serverMatch?.hearts || 0
      });
    }
    for (const p of photos) {
      if (!p.is_mine) continue;
      if (seenServer.has(p.id) || (p.client_id && seenClient.has(p.client_id))) continue;
      slides.push({
        id: p.id,
        clientId: p.client_id,
        serverPhotoId: p.id,
        src: buildPhotoFileUrl(p.id, token, { guestName }),
        uploaderName: p.uploader_name,
        moment: p.moment,
        capturedAt: p.captured_at,
        statusLabel: 'uploaded',
        isMine: true,
        canDelete: canGuestDeletePhoto(p),
        hearts: p.hearts || 0
      });
    }
    return slides;
  }, [localPhotos, photos, token, guestName]);

  const otherStoryGroups = useMemo(() => {
    const map = new Map<string, StorySlide[]>();
    for (const p of photos) {
      if (p.is_mine) continue;
      const list = map.get(p.uploader_name) || [];
      list.push({
        id: p.id,
        serverPhotoId: p.id,
        src: buildPhotoFileUrl(p.id, token, { guestName }),
        uploaderName: p.uploader_name,
        moment: p.moment,
        capturedAt: p.captured_at,
        statusLabel: 'uploaded',
        isMine: false,
        hearts: p.hearts || 0
      });
      map.set(p.uploader_name, list);
    }
    return Array.from(map.entries()).map(([uploaderName, slides]) => ({
      uploaderName,
      coverSrc: slides[0]?.src || '',
      slides
    }));
  }, [photos, token, guestName]);

  const activeStorySlides = useMemo<StorySlide[]>(() => {
    if (!activeStory) return [];
    if (activeStory.kind === 'mine') return myStorySlides;
    return otherStoryGroups.find((g) => g.uploaderName === activeStory.uploaderName)?.slides || [];
  }, [activeStory, myStorySlides, otherStoryGroups]);

  const displayedPhotos = useMemo(() => {
    let base = photos;
    if (selectedMoment === 'MINE') base = base.filter((p) => p.is_mine);
    else if (selectedMoment !== 'ALL') base = base.filter((p) => (p.moment || 'Reception') === selectedMoment);
    let filtered = base;
    if (tab === 'main') {
      filtered = selectedUploader === 'ALL' ? base : base.filter((p) => p.uploader_name === selectedUploader);
    } else if (tab === 'my') {
      if (mySelfieEmbeddings.length === 0) return [];
      const matched = matchEmbeddingAgainstFaces(mySelfieEmbeddings, eventFaces, 0.58);
      filtered = base.filter((p) => matched.has(p.id) && !excludedMyPhotoIds.has(p.id));
    } else {
      const prof = familyProfiles.find((fp) => fp.id === activeProfileId) || familyProfiles[0];
      if (!prof) return [];
      const matched = matchEmbeddingAgainstFaces([new Int8Array(prof.embedding)], eventFaces, 0.58);
      filtered = base.filter((p) => matched.has(p.id));
    }
    if (sortBy === 'popular') {
      return [...filtered].sort((a, b) => (b.hearts || 0) - (a.hearts || 0));
    }
    return filtered;
  }, [tab, photos, selectedMoment, selectedUploader, sortBy, mySelfieEmbeddings, eventFaces, excludedMyPhotoIds, familyProfiles, activeProfileId]);

  const popularLeaderboard = useMemo(() => {
    const sorted = [...photos]
      .filter((p) => (p.hearts || 0) > 0)
      .sort((a, b) => (b.hearts || 0) - (a.hearts || 0));
    const rankMap: Record<string, number> = {};
    sorted.slice(0, 3).forEach((p, idx) => {
      rankMap[p.id] = idx + 1;
    });
    return {
      rankMap,
      topHearts: sorted[0]?.hearts || 0,
      isTopOneMine: Boolean(sorted[0]?.is_mine)
    };
  }, [photos]);

  const activeViewerPhoto = viewerIndex !== null ? displayedPhotos[viewerIndex] || null : null;
  const ceremonyThumbMap = useMemo(() => {
    const map: Record<string, MediaThumbnail> = {};
    for (const item of ceremonyThumbs) {
      if (!map[item.slug_key]) map[item.slug_key] = item;
    }
    return map;
  }, [ceremonyThumbs]);
  const uniqueCeremonyCovers = useMemo(() => Object.values(ceremonyThumbMap), [ceremonyThumbMap]);
  const reelLeadPhoto = displayedPhotos[0] || null;
  const reelLeadThumbSrc = reelLeadPhoto
    ? (reelLeadPhoto.client_id && localThumbMap[reelLeadPhoto.client_id]) ||
      localThumbMap[reelLeadPhoto.id] ||
      buildPhotoFileUrl(reelLeadPhoto.id, token, { guestName })
    : '';

  useEffect(() => {
    setReelThumbFailed(false);
  }, [reelLeadPhoto?.id]);

  return (
    <div className="min-h-dvh flex flex-col bg-[#F2F2F7] dark:bg-[#000000] text-[#1C1C1E] dark:text-white pb-24">
      <NewLikeNotificationToast
        delta={newLikesToastDelta}
        totalLikes={myTotalLikes}
        onViewMyLikes={() => {
          markLikesSeen();
          setTab('main');
          setSelectedMoment('MINE');
          setSortBy('popular');
        }}
        onDismiss={markLikesSeen}
      />
      <GlassBar className="px-3 sm:px-4 py-2.5 flex items-center justify-between gap-1.5 sticky top-0 z-20">
        <div className="flex items-center gap-1.5 min-w-0">
          <AppleBackButton to="/" label="Home" />
          <span className="font-semibold text-[14px] sm:text-[15px] tracking-[-0.01em] truncate max-w-[100px] sm:max-w-[200px]" data-testid="gallery-header-title">{coupleNames || t('mainGallery')}</span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setReelMode(true)}
            data-testid="open-tiktok-reel-btn"
            className="min-h-[32px] px-2.5 sm:px-3 rounded-full bg-[#111114] text-white text-[11px] font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap active:scale-95 transition shrink-0"
            style={{ boxShadow: '-2px 0 0 #25F4EE, 2px 0 0 #FE2C55' }}
            title="Swipe photos like TikTok"
          >
            <Play className="w-3 h-3 fill-current shrink-0" />
            <span>{lang === 'ne' ? 'रील हेर्नुहोस्' : 'Watch Reel'}</span>
          </button>
          <button type="button" onClick={handleShareWhatsApp} className="w-8 h-8 rounded-full hover:bg-black/[0.06] dark:hover:bg-white/[0.1] text-[#6E6E73] dark:text-[#A1A1A6] flex items-center justify-center cursor-pointer" data-testid="whatsapp-share-btn" title="Share Album"><Share2 className="w-4 h-4" /></button>
          <button type="button" onClick={() => navigate(livePath)} className="w-8 h-8 rounded-full hover:bg-black/[0.06] dark:hover:bg-white/[0.1] text-[#6E6E73] dark:text-[#A1A1A6] flex items-center justify-center cursor-pointer" data-testid="open-live-wall-btn" title="Live Projector Wall"><Tv className="w-4 h-4" /></button>
          <LanguageToggle />
        </div>
      </GlassBar>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 pt-3 pb-4 space-y-3.5">
        {galleryState === 'collecting' && (
          <div className="px-3.5 py-2.5 rounded-2xl bg-white/80 dark:bg-[#1C1C1E]/80 border border-black/[0.05] dark:border-white/[0.07] text-[12px] text-[#6E6E73] dark:text-[#A1A1A6] flex items-center justify-between gap-2" data-testid="collecting-state-banner">
            <span className="truncate">{t('collectingNotice')}</span>
            <span className="px-2 py-0.5 rounded-full bg-black/[0.05] dark:bg-white/[0.1] text-[11px] font-semibold shrink-0">Private</span>
          </div>
        )}

        {tab !== 'blessings' && (
          <RecentStoriesStrip
            mySlides={myStorySlides}
            otherGroups={otherStoryGroups}
            onOpenSlides={(slides, startIndex = 0) => {
              const first = slides[0];
              if (!first) return;
              if (first.isMine) setActiveStory({ kind: 'mine', initialIndex: startIndex });
              else setActiveStory({ kind: 'other', uploaderName: first.uploaderName, initialIndex: startIndex });
            }}
            onOpenCamera={() => navigate(cameraPath)}
          />
        )}

        {tab !== 'blessings' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                {(['ALL', 'MINE', 'Party', 'Mehendi', 'Swayamvar', 'Reception'] as const).map((m) => {
                  const thumb = ceremonyThumbMap[m.toLowerCase()];
                  return (
                    <button key={m} type="button" onClick={() => setSelectedMoment(m)} data-testid={`filter-moment-${m}`} className={`min-h-[32px] px-3 rounded-full text-[12px] font-semibold transition cursor-pointer shrink-0 inline-flex items-center gap-1.5 ${selectedMoment === m ? 'bg-[#1C1C1E] dark:bg-white text-white dark:text-[#1C1C1E]' : 'bg-white dark:bg-[#1C1C1E] text-[#6E6E73] dark:text-[#A1A1A6]'}`}>
                      {thumb && (
                        <img
                          src={thumb.image_data}
                          alt={m}
                          className="w-4 h-4 rounded-full object-cover shrink-0 ring-1 ring-black/15"
                        />
                      )}
                      <span>{m === 'ALL' ? 'All' : m === 'MINE' ? (lang === 'ne' ? `मेरा (${myUploadsCount})` : `Mine (${myUploadsCount})`) : m}</span>
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {myDeletableCount > 0 && (
                  <button type="button" data-testid="toggle-select-delete-btn" onClick={() => { setSelectMode(!selectMode); setSelectedDeleteIds(new Set()); }} className={`min-h-[32px] px-2.5 rounded-full text-[12px] font-semibold flex items-center gap-1 cursor-pointer transition ${selectMode ? 'bg-[#FF3B30] text-white' : 'bg-white dark:bg-[#1C1C1E] text-[#6E6E73] dark:text-[#A1A1A6]'}`}>
                    <CheckSquare className="w-3.5 h-3.5" />
                    <span>{selectMode ? (lang === 'ne' ? 'रद्द' : 'Cancel') : (lang === 'ne' ? 'छान्नुहोस्' : 'Select')}</span>
                  </button>
                )}
                {tab === 'main' && uploaders.length > 1 && (
                  <select value={selectedUploader} onChange={(e) => setSelectedUploader(e.target.value)} data-testid="guest-uploader-filter" className="min-h-[32px] px-2.5 rounded-full bg-white dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.1] text-[12px] font-medium">
                    <option value="ALL">All ({photos.length})</option>
                    {uploaders.map((u) => <option key={u} value={u}>{u}</option>)}
                  </select>
                )}
              </div>
            </div>

            {uniqueCeremonyCovers.length > 0 && (
              <div className="flex items-center gap-2.5 overflow-x-auto pb-1" data-testid="ceremony-thumbnails-strip">
                {uniqueCeremonyCovers.map((cover) => {
                  const matchedMoment = (['Party', 'Mehendi', 'Swayamvar', 'Reception'] as const).find(
                    (m) => m.toLowerCase() === cover.slug_key
                  );
                  const isActive = matchedMoment ? selectedMoment === matchedMoment : false;
                  return (
                    <button
                      key={cover.slug_key}
                      type="button"
                      data-testid={`ceremony-thumb-${cover.slug_key}`}
                      onClick={() => {
                        if (matchedMoment) {
                          setSelectedMoment(selectedMoment === matchedMoment ? 'ALL' : matchedMoment);
                        } else {
                          setSelectedMoment('ALL');
                        }
                      }}
                      className={`relative w-28 h-16 rounded-2xl overflow-hidden shrink-0 cursor-pointer transition active:scale-95 ${
                        isActive ? 'ring-2 ring-[#C97A63]' : 'ring-1 ring-black/10 dark:ring-white/15'
                      }`}
                    >
                      <img
                        src={cover.image_data}
                        alt={cover.title}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent flex items-end p-2">
                        <span className="text-[11px] font-bold text-white truncate drop-shadow">
                          {cover.title}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {selectMode && (
          <div className="p-3 rounded-2xl bg-[#FF3B30]/10 border border-[#FF3B30]/25 flex items-center justify-between gap-3" data-testid="bulk-delete-bar">
            <span className="text-xs font-medium text-[#D70015] dark:text-[#FF453A]">
              {lang === 'ne' ? `तपाईंको ${selectedDeleteIds.size} फोटो छानिएको छ` : `${selectedDeleteIds.size} of your photo(s) selected`}
            </span>
            <button type="button" disabled={selectedDeleteIds.size === 0} onClick={handleBulkDeleteSelected} data-testid="confirm-bulk-delete-btn" className="min-h-[34px] px-3.5 rounded-full bg-[#FF3B30] text-white text-xs font-semibold flex items-center gap-1 disabled:opacity-40 cursor-pointer">
              <Trash2 className="w-3.5 h-3.5" /> {lang === 'ne' ? 'छानिएका मेटाउनुहोस्' : `Delete Selected (${selectedDeleteIds.size})`}
            </button>
          </div>
        )}

        {loading ? <StateBanner type="loading" title="Loading Wedding Album..." /> : error ? <StateBanner type="error" title="Gallery Unavailable" subtitle={error} /> : tab === 'blessings' ? (
          <GuestbookBlessingsSection eventId={eventId} token={token} defaultAuthor={guestName} coupleNames={coupleNames} />
        ) : (
          <>
            {(tab === 'my' || tab === 'family') && !consentFace && (
              <FaceConsentGateCard onAccept={() => { const s = getStoredSession(eventId); saveStoredSession({ eventId, token: token || s?.token || '', displayName: guestName || s?.displayName || 'Guest', sessionId: s?.sessionId || 'local', consentFace: true }); setConsentFace(true); }} onDecline={() => setTab('main')} />
            )}
            {tab === 'my' && consentFace && <MyPhotosSelfieBar selfieCount={mySelfieEmbeddings.length} matchCount={displayedPhotos.length} faceBusy={faceBusy} onUpload={(f) => handleSelfieUpload(f, 'me')} />}
            {tab === 'family' && consentFace && <FamilyProfilesBar newPersonLabel={newPersonLabel} setNewPersonLabel={setNewPersonLabel} familyProfiles={familyProfiles} activeProfileId={activeProfileId} setActiveProfileId={setActiveProfileId} onRemoveProfile={async (id) => { await deleteFamilyProfile(id); setFamilyProfiles((p) => p.filter((x) => x.id !== id)); }} onUpload={(f) => handleSelfieUpload(f, 'family')} />}
            {(tab === 'main' || consentFace) && (
              displayedPhotos.length === 0 ? <StateBanner type="empty" title={t('emptyGallery')} /> : (
                <>
                  {/* Napkin Sketch × Kululu Album Hub: Random Photo Strip + 3-Card Album Showcase */}
                  {tab === 'main' && (
                    <div className="space-y-3.5" data-testid="kululu-napkin-hub">
                      {/* Horizontal strip of recent/random uploaded photos -> tap to open TikTok Reel */}
                      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
                        {photos.slice(0, 8).map((p) => (
                          <button
                            key={`strip-${p.id}`}
                            type="button"
                            onClick={() => setReelMode(true)}
                            className="relative w-16 h-20 rounded-2xl overflow-hidden shrink-0 bg-[#F2F2F7] dark:bg-[#2C2C2E] ring-1 ring-black/[0.06] dark:ring-white/[0.1] active:scale-95 transition cursor-pointer"
                          >
                            <img
                              src={buildPhotoFileUrl(p.id, token, { guestName })}
                              alt={p.uploader_name}
                              loading="lazy"
                              className="w-full h-full object-cover"
                            />
                          </button>
                        ))}
                      </div>

                      {/* 3-Card Kululu-Style Album Showcase (Left: Ceremony 1, Center Hero: View Full Album, Right: Ceremony 2) */}
                      <div className="grid grid-cols-3 gap-2.5 items-end">
                        {(
                          [
                            {
                              key: 'Party',
                              label: lang === 'ne' ? 'विवाह' : 'Wedding',
                              img: photos[1] ? buildPhotoFileUrl(photos[1].id, token, { guestName }) : reelLeadThumbSrc,
                              hero: false
                            },
                            {
                              key: 'ALL',
                              label: lang === 'ne' ? 'पूरा एल्बम' : 'View Full Album',
                              sub: `${photos.length} ${lang === 'ne' ? 'फोटो' : 'photos'}`,
                              img: reelLeadThumbSrc,
                              hero: true
                            },
                            {
                              key: 'Mehendi',
                              label: lang === 'ne' ? 'मेहन्दी' : 'Mehendi',
                              img: photos[2] ? buildPhotoFileUrl(photos[2].id, token, { guestName }) : reelLeadThumbSrc,
                              hero: false
                            }
                          ] as Array<{ key: 'Party' | 'ALL' | 'Mehendi'; label: string; sub?: string; img: string; hero: boolean }>
                        ).map((card) => {
                          const active = selectedMoment === card.key;
                          return (
                            <button
                              key={card.key}
                              type="button"
                              onClick={() => setSelectedMoment(card.key)}
                              className={`relative rounded-[22px] overflow-hidden text-left transition active:scale-[0.97] cursor-pointer ${
                                card.hero ? 'h-40 shadow-lg' : 'h-32 shadow-sm'
                              } ${
                                active
                                  ? 'ring-2 ring-[#C97A63]'
                                  : 'ring-1 ring-black/[0.08] dark:ring-white/[0.12]'
                              }`}
                            >
                              {card.img && (
                                <img
                                  src={card.img}
                                  alt={card.label}
                                  className="w-full h-full object-cover"
                                />
                              )}
                              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-3">
                                <span className="text-[12.5px] font-bold tracking-tight text-white leading-tight line-clamp-2">
                                  {card.label}
                                </span>
                                {card.sub && (
                                  <span className="text-[10.5px] font-medium text-white/80 mt-0.5">
                                    {card.sub}
                                  </span>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Clean TikTok-style Reel launcher */}
                  <button
                    type="button"
                    onClick={() => setReelMode(true)}
                    data-testid="auntie-reel-cta-btn"
                    className="w-full rounded-2xl bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08] px-3 py-2.5 flex items-center gap-3 text-left active:scale-[0.99] transition cursor-pointer"
                  >
                    <div className="relative w-11 h-14 rounded-xl overflow-hidden bg-[#F2F2F7] dark:bg-[#2C2C2E] shrink-0 flex items-center justify-center">
                      {reelLeadThumbSrc && !reelThumbFailed ? (
                        <img
                          src={reelLeadThumbSrc}
                          alt="Reel preview"
                          onError={() => setReelThumbFailed(true)}
                          className="w-full h-full object-cover"
                        />
                      ) : null}
                      <span className="absolute inset-0 flex items-center justify-center">
                        <span className="w-6 h-6 rounded-full bg-black/45 flex items-center justify-center">
                          <Play className="w-3 h-3 text-white fill-current ml-0.5" />
                        </span>
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[15px] font-semibold leading-snug text-[#1D1D1F] dark:text-white">
                        {lang === 'ne' ? 'टिकटक जस्तै स्वाइप गरेर फोटो हेर्नुहोस्' : 'Swipe photos like TikTok'}
                      </p>
                      <p className="text-[12px] text-[#6E6E73] dark:text-[#A1A1A6] truncate">
                        {displayedPhotos.length} {lang === 'ne' ? 'फोटो' : displayedPhotos.length === 1 ? 'photo' : 'photos'}
                        {' · '}
                        {lang === 'ne' ? 'दुई पटक थिचेर ❤️ दिनुहोस्' : 'Double-tap to ❤️'}
                      </p>
                    </div>
                    <span className="px-4 h-9 rounded-full bg-[#FE2C55] text-white text-[13px] font-semibold flex items-center gap-1 shrink-0">
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span className="hidden sm:inline">{lang === 'ne' ? 'हेर्नुहोस्' : 'Watch'}</span>
                    </span>
                  </button>

                  {/* Glowing Circle "See Your Likes Here" + Most Popular Uploads Hooks */}
                  {tab === 'main' && (
                    <EngagementHooksBar
                      myUploadsCount={myUploadsCount}
                      myTotalLikes={myTotalLikes}
                      unreadLikes={unreadLikesCount}
                      isPopularActive={sortBy === 'popular' && selectedMoment !== 'MINE'}
                      isMyLikesActive={selectedMoment === 'MINE' && sortBy === 'popular'}
                      topPhotoHearts={popularLeaderboard.topHearts}
                      isTopOneMine={popularLeaderboard.isTopOneMine}
                      onClickYourLikes={() => {
                        markLikesSeen();
                        setSelectedMoment('MINE');
                        setSortBy('popular');
                      }}
                      onTogglePopular={() => {
                        if (sortBy === 'popular' && selectedMoment !== 'MINE') {
                          setSortBy('recent');
                        } else {
                          setSelectedMoment('ALL');
                          setSortBy('popular');
                        }
                      }}
                    />
                  )}

                  <GuestPhotoGrid photos={displayedPhotos} token={token} guestName={guestName} localThumbs={localThumbMap} likedIds={likedPhotoIds} popularRankMap={sortBy === 'popular' ? popularLeaderboard.rankMap : undefined} tab={tab} selectMode={selectMode} selectedIds={selectedDeleteIds} onToggleSelect={(id) => setSelectedDeleteIds((prev) => { const next = new Set(prev); if (next.has(id)) next.delete(id); else next.add(id); return next; })} onOpenViewer={setViewerIndex} onHeart={handleHeartPhoto} onNotMe={(id) => setExcludedMyPhotoIds((s) => new Set(s).add(id))} onDeleteSingle={handleDeleteSingle} />
                </>
              )
            )}
            <div className="pt-4 space-y-3">
              <div className="flex flex-wrap items-center justify-center gap-3 text-[12px]">
                <VoiceGuidePill topic="gallery" labelEn="Audio Guide" labelNe="गाइड सुन्नुहोस्" />
                <button
                  type="button"
                  onClick={() => setShowHelp((s) => !s)}
                  className="min-h-[36px] px-3 rounded-full text-[#6E6E73] dark:text-[#A1A1A6] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] font-medium flex items-center gap-1.5 cursor-pointer"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>{lang === 'ne' ? 'सहयोग गाइड' : 'Help & Guide'}</span>
                </button>
                <span className="text-black/15 dark:text-white/15">•</span>
                <button
                  type="button"
                  data-testid="delete-my-uploads-btn"
                  onClick={async () => {
                    if (
                      !window.confirm(
                        lang === 'ne'
                          ? 'तपाईंले अपलोड गरेका सबै फोटो मेटिन्छन्। पक्का हो?'
                          : 'Delete ALL photos you uploaded? This cannot be undone.'
                      )
                    )
                      return;
                    const delRes = await fetch(`/api/events/${eventId}/photos`, {
                      method: 'DELETE',
                      headers: { 'Content-Type': 'application/json', 'X-Guest-Token': token },
                      body: JSON.stringify({ delete_all_mine: true, uploader_name: guestName })
                    });
                    const delData = delRes.ok
                      ? ((await delRes.json().catch(() => ({}))) as { deleted_ids?: string[] })
                      : {};
                    const deletedIdSet = new Set(delData.deleted_ids || []);
                    for (const p of photos.filter((x) => deletedIdSet.has(x.id) && x.client_id)) {
                      await deleteLocalPhotoRecord(p.client_id!).catch(() => {});
                    }
                    for (const lp of localPhotos) {
                      if (!lp.serverPhotoId || deletedIdSet.has(lp.serverPhotoId)) {
                        await deleteLocalPhotoRecord(lp.clientId).catch(() => {});
                      }
                    }
                    await clearLocalFaceCache(eventId);
                    setMySelfieEmbeddings([]);
                    setFamilyProfiles([]);
                    await refreshLocalPhotos();
                    await loadGallery();
                  }}
                  className="min-h-[36px] px-3 rounded-full text-red-600 dark:text-red-400 hover:bg-red-500/10 font-medium flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> {t('deleteMyData')}
                </button>
                <span className="text-black/15 dark:text-white/15">•</span>
                <button
                  type="button"
                  onClick={() => navigate('/couple')}
                  data-testid="footer-couple-admin-link"
                  className="min-h-[36px] px-3 rounded-full text-[#6E6E73] dark:text-[#A1A1A6] hover:text-[#1C1C1E] dark:hover:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.08] font-medium cursor-pointer transition"
                >
                  {lang === 'ne' ? 'जोडी एडमिन' : 'Couple Admin'}
                </button>
              </div>
              {showHelp && <GuestFaqCard />}
            </div>
          </>
        )}
      </main>
      {reelMode && (
        <TikTokPhotoFeed
          photos={displayedPhotos}
          token={token}
          guestName={guestName}
          coupleNames={coupleNames || t('mainGallery')}
          likedIds={likedPhotoIds}
          onSwitchToGrid={() => setReelMode(false)}
          onOpenCamera={() => navigate(`/w/${eventId}/camera`)}
          onHeart={(id) => handleHeartPhoto(id)}
          onLikeOnly={(id) => handleHeartPhoto(id, undefined, { onlyLike: true })}
          onShare={handleShareWhatsApp}
          onDeleteSingle={handleDeleteSingle}
        />
      )}
      {activeStory && activeStorySlides.length > 0 && (
        <InstantStoryViewer
          slides={activeStorySlides}
          initialIndex={activeStory.initialIndex}
          likedIds={likedPhotoIds}
          onClose={() => setActiveStory(null)}
          onDeleteSlide={handleDeleteStorySlide}
          onHeartSlide={(s) => s.serverPhotoId && handleHeartPhoto(s.serverPhotoId)}
        />
      )}
      {activeViewerPhoto && viewerIndex !== null && <FullscreenPhotoViewer photo={activeViewerPhoto} index={viewerIndex} total={displayedPhotos.length} token={token} guestName={guestName} faceSearchEnabled={faceSearchEnabled} onClose={() => setViewerIndex(null)} onPrev={() => setViewerIndex(viewerIndex - 1)} onNext={() => setViewerIndex(viewerIndex + 1)} onTagMom={(p) => handleLabelFaceFromViewer(p, 'Mom')} onDeletePhoto={handleDeleteSingle} />}
      {/* Iconic TikTok-Style 5-Slot Bottom Navigation Bar with Center [ + ] Camera Button */}
      <nav className="fixed bottom-0 inset-x-0 z-30 backdrop-blur-2xl bg-[#F2F2F7]/95 dark:bg-[#0B0B0C]/95 border-t border-black/[0.06] dark:border-white/[0.08] px-2 py-1.5 flex items-center justify-around" data-testid="guest-gallery-tabbar">
        <button type="button" data-testid="gallery-tab-main" onClick={() => setTab('main')} className={`min-h-[46px] px-2 rounded-xl flex flex-col items-center justify-center text-[10px] font-semibold cursor-pointer ${tab === 'main' ? 'text-[#1C1C1E] dark:text-white' : 'text-neutral-400'}`}><Images className="w-5 h-5 mb-0.5" /><span>{lang === 'ne' ? 'एल्बम' : 'Album'}</span></button>
        {faceSearchEnabled && (
          <button type="button" data-testid="gallery-tab-my" onClick={() => setTab('my')} className={`min-h-[46px] px-2 rounded-xl flex flex-col items-center justify-center text-[10px] font-semibold cursor-pointer ${tab === 'my' ? 'text-[#1C1C1E] dark:text-white' : 'text-neutral-400'}`}><Smile className="w-5 h-5 mb-0.5" /><span>{t('myPhotos')}</span></button>
        )}
        <button
          type="button"
          onClick={() => navigate(cameraPath)}
          data-testid="back-to-camera-btn"
          aria-label="Open Wedding Camera"
          className="w-12 h-8 rounded-xl bg-[#1C1C1E] dark:bg-white text-white dark:text-black flex items-center justify-center active:scale-95 transition cursor-pointer shrink-0"
          style={{ boxShadow: '-3px 0 0 #25F4EE, 3px 0 0 #FE2C55' }}
        >
          <Plus className="w-5 h-5 stroke-[3]" />
        </button>
        {faceSearchEnabled && (
          <button type="button" data-testid="gallery-tab-family" onClick={() => setTab('family')} className={`min-h-[46px] px-2 rounded-xl flex flex-col items-center justify-center text-[10px] font-semibold cursor-pointer ${tab === 'family' ? 'text-[#1C1C1E] dark:text-white' : 'text-neutral-400'}`}><Heart className="w-5 h-5 mb-0.5" /><span>{lang === 'ne' ? 'परिवार' : 'Family'}</span></button>
        )}
        <button type="button" data-testid="gallery-tab-blessings" onClick={() => setTab('blessings')} className={`min-h-[46px] px-2 rounded-xl flex flex-col items-center justify-center text-[10px] font-semibold cursor-pointer ${tab === 'blessings' ? 'text-[#1C1C1E] dark:text-white' : 'text-neutral-400'}`}><MessageSquareHeart className="w-5 h-5 mb-0.5" /><span>{lang === 'ne' ? 'आशीर्वाद' : 'Blessings'}</span></button>
      </nav>
    </div>
  );
};
