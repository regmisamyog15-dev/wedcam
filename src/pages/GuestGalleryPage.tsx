import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Camera, Images, Smile, Heart, Trash2, Sparkles } from 'lucide-react';
import { GlassBar, LanguageToggle, StateBanner, AppleBackButton } from '../design/components';
import { useI18n } from '../lib/i18n';
import { absorbUrlTokens, getStoredSession, saveStoredSession } from '../lib/session';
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

export const GuestGalleryPage: React.FC = () => {
  const { eventId = '' } = useParams<{ eventId: string }>();
  const navigate = useNavigate();
  const { t } = useI18n();

  const [tab, setTab] = useState<'main' | 'my' | 'family'>('main');
  const [coupleNames, setCoupleNames] = useState('');
  const [galleryState, setGalleryState] = useState<'collecting' | 'published'>('collecting');
  const [faceSearchEnabled, setFaceSearchEnabled] = useState(true);
  const [photos, setPhotos] = useState<GalleryPhoto[]>([]);
  const [uploaders, setUploaders] = useState<string[]>([]);
  const [selectedUploader, setSelectedUploader] = useState('ALL');
  const [token, setToken] = useState('');
  const [guestName, setGuestName] = useState('');
  const [consentFace, setConsentFace] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [eventFaces, setEventFaces] = useState<FaceRecord[]>([]);
  const [mySelfieEmbeddings, setMySelfieEmbeddings] = useState<Int8Array[]>([]);
  const [excludedMyPhotoIds, setExcludedMyPhotoIds] = useState<Set<string>>(new Set());
  const [familyProfiles, setFamilyProfiles] = useState<FamilyProfile[]>([]);
  const [activeProfileId, setActiveProfileId] = useState<string | null>(null);
  const [newPersonLabel, setNewPersonLabel] = useState('');
  const [faceBusy, setFaceBusy] = useState(false);

  const loadGallery = useCallback(async () => {
    if (!eventId) return;
    setLoading(true);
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

  const displayedPhotos = useMemo(() => {
    if (tab === 'main') return selectedUploader === 'ALL' ? photos : photos.filter((p) => p.uploader_name === selectedUploader);
    if (tab === 'my') {
      if (mySelfieEmbeddings.length === 0) return [];
      const matched = matchEmbeddingAgainstFaces(mySelfieEmbeddings, eventFaces, 0.58);
      return photos.filter((p) => matched.has(p.id) && !excludedMyPhotoIds.has(p.id));
    }
    const prof = familyProfiles.find((fp) => fp.id === activeProfileId) || familyProfiles[0];
    if (!prof) return [];
    const matched = matchEmbeddingAgainstFaces([new Int8Array(prof.embedding)], eventFaces, 0.58);
    return photos.filter((p) => matched.has(p.id));
  }, [tab, photos, selectedUploader, mySelfieEmbeddings, eventFaces, excludedMyPhotoIds, familyProfiles, activeProfileId]);

  const activeViewerPhoto = viewerIndex !== null ? displayedPhotos[viewerIndex] || null : null;

  return (
    <div className="min-h-dvh flex flex-col bg-[#F2F2F7] dark:bg-[#000000] text-[#1C1C1E] dark:text-white pb-24">
      <GlassBar className="px-4 py-2.5 flex items-center justify-between sticky top-0 z-20">
        <div className="flex items-center gap-2">
          <AppleBackButton to="/" label="Home" />
        </div>
        <span className="font-semibold text-[16px] tracking-[-0.01em] truncate max-w-[170px]" data-testid="gallery-header-title">
          {coupleNames || t('mainGallery')}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(`/e/${eventId}/camera`)}
            className="min-h-[36px] px-3 rounded-full bg-[#1C1C1E] dark:bg-white text-white dark:text-[#1C1C1E] text-[13px] font-semibold flex items-center gap-1.5 cursor-pointer"
            data-testid="back-to-camera-btn"
          >
            <Camera className="w-3.5 h-3.5" /> Camera
          </button>
          <LanguageToggle />
        </div>
      </GlassBar>

      <main className="flex-1 max-w-5xl w-full mx-auto p-4 space-y-4">
        {galleryState === 'collecting' && (
          <div className="p-4 rounded-2xl bg-[#C97A63]/12 border border-[#C97A63]/30 text-sm flex items-center gap-3" data-testid="collecting-state-banner"><Sparkles className="w-5 h-5 text-[#C97A63] shrink-0" /> <span>{t('collectingNotice')}</span></div>
        )}
        {loading ? <StateBanner type="loading" title="Loading Wedding Album..." /> : error ? <StateBanner type="error" title="Gallery Unavailable" subtitle={error} /> : (
          <>
            {tab === 'main' && uploaders.length > 1 && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-neutral-500">{displayedPhotos.length} photos</span>
                <select value={selectedUploader} onChange={(e) => setSelectedUploader(e.target.value)} data-testid="guest-uploader-filter" className="min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-neutral-800 border border-black/15 text-sm">
                  <option value="ALL">All Photographers ({photos.length})</option>
                  {uploaders.map((u) => <option key={u} value={u}>{u}</option>)}
                </select>
              </div>
            )}
            {(tab === 'my' || tab === 'family') && !consentFace && (
              <FaceConsentGateCard onAccept={() => { const s = getStoredSession(eventId); saveStoredSession({ eventId, token: token || s?.token || '', displayName: guestName || s?.displayName || 'Guest', sessionId: s?.sessionId || 'local', consentFace: true }); setConsentFace(true); }} onDecline={() => setTab('main')} />
            )}
            {tab === 'my' && consentFace && <MyPhotosSelfieBar selfieCount={mySelfieEmbeddings.length} matchCount={displayedPhotos.length} faceBusy={faceBusy} onUpload={(f) => handleSelfieUpload(f, 'me')} />}
            {tab === 'family' && consentFace && <FamilyProfilesBar newPersonLabel={newPersonLabel} setNewPersonLabel={setNewPersonLabel} familyProfiles={familyProfiles} activeProfileId={activeProfileId} setActiveProfileId={setActiveProfileId} onRemoveProfile={async (id) => { await deleteFamilyProfile(id); setFamilyProfiles((p) => p.filter((x) => x.id !== id)); }} onUpload={(f) => handleSelfieUpload(f, 'family')} />}
            {(tab === 'main' || consentFace) && (
              displayedPhotos.length === 0 ? <StateBanner type="empty" title={t('emptyGallery')} /> : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5" data-testid="guest-gallery-grid">
                  {displayedPhotos.map((p, idx) => (
                    <div key={p.id} data-testid={`guest-photo-card-${p.id}`} onClick={() => setViewerIndex(idx)} className="relative group rounded-2xl overflow-hidden bg-neutral-200 dark:bg-neutral-800 cursor-pointer shadow-xs aspect-[4/5]">
                      <img src={`/api/photos/${p.id}/file?t=${encodeURIComponent(token)}`} alt={`By ${p.uploader_name}`} loading="lazy" className="w-full h-full object-cover block" />
                      <div className="absolute inset-x-0 bottom-0 p-2.5 bg-gradient-to-t from-black/75 via-black/30 to-transparent flex items-center justify-between text-white">
                        <span className="text-xs font-medium truncate">{p.uploader_name}</span>
                        <div className="flex items-center gap-1">
                          {p.hd_status === 'done' && <span className="px-1.5 py-0.5 rounded bg-[#C97A63] text-[10px] font-bold">HD</span>}
                          {tab === 'my' && <button type="button" data-testid={`not-me-btn-${p.id}`} onClick={(e) => { e.stopPropagation(); setExcludedMyPhotoIds((s) => new Set(s).add(p.id)); }} className="px-2 py-0.5 rounded bg-black/70 text-[10px] hover:bg-red-600 cursor-pointer">{t('notMe')}</button>}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )
            )}
            <div className="pt-6 flex justify-center">
              <button type="button" data-testid="delete-my-uploads-btn" onClick={async () => { await fetch(`/api/events/${eventId}/photos`, { method: 'DELETE', headers: { 'Content-Type': 'application/json', 'X-Guest-Token': token }, body: JSON.stringify({ delete_all_mine: true, uploader_name: guestName }) }); await clearLocalFaceCache(eventId); setMySelfieEmbeddings([]); setFamilyProfiles([]); await loadGallery(); }} className="min-h-[44px] px-4 rounded-xl text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-500/10 flex items-center gap-1.5 cursor-pointer"><Trash2 className="w-4 h-4" /> {t('deleteMyData')}</button>
            </div>
          </>
        )}
      </main>
      {activeViewerPhoto && viewerIndex !== null && <FullscreenPhotoViewer photo={activeViewerPhoto} index={viewerIndex} total={displayedPhotos.length} token={token} faceSearchEnabled={faceSearchEnabled} onClose={() => setViewerIndex(null)} onPrev={() => setViewerIndex(viewerIndex - 1)} onNext={() => setViewerIndex(viewerIndex + 1)} onTagMom={(p) => handleLabelFaceFromViewer(p, 'Mom')} />}
      <nav className="fixed bottom-0 inset-x-0 z-30 backdrop-blur-xl bg-white/85 dark:bg-neutral-900/85 border-t border-black/10 dark:border-white/10 px-4 py-2 flex items-center justify-around" data-testid="guest-gallery-tabbar">
        <button type="button" data-testid="gallery-tab-main" onClick={() => setTab('main')} className={`min-h-[48px] px-4 rounded-2xl flex flex-col items-center justify-center text-xs font-semibold cursor-pointer ${tab === 'main' ? 'text-[#C97A63]' : 'text-neutral-500'}`}><Images className="w-5 h-5 mb-0.5" /><span>{t('mainGallery')}</span></button>
        {faceSearchEnabled && (
          <>
            <button type="button" data-testid="gallery-tab-my" onClick={() => setTab('my')} className={`min-h-[48px] px-4 rounded-2xl flex flex-col items-center justify-center text-xs font-semibold cursor-pointer ${tab === 'my' ? 'text-[#C97A63]' : 'text-neutral-500'}`}><Smile className="w-5 h-5 mb-0.5" /><span>{t('myPhotos')}</span></button>
            <button type="button" data-testid="gallery-tab-family" onClick={() => setTab('family')} className={`min-h-[48px] px-4 rounded-2xl flex flex-col items-center justify-center text-xs font-semibold cursor-pointer ${tab === 'family' ? 'text-[#C97A63]' : 'text-neutral-500'}`}><Heart className="w-5 h-5 mb-0.5" /><span>{t('familyFriends')}</span></button>
          </>
        )}
      </nav>
    </div>
  );
};
