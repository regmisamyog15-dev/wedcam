import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Images, Smile, Heart, Trash2, Tv, Share2, MessageSquareHeart, HelpCircle, CheckSquare, Plus, PlaySquare } from 'lucide-react';
import { GlassBar, LanguageToggle, StateBanner, AppleBackButton } from '../design/components';
import { useI18n } from '../lib/i18n';
import { absorbUrlTokens, getStoredSession, saveStoredSession } from '../lib/session';
import { LocalPhotoRecord, getLocalPhotosForEvent, deleteLocalPhotoRecord } from '../lib/storage';
import { subscribeUploadQueue, triggerUploadDrain } from '../lib/uploadEngine';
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

export const GuestGalleryPage: React.FC = () => {
  const { eventId = '' } = useParams<{ eventId: string }>();
  const navigate = useNavigate();
  const { lang, t } = useI18n();

  const [tab, setTab] = useState<'main' | 'my' | 'family' | 'blessings'>('main');
  const [coupleNames, setCoupleNames] = useState('');
  const [galleryState, setGalleryState] = useState<'collecting' | 'published'>('collecting');
  const [faceSearchEnabled, setFaceSearchEnabled] = useState(true);
  const [photos, setPhotos] = useState<GalleryPhoto[]>([]);
  const [uploaders, setUploaders] = useState<string[]>([]);
  const [selectedUploader, setSelectedUploader] = useState('ALL');
  const [selectedMoment, setSelectedMoment] = useState<'ALL' | 'MINE' | 'Mehendi' | 'Swayamvar' | 'Reception'>('ALL');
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
    try {
      const res = await fetch(`/api/events/${eventId}/photos?t=${encodeURIComponent(activeToken)}&guest_name=${encodeURIComponent(activeName)}`);
      const data = (await res.json()) as { error?: string; couple_names: string; gallery_state: 'collecting' | 'published'; face_search_enabled: boolean; photos: GalleryPhoto[]; uploaders: string[] };
      if (!res.ok) throw new Error(data.error || 'Could not load gallery');
      setCoupleNames(data.couple_names);
      setGalleryState(data.gallery_state);
      setFaceSearchEnabled(data.face_search_enabled);
      setPhotos(data.photos || []);
      setUploaders(data.uploaders || []);
      if (data.face_search_enabled) {
        setEventFaces(await fetchAndCacheEventFaces(eventId, activeToken));
        setFamilyProfiles(await getFamilyProfiles(eventId));
      }
    } catch (err) {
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

  const handleHeartPhoto = async (photoId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setPhotos((prev) => prev.map((p) => (p.id === photoId ? { ...p, hearts: (p.hearts || 0) + 1 } : p)));
    await fetch(`/api/events/${eventId}/guestbook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Guest-Token': token },
      body: JSON.stringify({ action: 'heart', photo_id: photoId })
    }).catch(() => {});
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
    const shareUrl = `${window.location.origin}/e/${eventId}${token ? `?t=${encodeURIComponent(token)}` : ''}`;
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
      const emb = photoFace ? new Int8Array(photoFace.embedding) : await extractEmbeddingFromBox(await (await fetch(`/api/photos/${photo.id}/file?t=${encodeURIComponent(token)}`)).blob());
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
        src: lp.serverPhotoId ? `/api/photos/${lp.serverPhotoId}/file?t=${encodeURIComponent(token)}` : undefined,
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
        src: `/api/photos/${p.id}/file?t=${encodeURIComponent(token)}`,
        uploaderName: p.uploader_name,
        moment: p.moment,
        capturedAt: p.captured_at,
        statusLabel: 'uploaded',
        isMine: true,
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
        src: `/api/photos/${p.id}/file?t=${encodeURIComponent(token)}`,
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
  }, [photos, token]);

  const activeStorySlides = useMemo<StorySlide[]>(() => {
    if (!activeStory) return [];
    if (activeStory.kind === 'mine') return myStorySlides;
    return otherStoryGroups.find((g) => g.uploaderName === activeStory.uploaderName)?.slides || [];
  }, [activeStory, myStorySlides, otherStoryGroups]);

  const displayedPhotos = useMemo(() => {
    let base = photos;
    if (selectedMoment === 'MINE') base = base.filter((p) => p.is_mine);
    else if (selectedMoment !== 'ALL') base = base.filter((p) => (p.moment || 'Reception') === selectedMoment);
    if (tab === 'main') return selectedUploader === 'ALL' ? base : base.filter((p) => p.uploader_name === selectedUploader);
    if (tab === 'my') {
      if (mySelfieEmbeddings.length === 0) return [];
      const matched = matchEmbeddingAgainstFaces(mySelfieEmbeddings, eventFaces, 0.58);
      return base.filter((p) => matched.has(p.id) && !excludedMyPhotoIds.has(p.id));
    }
    const prof = familyProfiles.find((fp) => fp.id === activeProfileId) || familyProfiles[0];
    if (!prof) return [];
    const matched = matchEmbeddingAgainstFaces([new Int8Array(prof.embedding)], eventFaces, 0.58);
    return base.filter((p) => matched.has(p.id));
  }, [tab, photos, selectedMoment, selectedUploader, mySelfieEmbeddings, eventFaces, excludedMyPhotoIds, familyProfiles, activeProfileId]);

  const activeViewerPhoto = viewerIndex !== null ? displayedPhotos[viewerIndex] || null : null;

  return (
    <div className="min-h-dvh flex flex-col bg-[#F2F2F7] dark:bg-[#000000] text-[#1C1C1E] dark:text-white pb-24">
      <GlassBar className="px-4 py-2.5 flex items-center justify-between sticky top-0 z-20">
        <AppleBackButton to="/" label="Home" />
        <span className="font-semibold text-[15px] tracking-[-0.01em] truncate max-w-[140px]" data-testid="gallery-header-title">{coupleNames || t('mainGallery')}</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setReelMode(true)}
            data-testid="open-tiktok-reel-btn"
            className="min-h-[32px] px-2.5 rounded-full bg-black text-white dark:bg-white dark:text-black text-[11px] font-bold flex items-center gap-1 cursor-pointer"
            title="Swipe Like TikTok"
          >
            <PlaySquare className="w-3.5 h-3.5" />
            <span>{lang === 'ne' ? 'रील' : 'Reel'}</span>
          </button>
          <button type="button" onClick={handleShareWhatsApp} className="w-8 h-8 rounded-full hover:bg-black/[0.06] dark:hover:bg-white/[0.1] text-[#6E6E73] dark:text-[#A1A1A6] flex items-center justify-center cursor-pointer" data-testid="whatsapp-share-btn" title="Share Album"><Share2 className="w-4 h-4" /></button>
          <button type="button" onClick={() => navigate(`/e/${eventId}/live`)} className="w-8 h-8 rounded-full hover:bg-black/[0.06] dark:hover:bg-white/[0.1] text-[#6E6E73] dark:text-[#A1A1A6] flex items-center justify-center cursor-pointer" data-testid="open-live-wall-btn" title="Live Projector Wall"><Tv className="w-4 h-4" /></button>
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
            onOpenCamera={() => navigate(`/e/${eventId}/camera`)}
          />
        )}

        {tab !== 'blessings' && (
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {(['ALL', 'MINE', 'Mehendi', 'Swayamvar', 'Reception'] as const).map((m) => (
                <button key={m} type="button" onClick={() => setSelectedMoment(m)} data-testid={`filter-moment-${m}`} className={`min-h-[32px] px-3 rounded-full text-[12px] font-semibold transition cursor-pointer shrink-0 ${selectedMoment === m ? 'bg-[#1C1C1E] dark:bg-white text-white dark:text-[#1C1C1E]' : 'bg-white dark:bg-[#1C1C1E] text-[#6E6E73] dark:text-[#A1A1A6]'}`}>
                  {m === 'ALL' ? 'All' : m === 'MINE' ? (lang === 'ne' ? `मेरा (${myUploadsCount})` : `Mine (${myUploadsCount})`) : m}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {myUploadsCount > 0 && (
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
          <GuestbookBlessingsSection eventId={eventId} token={token} defaultAuthor={guestName} />
        ) : (
          <>
            {(tab === 'my' || tab === 'family') && !consentFace && (
              <FaceConsentGateCard onAccept={() => { const s = getStoredSession(eventId); saveStoredSession({ eventId, token: token || s?.token || '', displayName: guestName || s?.displayName || 'Guest', sessionId: s?.sessionId || 'local', consentFace: true }); setConsentFace(true); }} onDecline={() => setTab('main')} />
            )}
            {tab === 'my' && consentFace && <MyPhotosSelfieBar selfieCount={mySelfieEmbeddings.length} matchCount={displayedPhotos.length} faceBusy={faceBusy} onUpload={(f) => handleSelfieUpload(f, 'me')} />}
            {tab === 'family' && consentFace && <FamilyProfilesBar newPersonLabel={newPersonLabel} setNewPersonLabel={setNewPersonLabel} familyProfiles={familyProfiles} activeProfileId={activeProfileId} setActiveProfileId={setActiveProfileId} onRemoveProfile={async (id) => { await deleteFamilyProfile(id); setFamilyProfiles((p) => p.filter((x) => x.id !== id)); }} onUpload={(f) => handleSelfieUpload(f, 'family')} />}
            {(tab === 'main' || consentFace) && (
              displayedPhotos.length === 0 ? <StateBanner type="empty" title={t('emptyGallery')} /> : (
                <GuestPhotoGrid photos={displayedPhotos} token={token} tab={tab} selectMode={selectMode} selectedIds={selectedDeleteIds} onToggleSelect={(id) => setSelectedDeleteIds((prev) => { const next = new Set(prev); if (next.has(id)) next.delete(id); else next.add(id); return next; })} onOpenViewer={setViewerIndex} onHeart={handleHeartPhoto} onNotMe={(id) => setExcludedMyPhotoIds((s) => new Set(s).add(id))} onDeleteSingle={handleDeleteSingle} />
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
                    await fetch(`/api/events/${eventId}/photos`, {
                      method: 'DELETE',
                      headers: { 'Content-Type': 'application/json', 'X-Guest-Token': token },
                      body: JSON.stringify({ delete_all_mine: true, uploader_name: guestName })
                    });
                    for (const p of photos.filter((x) => x.is_mine && x.client_id)) {
                      await deleteLocalPhotoRecord(p.client_id!).catch(() => {});
                    }
                    for (const lp of localPhotos) {
                      await deleteLocalPhotoRecord(lp.clientId).catch(() => {});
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
          coupleNames={coupleNames || t('mainGallery')}
          onSwitchToGrid={() => setReelMode(false)}
          onOpenCamera={() => navigate(`/e/${eventId}/camera`)}
          onHeart={(id) => handleHeartPhoto(id)}
          onShare={handleShareWhatsApp}
          onDeleteSingle={handleDeleteSingle}
        />
      )}
      {activeStory && activeStorySlides.length > 0 && (
        <InstantStoryViewer
          slides={activeStorySlides}
          initialIndex={activeStory.initialIndex}
          onClose={() => setActiveStory(null)}
          onDeleteSlide={handleDeleteStorySlide}
          onHeartSlide={(s) => s.serverPhotoId && handleHeartPhoto(s.serverPhotoId)}
        />
      )}
      {activeViewerPhoto && viewerIndex !== null && <FullscreenPhotoViewer photo={activeViewerPhoto} index={viewerIndex} total={displayedPhotos.length} token={token} faceSearchEnabled={faceSearchEnabled} onClose={() => setViewerIndex(null)} onPrev={() => setViewerIndex(viewerIndex - 1)} onNext={() => setViewerIndex(viewerIndex + 1)} onTagMom={(p) => handleLabelFaceFromViewer(p, 'Mom')} onDeletePhoto={handleDeleteSingle} />}
      {/* Iconic TikTok-Style 5-Slot Bottom Navigation Bar with Center [ + ] Camera Button */}
      <nav className="fixed bottom-0 inset-x-0 z-30 backdrop-blur-2xl bg-[#F2F2F7]/95 dark:bg-[#0B0B0C]/95 border-t border-black/[0.06] dark:border-white/[0.08] px-2 py-1.5 flex items-center justify-around" data-testid="guest-gallery-tabbar">
        <button type="button" data-testid="gallery-tab-main" onClick={() => setTab('main')} className={`min-h-[46px] px-2 rounded-xl flex flex-col items-center justify-center text-[10px] font-semibold cursor-pointer ${tab === 'main' ? 'text-[#1C1C1E] dark:text-white' : 'text-neutral-400'}`}><Images className="w-5 h-5 mb-0.5" /><span>{lang === 'ne' ? 'एल्बम' : 'Album'}</span></button>
        {faceSearchEnabled && (
          <button type="button" data-testid="gallery-tab-my" onClick={() => setTab('my')} className={`min-h-[46px] px-2 rounded-xl flex flex-col items-center justify-center text-[10px] font-semibold cursor-pointer ${tab === 'my' ? 'text-[#1C1C1E] dark:text-white' : 'text-neutral-400'}`}><Smile className="w-5 h-5 mb-0.5" /><span>{t('myPhotos')}</span></button>
        )}
        <button
          type="button"
          onClick={() => navigate(`/e/${eventId}/camera`)}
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
