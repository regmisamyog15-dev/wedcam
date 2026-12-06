import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Images,
  Smile,
  Heart,
  Trash2,
  Tv,
  Share2,
  MessageSquareHeart,
  HelpCircle,
  CheckSquare,
  Plus,
  Play,
  ArrowLeft
} from 'lucide-react';
import { LanguageToggle, StateBanner, AppleBackButton } from '../design/components';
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
  canGuestDeletePhoto,
  FaceConsentGateCard,
  MyPhotosSelfieBar,
  FamilyProfilesBar,
  FullscreenPhotoViewer
} from '../components/GallerySections';
import { GuestPhotoGrid, GalleryMediaPhoto } from '../components/GuestPhotoGrid';
import { GuestbookBlessingsSection } from '../components/GuestbookSection';
import { GuestFaqCard } from '../components/GuestFaqCard';
import { InstantStoryViewer, StorySlide } from '../components/InstantStoryViewer';
import { RecentStoriesStrip } from '../components/RecentStoriesStrip';
import { VoiceGuidePill } from '../components/VoiceGuidePill';
import { TikTokPhotoFeed } from '../components/TikTokPhotoFeed';
import { MediaThumbnail } from '../components/ThumbnailStudioCard';
import { EngagementHooksBar, NewLikeNotificationToast } from '../components/EngagementHooksBar';

function slugifyThumbKey(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[&+/]+/g, ' ')
    .replace(/[^a-z0-9\s-]+/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

type AlbumViewMode = 'hub' | 'full' | 'custom' | 'filtered';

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
  const [eventType, setEventType] = useState<'wedding' | 'party'>('wedding');
  const [customTags, setCustomTags] = useState<string[]>([]);
  const [customAlbumTitle, setCustomAlbumTitle] = useState<string>('Untitled');
  const [photos, setPhotos] = useState<GalleryMediaPhoto[]>([]);
  const [uploaders, setUploaders] = useState<string[]>([]);
  const [selectedUploader, setSelectedUploader] = useState('ALL');
  const [selectedMoment, setSelectedMoment] = useState<string>(() => {
    try {
      const v = new URLSearchParams(window.location.search).get('view');
      return v === 'my-likes' ? 'MINE' : 'ALL';
    } catch {
      return 'ALL';
    }
  });
  const [albumView, setAlbumView] = useState<AlbumViewMode>(() => {
    try {
      const v = new URLSearchParams(window.location.search).get('view');
      return v === 'popular' || v === 'my-likes' ? 'filtered' : 'hub';
    } catch {
      return 'hub';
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
      const res = await fetch(
        `/api/events/${eventId}/photos?t=${encodeURIComponent(activeToken)}&guest_name=${encodeURIComponent(activeName)}`
      );
      const data = (await res.json()) as {
        error?: string;
        couple_names: string;
        gallery_state: 'collecting' | 'published';
        face_search_enabled: boolean;
        event_type?: 'wedding' | 'party';
        custom_tags?: string[];
        custom_album_title?: string;
        photos: GalleryMediaPhoto[];
        uploaders: string[];
      };
      if (!res.ok) {
        try {
          localStorage.removeItem(`wc_gallery_cache_${eventId}`);
        } catch {
          /* ignore */
        }
        serverRejected = true;
        throw new Error(data.error || 'Could not load gallery');
      }
      const cleanTags = Array.isArray(data.custom_tags)
        ? data.custom_tags.filter((x): x is string => typeof x === 'string' && x.trim().length > 0).slice(0, 3)
        : [];
      const cleanCustomTitle = (data.custom_album_title || '').trim() || 'Untitled';
      const cleanEventType: 'wedding' | 'party' = data.event_type === 'party' ? 'party' : 'wedding';

      setCoupleNames(data.couple_names);
      setGalleryState(data.gallery_state);
      setFaceSearchEnabled(data.face_search_enabled);
      setEventType(cleanEventType);
      setCustomTags(cleanTags);
      setCustomAlbumTitle(cleanCustomTitle);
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
            event_type: cleanEventType,
            custom_tags: cleanTags,
            custom_album_title: cleanCustomTitle,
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
      try {
        const cachedRaw = serverRejected ? null : localStorage.getItem(`wc_gallery_cache_${eventId}`);
        if (cachedRaw) {
          const cached = JSON.parse(cachedRaw) as {
            couple_names?: string;
            gallery_state?: 'collecting' | 'published';
            face_search_enabled?: boolean;
            event_type?: 'wedding' | 'party';
            custom_tags?: string[];
            custom_album_title?: string;
            photos?: GalleryMediaPhoto[];
            uploaders?: string[];
          };
          setCoupleNames(cached.couple_names || 'Event Album');
          setGalleryState(cached.gallery_state || 'collecting');
          setFaceSearchEnabled(Boolean(cached.face_search_enabled));
          setEventType(cached.event_type === 'party' ? 'party' : 'wedding');
          setCustomTags(Array.isArray(cached.custom_tags) ? cached.custom_tags.slice(0, 3) : []);
          setCustomAlbumTitle((cached.custom_album_title || '').trim() || 'Untitled');
          setPhotos(cached.photos || []);
          setUploaders(cached.uploaders || []);
          setError(null);
          return;
        }
      } catch {
        /* ignore */
      }
      if (!navigator.onLine) {
        setCoupleNames((prev) => prev || 'Event Album');
        setError(null);
        return;
      }
      setError(err instanceof Error ? err.message : 'Failed to load gallery');
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    loadGallery();
  }, [loadGallery]);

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

  const handleDeleteSingle = async (photo: GalleryMediaPhoto) => {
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
    const text = `Snap & view photos from ${coupleNames || 'our'} Album: ${shareUrl}`;
    if (navigator.share) navigator.share({ title: `${coupleNames} Album`, text, url: shareUrl }).catch(() => {});
    else window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  const handleSelfieUpload = async (file: File | null, target: 'me' | 'family') => {
    if (!file) return;
    setFaceBusy(true);
    try {
      const emb = await extractEmbeddingFromImageBlob(file);
      if (target === 'me') setMySelfieEmbeddings((prev) => [...prev.slice(-2), emb]);
      else if (newPersonLabel.trim()) {
        const prof = await saveFamilyProfile({
          id: crypto.randomUUID(),
          eventId,
          label: newPersonLabel.trim(),
          embedding: Array.from(emb)
        });
        setFamilyProfiles((prev) => [...prev, prof]);
        setActiveProfileId(prof.id);
        setNewPersonLabel('');
      }
      setEventFaces(await fetchAndCacheEventFaces(eventId, token));
    } finally {
      setFaceBusy(false);
    }
  };

  const handleLabelFaceFromViewer = async (photo: GalleryMediaPhoto, label: string) => {
    setFaceBusy(true);
    try {
      const photoFace = eventFaces.find((f) => f.photo_id === photo.id);
      const emb = photoFace
        ? new Int8Array(photoFace.embedding)
        : await extractEmbeddingFromBox(
            await (await fetch(buildPhotoFileUrl(photo.id, token, { guestName }))).blob()
          );
      const prof = await saveFamilyProfile({
        id: crypto.randomUUID(),
        eventId,
        label: label.trim(),
        embedding: Array.from(emb)
      });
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
      /* ignore */
    }
  }, [eventId, myUploadsCount, myTotalLikes]);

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
        canDelete: serverMatch
          ? canGuestDeletePhoto(serverMatch)
          : Date.now() - Date.parse(lp.capturedAt) <= 7 * 86400 * 1000,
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

  // Custom album matches photos tagged with customAlbumTitle (case-insensitive)
  const customAlbumPhotos = useMemo(() => {
    const target = (customAlbumTitle || 'Untitled').trim().toLowerCase();
    return photos.filter((p) => (p.moment || '').trim().toLowerCase() === target);
  }, [photos, customAlbumTitle]);

  const displayedPhotos = useMemo(() => {
    let base = photos;
    if (tab === 'main' && albumView === 'custom') {
      base = customAlbumPhotos;
    } else if (selectedMoment === 'MINE') {
      base = base.filter((p) => p.is_mine);
    } else if (selectedMoment !== 'ALL') {
      const target = selectedMoment.toLowerCase();
      base = base.filter((p) => (p.moment || '').trim().toLowerCase() === target);
    }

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
  }, [
    tab,
    albumView,
    customAlbumPhotos,
    photos,
    selectedMoment,
    selectedUploader,
    sortBy,
    mySelfieEmbeddings,
    eventFaces,
    excludedMyPhotoIds,
    familyProfiles,
    activeProfileId
  ]);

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

  const fullAlbumCoverThumb = ceremonyThumbMap['full-album'] || ceremonyThumbMap['full'] || null;
  const customAlbumSlug = slugifyThumbKey(customAlbumTitle || 'Untitled');
  const customAlbumCoverThumb =
    ceremonyThumbMap[customAlbumSlug] ||
    ceremonyThumbMap['custom-album'] ||
    ceremonyThumbMap['untitled'] ||
    null;

  const reelLeadPhoto = (albumView === 'hub' ? photos[0] : displayedPhotos[0]) || photos[0] || null;
  const reelLeadThumbSrc = reelLeadPhoto
    ? (reelLeadPhoto.client_id && localThumbMap[reelLeadPhoto.client_id]) ||
      localThumbMap[reelLeadPhoto.id] ||
      buildPhotoFileUrl(reelLeadPhoto.id, token, { guestName })
    : '';

  useEffect(() => {
    setReelThumbFailed(false);
  }, [reelLeadPhoto?.id]);

  // Filter pills: ONLY All, Mine, and owner-verified custom_tags (max 3)
  const filterPills = useMemo(() => ['ALL', 'MINE', ...customTags.slice(0, 3)], [customTags]);

  const activeGridHeading = useMemo(() => {
    if (albumView === 'custom') return customAlbumTitle || 'Untitled';
    if (albumView === 'full') return lang === 'ne' ? 'पूरा एल्बम' : 'Full Album';
    if (selectedMoment === 'MINE') return lang === 'ne' ? 'मेरा फोटोहरू' : 'My Uploads';
    if (selectedMoment !== 'ALL') return selectedMoment;
    return lang === 'ne' ? 'सबै फोटो र भिडियो' : 'All Photos & Videos';
  }, [albumView, customAlbumTitle, selectedMoment, lang]);

  const guestbookTabLabel =
    eventType === 'party'
      ? lang === 'ne'
        ? 'सन्देश'
        : 'Messages'
      : lang === 'ne'
        ? 'आशीर्वाद'
        : 'Blessings';

  return (
    <div className="min-h-dvh flex flex-col bg-gradient-to-b from-[#FFFFFF] via-[#FAF9F7] to-[#F5F2EC] text-[#1C1917] pb-24">
      <NewLikeNotificationToast
        delta={newLikesToastDelta}
        totalLikes={myTotalLikes}
        onViewMyLikes={() => {
          markLikesSeen();
          setTab('main');
          setSelectedMoment('MINE');
          setSortBy('popular');
          setAlbumView('filtered');
        }}
        onDismiss={markLikesSeen}
      />

      {/* Bright, Airy Kululu-Style Frosted White Header */}
      <header className="apple-glass-nav bg-white/90 border-b border-[#EAE5DC] px-3 sm:px-4 py-2.5 flex items-center justify-between gap-1.5 sticky top-0 z-20">
        <div className="flex items-center gap-1.5 min-w-0">
          <AppleBackButton to="/" label="Home" />
          <span
            className="font-semibold text-[14px] sm:text-[15px] tracking-[-0.01em] text-[#1C1917] truncate max-w-[115px] sm:max-w-[220px]"
            data-testid="gallery-header-title"
          >
            {coupleNames || t('mainGallery')}
          </span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setReelMode(true)}
            data-testid="open-tiktok-reel-btn"
            className="min-h-[32px] px-2.5 sm:px-3 rounded-full bg-[#1C1917] text-white text-[11px] font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap active:scale-95 transition shrink-0 shadow-xs"
            style={{ boxShadow: '-2px 0 0 #25F4EE, 2px 0 0 #FE2C55' }}
            title="Swipe photos like TikTok"
          >
            <Play className="w-3 h-3 fill-current shrink-0" />
            <span>{lang === 'ne' ? 'रील हेर्नुहोस्' : 'Watch Reel'}</span>
          </button>
          <button
            type="button"
            onClick={handleShareWhatsApp}
            className="w-8 h-8 rounded-full hover:bg-black/[0.05] text-[#57534E] flex items-center justify-center cursor-pointer transition"
            data-testid="whatsapp-share-btn"
            title="Share Album"
          >
            <Share2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => navigate(livePath)}
            className="w-8 h-8 rounded-full hover:bg-black/[0.05] text-[#57534E] flex items-center justify-center cursor-pointer transition"
            data-testid="open-live-wall-btn"
            title="Live Projector Wall"
          >
            <Tv className="w-4 h-4" />
          </button>
          <LanguageToggle />
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 pt-4 pb-6 space-y-4">
        {galleryState === 'collecting' && (
          <div
            className="px-4 py-2.5 rounded-2xl bg-white border border-[#EAE5DC] shadow-[0_1px_3px_rgba(28,25,23,0.03)] text-[12px] text-[#57534E] flex items-center justify-between gap-2"
            data-testid="collecting-state-banner"
          >
            <span className="truncate">{t('collectingNotice')}</span>
            <span className="px-2.5 py-0.5 rounded-full bg-[#F5F2EC] text-[#57534E] text-[11px] font-semibold shrink-0">
              Private
            </span>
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

        {/* Clean Filter Bar: ONLY All, Mine, and Owner-Verified Custom Tags (max 3) */}
        {tab !== 'blessings' && (
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5" data-testid="owner-tag-filter-bar">
              {filterPills.map((m) => {
                const isActive =
                  albumView !== 'hub' &&
                  albumView !== 'custom' &&
                  selectedMoment === m;
                const thumb = ceremonyThumbMap[slugifyThumbKey(m)];
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setSelectedMoment(m);
                      setSortBy('recent');
                      setAlbumView(m === 'ALL' ? 'full' : 'filtered');
                    }}
                    data-testid={`filter-moment-${m}`}
                    className={`min-h-[34px] px-3.5 rounded-full text-[12.5px] font-semibold transition cursor-pointer shrink-0 inline-flex items-center gap-1.5 ${
                      isActive
                        ? 'bg-[#1C1917] text-white shadow-xs'
                        : 'bg-white text-[#57534E] border border-[#E7E2D8] hover:border-[#CFC6B8] hover:text-[#1C1917]'
                    }`}
                  >
                    {thumb && m !== 'ALL' && m !== 'MINE' && (
                      <img
                        src={thumb.image_data}
                        alt={m}
                        className="w-4 h-4 rounded-full object-cover shrink-0 ring-1 ring-black/10"
                      />
                    )}
                    <span>
                      {m === 'ALL'
                        ? lang === 'ne'
                          ? 'सबै'
                          : 'All'
                        : m === 'MINE'
                          ? lang === 'ne'
                            ? `मेरा (${myUploadsCount})`
                            : `Mine (${myUploadsCount})`
                          : m}
                    </span>
                  </button>
                );
              })}
            </div>

            {albumView !== 'hub' && (
              <div className="flex items-center gap-1.5 shrink-0">
                {myDeletableCount > 0 && (
                  <button
                    type="button"
                    data-testid="toggle-select-delete-btn"
                    onClick={() => {
                      setSelectMode(!selectMode);
                      setSelectedDeleteIds(new Set());
                    }}
                    className={`min-h-[34px] px-3 rounded-full text-[12px] font-semibold flex items-center gap-1 cursor-pointer transition ${
                      selectMode
                        ? 'bg-[#FF3B30] text-white'
                        : 'bg-white text-[#57534E] border border-[#E7E2D8]'
                    }`}
                  >
                    <CheckSquare className="w-3.5 h-3.5" />
                    <span>{selectMode ? (lang === 'ne' ? 'रद्द' : 'Cancel') : lang === 'ne' ? 'छान्नुहोस्' : 'Select'}</span>
                  </button>
                )}
                {tab === 'main' && uploaders.length > 1 && (
                  <select
                    value={selectedUploader}
                    onChange={(e) => setSelectedUploader(e.target.value)}
                    data-testid="guest-uploader-filter"
                    className="min-h-[34px] px-2.5 rounded-full bg-white border border-[#E7E2D8] text-[12px] font-medium text-[#1C1917]"
                  >
                    <option value="ALL">All ({photos.length})</option>
                    {uploaders.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}
          </div>
        )}

        {selectMode && (
          <div
            className="p-3 rounded-2xl bg-[#FF3B30]/10 border border-[#FF3B30]/25 flex items-center justify-between gap-3"
            data-testid="bulk-delete-bar"
          >
            <span className="text-xs font-medium text-[#D70015]">
              {lang === 'ne'
                ? `तपाईंको ${selectedDeleteIds.size} फोटो छानिएको छ`
                : `${selectedDeleteIds.size} of your item(s) selected`}
            </span>
            <button
              type="button"
              disabled={selectedDeleteIds.size === 0}
              onClick={handleBulkDeleteSelected}
              data-testid="confirm-bulk-delete-btn"
              className="min-h-[34px] px-3.5 rounded-full bg-[#FF3B30] text-white text-xs font-semibold flex items-center gap-1 disabled:opacity-40 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />{' '}
              {lang === 'ne' ? 'छानिएका मेटाउनुहोस्' : `Delete Selected (${selectedDeleteIds.size})`}
            </button>
          </div>
        )}

        {loading ? (
          <StateBanner type="loading" title="Loading Album..." />
        ) : error ? (
          <StateBanner type="error" title="Gallery Unavailable" subtitle={error} />
        ) : tab === 'blessings' ? (
          <GuestbookBlessingsSection
            eventId={eventId}
            token={token}
            defaultAuthor={guestName}
            coupleNames={coupleNames}
          />
        ) : (
          <>
            {(tab === 'my' || tab === 'family') && !consentFace && (
              <FaceConsentGateCard
                onAccept={() => {
                  const s = getStoredSession(eventId);
                  saveStoredSession({
                    eventId,
                    token: token || s?.token || '',
                    displayName: guestName || s?.displayName || 'Guest',
                    sessionId: s?.sessionId || 'local',
                    consentFace: true
                  });
                  setConsentFace(true);
                }}
                onDecline={() => setTab('main')}
              />
            )}
            {tab === 'my' && consentFace && (
              <MyPhotosSelfieBar
                selfieCount={mySelfieEmbeddings.length}
                matchCount={displayedPhotos.length}
                faceBusy={faceBusy}
                onUpload={(f) => handleSelfieUpload(f, 'me')}
              />
            )}
            {tab === 'family' && consentFace && (
              <FamilyProfilesBar
                newPersonLabel={newPersonLabel}
                setNewPersonLabel={setNewPersonLabel}
                familyProfiles={familyProfiles}
                activeProfileId={activeProfileId}
                setActiveProfileId={setActiveProfileId}
                onRemoveProfile={async (id) => {
                  await deleteFamilyProfile(id);
                  setFamilyProfiles((p) => p.filter((x) => x.id !== id));
                }}
                onUpload={(f) => handleSelfieUpload(f, 'family')}
              />
            )}

            {/* MAIN TAB — AIRY KULULU ALBUM HUB (2 BIG ALBUM BOXES, NO CLUTTERED PHOTO WALL) */}
            {tab === 'main' && albumView === 'hub' ? (
              <div className="space-y-4" data-testid="kululu-napkin-hub">
                {/* 2 BIG Generous Album Boxes with Classic Color Default Covers */}
                <div className="grid grid-cols-2 gap-3.5" data-testid="kululu-album-boxes">
                  {/* Box 1: Full Album */}
                  <button
                    type="button"
                    data-testid="album-box-full"
                    onClick={() => {
                      setSelectedMoment('ALL');
                      setSortBy('recent');
                      setAlbumView('full');
                    }}
                    className="relative h-[200px] sm:h-[228px] rounded-[24px] overflow-hidden text-center transition active:scale-[0.98] cursor-pointer shadow-[0_6px_24px_rgba(28,25,23,0.06)] hover:shadow-[0_10px_30px_rgba(28,25,23,0.1)] border border-[#E6DFD3] bg-[#F1EAE0]"
                  >
                    {fullAlbumCoverThumb ? (
                      <>
                        <img
                          src={fullAlbumCoverThumb.image_data}
                          alt="Full Album cover"
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent flex flex-col justify-end items-start p-4 text-left text-white">
                          <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/80">
                            {lang === 'ne' ? 'संग्रह' : 'Collection'}
                          </span>
                          <span className="editorial-serif text-[20px] sm:text-[23px] font-medium leading-tight mt-0.5">
                            {lang === 'ne' ? 'पूरा एल्बम' : 'Full Album'}
                          </span>
                          <span className="text-[12px] text-white/85 mt-1 tabular-nums">
                            {photos.length}{' '}
                            {lang === 'ne'
                              ? 'फोटो र भिडियो'
                              : photos.length === 1
                                ? 'moment'
                                : 'moments'}
                          </span>
                        </div>
                      </>
                    ) : (
                      /* Classic Warm Linen Solid-Color Editorial Default Cover */
                      <div className="w-full h-full p-5 flex flex-col items-center justify-center bg-[#F1EAE0] text-[#1C1917]">
                        <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#78716C]">
                          {lang === 'ne' ? 'सबै पलहरू' : 'Collection'}
                        </span>
                        <span className="text-[21px] sm:text-[24px] font-bold tracking-[-0.025em] leading-snug mt-2">
                          {lang === 'ne' ? 'पूरा एल्बम' : 'Full Album'}
                        </span>
                        <span className="w-8 h-px bg-[#1C1917]/20 my-3" />
                        <span className="text-[12px] font-medium text-[#57534E] tabular-nums">
                          {photos.length}{' '}
                          {lang === 'ne'
                            ? 'फोटो र भिडियो'
                            : photos.length === 1
                              ? 'memory'
                              : 'memories'}
                        </span>
                      </div>
                    )}
                  </button>

                  {/* Box 2: Owner Custom Album (defaults to "Untitled") */}
                  <button
                    type="button"
                    data-testid="album-box-custom"
                    onClick={() => {
                      setSortBy('recent');
                      setAlbumView('custom');
                    }}
                    className="relative h-[200px] sm:h-[228px] rounded-[24px] overflow-hidden text-center transition active:scale-[0.98] cursor-pointer shadow-[0_6px_24px_rgba(28,25,23,0.06)] hover:shadow-[0_10px_30px_rgba(28,25,23,0.1)] border border-[#DCE2D7] bg-[#E8EDE5]"
                  >
                    {customAlbumCoverThumb ? (
                      <>
                        <img
                          src={customAlbumCoverThumb.image_data}
                          alt={customAlbumTitle || 'Untitled'}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent flex flex-col justify-end items-start p-4 text-left text-white">
                          <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/80">
                            {lang === 'ne' ? 'विशेष एल्बम' : 'Album'}
                          </span>
                          <span className="editorial-serif text-[20px] sm:text-[23px] font-medium leading-tight mt-0.5 line-clamp-2">
                            {customAlbumTitle || 'Untitled'}
                          </span>
                          <span className="text-[12px] text-white/85 mt-1 tabular-nums">
                            {customAlbumPhotos.length}{' '}
                            {lang === 'ne'
                              ? 'फोटो र भिडियो'
                              : customAlbumPhotos.length === 1
                                ? 'item'
                                : 'items'}
                          </span>
                        </div>
                      </>
                    ) : (
                      /* Classic Soft Sage-Ivory Solid-Color Editorial Default Cover */
                      <div className="w-full h-full p-5 flex flex-col items-center justify-center bg-[#E8EDE5] text-[#1C1917]">
                        <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#667063]">
                          {lang === 'ne' ? 'विशेष एल्बम' : 'Album'}
                        </span>
                        <span className="text-[21px] sm:text-[24px] font-bold tracking-[-0.025em] leading-snug mt-2 line-clamp-2">
                          {customAlbumTitle || 'Untitled'}
                        </span>
                        <span className="w-8 h-px bg-[#1C1917]/20 my-3" />
                        <span className="text-[12px] font-medium text-[#545E51] tabular-nums">
                          {customAlbumPhotos.length > 0
                            ? `${customAlbumPhotos.length} ${lang === 'ne' ? 'फोटो' : customAlbumPhotos.length === 1 ? 'memory' : 'memories'}`
                            : lang === 'ne'
                              ? 'एल्बम खोल्नुहोस्'
                              : 'Open album'}
                        </span>
                      </div>
                    )}
                  </button>
                </div>

                {/* Bright Airy Reel Launcher Card */}
                {photos.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setReelMode(true)}
                    data-testid="auntie-reel-cta-btn"
                    className="w-full rounded-2xl bg-white border border-[#EAE5DC] shadow-[0_2px_12px_rgba(28,25,23,0.04)] px-3.5 py-3 flex items-center gap-3 text-left active:scale-[0.99] transition cursor-pointer hover:border-[#D6CEC2]"
                  >
                    <div className="relative w-11 h-14 rounded-xl overflow-hidden bg-[#F1EAE0] shrink-0 flex items-center justify-center">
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
                      <p className="text-[15px] font-semibold leading-snug text-[#1C1917]">
                        {lang === 'ne' ? 'टिकटक जस्तै स्वाइप गरेर फोटो हेर्नुहोस्' : 'Swipe photos like TikTok'}
                      </p>
                      <p className="text-[12px] text-[#78716C] truncate">
                        {photos.length}{' '}
                        {lang === 'ne' ? 'फोटो र भिडियो' : photos.length === 1 ? 'memory' : 'memories'}
                        {' · '}
                        {lang === 'ne' ? 'दुई पटक थिचेर ❤️ दिनुहोस्' : 'Double-tap to ❤️'}
                      </p>
                    </div>
                    <span className="px-4 h-9 rounded-full bg-[#1C1917] text-white text-[13px] font-semibold flex items-center gap-1.5 shrink-0">
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span className="hidden sm:inline">{lang === 'ne' ? 'हेर्नुहोस्' : 'Watch'}</span>
                    </span>
                  </button>
                )}

                {/* Engagement Hooks (Your Likes & Popular) — tapping opens clean grid */}
                {photos.length > 0 && (
                  <EngagementHooksBar
                    myUploadsCount={myUploadsCount}
                    myTotalLikes={myTotalLikes}
                    unreadLikes={unreadLikesCount}
                    isPopularActive={false}
                    isMyLikesActive={false}
                    topPhotoHearts={popularLeaderboard.topHearts}
                    isTopOneMine={popularLeaderboard.isTopOneMine}
                    onClickYourLikes={() => {
                      markLikesSeen();
                      setSelectedMoment('MINE');
                      setSortBy('popular');
                      setAlbumView('filtered');
                    }}
                    onTogglePopular={() => {
                      setSelectedMoment('ALL');
                      setSortBy('popular');
                      setAlbumView('filtered');
                    }}
                  />
                )}

                {photos.length === 0 && (
                  <div className="rounded-[24px] bg-white border border-[#EAE5DC] py-10 px-6 text-center space-y-2 shadow-[0_2px_10px_rgba(28,25,23,0.03)]">
                    <p className="editorial-serif text-[19px] text-[#1C1917]">
                      {t('emptyGallery')}
                    </p>
                    <p className="text-[13px] text-[#78716C]">
                      {lang === 'ne'
                        ? 'तलको + बटन थिचेर पहिलो फोटो वा भिडियो खिच्नुहोस्।'
                        : 'Tap the + button below to capture the first photo or video.'}
                    </p>
                  </div>
                )}
              </div>
            ) : (tab === 'main' || consentFace) && (
              <div className="space-y-3.5">
                {tab === 'main' && (
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      data-testid="back-to-albums-btn"
                      onClick={() => {
                        setAlbumView('hub');
                        setSelectedMoment('ALL');
                        setSortBy('recent');
                        setSelectMode(false);
                        setSelectedDeleteIds(new Set());
                      }}
                      className="min-h-[34px] px-3.5 rounded-full bg-white border border-[#E7E2D8] hover:border-[#CFC6B8] text-[#1C1917] text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer shadow-2xs transition"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>{lang === 'ne' ? 'एल्बममा फर्कनुहोस्' : 'Back to Albums'}</span>
                    </button>
                    <div className="text-right min-w-0">
                      <p className="text-[13.5px] font-semibold text-[#1C1917] truncate">
                        {activeGridHeading}
                      </p>
                      <p className="text-[11px] text-[#78716C] tabular-nums">
                        {displayedPhotos.length}{' '}
                        {lang === 'ne' ? 'आइटम' : displayedPhotos.length === 1 ? 'item' : 'items'}
                      </p>
                    </div>
                  </div>
                )}

                {displayedPhotos.length === 0 ? (
                  <StateBanner
                    type="empty"
                    title={
                      albumView === 'custom'
                        ? lang === 'ne'
                          ? `"${customAlbumTitle || 'Untitled'}" एल्बममा अहिले फोटो छैन`
                          : `No memories in "${customAlbumTitle || 'Untitled'}" yet`
                        : t('emptyGallery')
                    }
                  />
                ) : (
                  <GuestPhotoGrid
                    photos={displayedPhotos}
                    token={token}
                    guestName={guestName}
                    localThumbs={localThumbMap}
                    likedIds={likedPhotoIds}
                    popularRankMap={sortBy === 'popular' ? popularLeaderboard.rankMap : undefined}
                    tab={tab}
                    selectMode={selectMode}
                    selectedIds={selectedDeleteIds}
                    onToggleSelect={(id) =>
                      setSelectedDeleteIds((prev) => {
                        const next = new Set(prev);
                        if (next.has(id)) next.delete(id);
                        else next.add(id);
                        return next;
                      })
                    }
                    onOpenViewer={setViewerIndex}
                    onHeart={handleHeartPhoto}
                    onNotMe={(id) => setExcludedMyPhotoIds((s) => new Set(s).add(id))}
                    onDeleteSingle={handleDeleteSingle}
                  />
                )}
              </div>
            )}

            <div className="pt-4 space-y-3">
              <div className="flex flex-wrap items-center justify-center gap-3 text-[12px]">
                <VoiceGuidePill topic="gallery" labelEn="Audio Guide" labelNe="गाइड सुन्नुहोस्" />
                <button
                  type="button"
                  onClick={() => setShowHelp((s) => !s)}
                  className="min-h-[36px] px-3 rounded-full text-[#57534E] hover:bg-black/[0.05] font-medium flex items-center gap-1.5 cursor-pointer"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>{lang === 'ne' ? 'सहयोग गाइड' : 'Help & Guide'}</span>
                </button>
                <span className="text-black/15">•</span>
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
                  className="min-h-[36px] px-3 rounded-full text-red-600 hover:bg-red-500/10 font-medium flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> {t('deleteMyData')}
                </button>
                <span className="text-black/15">•</span>
                <button
                  type="button"
                  onClick={() => navigate('/couple')}
                  data-testid="footer-couple-admin-link"
                  className="min-h-[36px] px-3 rounded-full text-[#57534E] hover:text-[#1C1917] hover:bg-black/[0.05] font-medium cursor-pointer transition"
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
          photos={albumView === 'hub' ? photos : displayedPhotos}
          token={token}
          guestName={guestName}
          coupleNames={coupleNames || t('mainGallery')}
          likedIds={likedPhotoIds}
          onSwitchToGrid={() => setReelMode(false)}
          onOpenCamera={() => navigate(cameraPath)}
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

      {activeViewerPhoto && viewerIndex !== null && (
        <FullscreenPhotoViewer
          photo={activeViewerPhoto}
          index={viewerIndex}
          total={displayedPhotos.length}
          token={token}
          guestName={guestName}
          faceSearchEnabled={faceSearchEnabled}
          onClose={() => setViewerIndex(null)}
          onPrev={() => setViewerIndex(viewerIndex - 1)}
          onNext={() => setViewerIndex(viewerIndex + 1)}
          onTagMom={(p) => handleLabelFaceFromViewer(p, 'Mom')}
          onDeletePhoto={handleDeleteSingle}
        />
      )}

      {/* Bright White Kululu-Style 5-Slot Bottom Navigation Bar */}
      <nav
        className="fixed bottom-0 inset-x-0 z-30 backdrop-blur-2xl bg-white/95 border-t border-[#EAE5DC] px-2 py-1.5 flex items-center justify-around shadow-[0_-4px_20px_rgba(28,25,23,0.04)]"
        data-testid="guest-gallery-tabbar"
      >
        <button
          type="button"
          data-testid="gallery-tab-main"
          onClick={() => setTab('main')}
          className={`min-h-[46px] px-2 rounded-xl flex flex-col items-center justify-center text-[10px] font-semibold cursor-pointer ${
            tab === 'main' ? 'text-[#1C1917]' : 'text-[#A8A29E]'
          }`}
        >
          <Images className="w-5 h-5 mb-0.5" />
          <span>{lang === 'ne' ? 'एल्बम' : 'Album'}</span>
        </button>
        {faceSearchEnabled && (
          <button
            type="button"
            data-testid="gallery-tab-my"
            onClick={() => setTab('my')}
            className={`min-h-[46px] px-2 rounded-xl flex flex-col items-center justify-center text-[10px] font-semibold cursor-pointer ${
              tab === 'my' ? 'text-[#1C1917]' : 'text-[#A8A29E]'
            }`}
          >
            <Smile className="w-5 h-5 mb-0.5" />
            <span>{t('myPhotos')}</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => navigate(cameraPath)}
          data-testid="back-to-camera-btn"
          aria-label="Open Camera"
          className="w-12 h-8 rounded-xl bg-[#1C1917] text-white flex items-center justify-center active:scale-95 transition cursor-pointer shrink-0"
          style={{ boxShadow: '-3px 0 0 #25F4EE, 3px 0 0 #FE2C55' }}
        >
          <Plus className="w-5 h-5 stroke-[3]" />
        </button>
        {faceSearchEnabled && (
          <button
            type="button"
            data-testid="gallery-tab-family"
            onClick={() => setTab('family')}
            className={`min-h-[46px] px-2 rounded-xl flex flex-col items-center justify-center text-[10px] font-semibold cursor-pointer ${
              tab === 'family' ? 'text-[#1C1917]' : 'text-[#A8A29E]'
            }`}
          >
            <Heart className="w-5 h-5 mb-0.5" />
            <span>{lang === 'ne' ? 'परिवार' : 'Family'}</span>
          </button>
        )}
        <button
          type="button"
          data-testid="gallery-tab-blessings"
          onClick={() => setTab('blessings')}
          className={`min-h-[46px] px-2 rounded-xl flex flex-col items-center justify-center text-[10px] font-semibold cursor-pointer ${
            tab === 'blessings' ? 'text-[#1C1917]' : 'text-[#A8A29E]'
          }`}
        >
          <MessageSquareHeart className="w-5 h-5 mb-0.5" />
          <span>{guestbookTabLabel}</span>
        </button>
      </nav>
    </div>
  );
};
