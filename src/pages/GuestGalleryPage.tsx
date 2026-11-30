import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Camera,
  Images,
  Smile,
  Heart,
  Download,
  Trash2,
  X,
  ChevronLeft,
  ChevronRight,
  UserPlus,
  Sparkles
} from 'lucide-react';
import { GlassBar, GlassCard, PrimaryButton, LanguageToggle, StateBanner } from '../design/components';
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

interface GalleryPhoto {
  id: string;
  event_id: string;
  hd_status: 'none' | 'pending' | 'done';
  width: number;
  height: number;
  captured_at: string;
  uploader_name: string;
  status: string;
}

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

  // Face Search state ("My Photos" & "Family & Friends")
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
      const res = await fetch(
        `/api/events/${eventId}/photos?t=${encodeURIComponent(activeToken)}&guest_name=${encodeURIComponent(activeName)}`
      );
      const data = (await res.json()) as {
        error?: string;
        couple_names: string;
        gallery_state: 'collecting' | 'published';
        face_search_enabled: boolean;
        photos: GalleryPhoto[];
        uploaders: string[];
      };
      if (!res.ok) throw new Error(data.error || 'Could not load gallery');
      setCoupleNames(data.couple_names);
      setGalleryState(data.gallery_state);
      setFaceSearchEnabled(data.face_search_enabled);
      setPhotos(data.photos || []);
      setUploaders(data.uploaders || []);

      if (data.face_search_enabled) {
        const faces = await fetchAndCacheEventFaces(eventId, activeToken);
        setEventFaces(faces);
        const profiles = await getFamilyProfiles(eventId);
        setFamilyProfiles(profiles);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load gallery');
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    loadGallery();
  }, [loadGallery]);

  const handleGrantFaceConsent = () => {
    const stored = getStoredSession(eventId);
    saveStoredSession({
      eventId,
      token: token || stored?.token || '',
      displayName: guestName || stored?.displayName || 'Guest',
      sessionId: stored?.sessionId || 'local',
      consentFace: true
    });
    setConsentFace(true);
  };

  const handleSelfieUpload = async (file: File | null, target: 'me' | 'family') => {
    if (!file) return;
    setFaceBusy(true);
    try {
      const emb = await extractEmbeddingFromImageBlob(file);
      if (target === 'me') {
        setMySelfieEmbeddings((prev) => [...prev.slice(-2), emb]);
      } else if (newPersonLabel.trim()) {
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
      const faces = await fetchAndCacheEventFaces(eventId, token);
      setEventFaces(faces);
    } finally {
      setFaceBusy(false);
    }
  };

  const handleLabelFaceFromViewer = async (photo: GalleryPhoto, label: string) => {
    if (!label.trim()) return;
    setFaceBusy(true);
    try {
      const photoFace = eventFaces.find((f) => f.photo_id === photo.id);
      let emb: Int8Array;
      if (photoFace) {
        emb = new Int8Array(photoFace.embedding);
      } else {
        const res = await fetch(`/api/photos/${photo.id}/file?t=${encodeURIComponent(token)}`);
        const blob = await res.blob();
        emb = await extractEmbeddingFromBox(blob);
      }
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

  const displayedPhotos = useMemo(() => {
    if (tab === 'main') {
      if (selectedUploader === 'ALL') return photos;
      return photos.filter((p) => p.uploader_name === selectedUploader);
    }
    if (tab === 'my') {
      if (mySelfieEmbeddings.length === 0) return [];
      const matchedIds = matchEmbeddingAgainstFaces(mySelfieEmbeddings, eventFaces, 0.58);
      return photos.filter((p) => matchedIds.has(p.id) && !excludedMyPhotoIds.has(p.id));
    }
    if (tab === 'family') {
      const prof = familyProfiles.find((fp) => fp.id === activeProfileId) || familyProfiles[0];
      if (!prof) return [];
      const matchedIds = matchEmbeddingAgainstFaces(
        [new Int8Array(prof.embedding)],
        eventFaces,
        0.58
      );
      return photos.filter((p) => matchedIds.has(p.id));
    }
    return photos;
  }, [
    tab,
    photos,
    selectedUploader,
    mySelfieEmbeddings,
    eventFaces,
    excludedMyPhotoIds,
    familyProfiles,
    activeProfileId
  ]);

  const activeViewerPhoto = viewerIndex !== null ? displayedPhotos[viewerIndex] || null : null;

  return (
    <div className="min-h-dvh flex flex-col bg-[#FAF9F6] dark:bg-[#0A0A0A] pb-24">
      <GlassBar className="px-4 py-3 flex items-center justify-between sticky top-0 z-20">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate(`/e/${eventId}/camera`)}
            className="min-h-[44px] px-3.5 rounded-full bg-[#C97A63] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            data-testid="back-to-camera-btn"
          >
            <Camera className="w-4 h-4" /> Camera
          </button>
          <span className="font-bold text-base truncate max-w-[170px]" data-testid="gallery-header-title">
            {coupleNames || t('mainGallery')}
          </span>
        </div>
        <LanguageToggle />
      </GlassBar>

      <main className="flex-1 max-w-5xl w-full mx-auto p-4 space-y-4">
        {galleryState === 'collecting' && (
          <div
            className="p-4 rounded-2xl bg-[#C97A63]/12 border border-[#C97A63]/30 text-sm flex items-center gap-3"
            data-testid="collecting-state-banner"
          >
            <Sparkles className="w-5 h-5 text-[#C97A63] shrink-0" />
            <span>{t('collectingNotice')}</span>
          </div>
        )}

        {loading ? (
          <StateBanner type="loading" title="Loading Wedding Album..." />
        ) : error ? (
          <StateBanner type="error" title="Gallery Unavailable" subtitle={error} />
        ) : (
          <>
            {/* Tab-specific controls */}
            {tab === 'main' && uploaders.length > 1 && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-neutral-500">
                  {displayedPhotos.length} photos
                </span>
                <select
                  value={selectedUploader}
                  onChange={(e) => setSelectedUploader(e.target.value)}
                  data-testid="guest-uploader-filter"
                  className="min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-neutral-800 border border-black/15 text-sm"
                >
                  <option value="ALL">All Photographers ({photos.length})</option>
                  {uploaders.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Face Consent Gate for "My Photos" and "Family & Friends" */}
            {(tab === 'my' || tab === 'family') && !consentFace && (
              <GlassCard className="space-y-4 text-center max-w-md mx-auto my-6" data-testid="face-consent-card">
                <Smile className="w-12 h-12 text-[#C97A63] mx-auto" />
                <h2 className="text-xl font-bold">{t('faceConsentTitle')}</h2>
                <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
                  {t('faceConsentBody')}
                </p>
                <div className="flex flex-col gap-2.5">
                  <PrimaryButton
                    type="button"
                    onClick={handleGrantFaceConsent}
                    data-testid="accept-face-consent-btn"
                  >
                    {t('faceConsentAccept')}
                  </PrimaryButton>
                  <PrimaryButton
                    type="button"
                    variant="secondary"
                    onClick={() => setTab('main')}
                  >
                    {t('faceConsentDecline')}
                  </PrimaryButton>
                </div>
              </GlassCard>
            )}

            {/* My Photos Selfie Bar */}
            {tab === 'my' && consentFace && (
              <GlassCard className="flex flex-wrap items-center justify-between gap-3" data-testid="my-photos-controls">
                <div>
                  <h2 className="font-bold text-base">{t('myPhotos')}</h2>
                  <p className="text-xs text-neutral-500">
                    {mySelfieEmbeddings.length === 0
                      ? 'Add 1–3 selfies to match your face across all wedding photos.'
                      : `Averaging ${mySelfieEmbeddings.length} selfie(s) • ${displayedPhotos.length} matches`}
                  </p>
                </div>
                <label className="min-h-[44px] px-4 rounded-xl bg-[#C97A63] text-white text-sm font-semibold flex items-center gap-2 cursor-pointer">
                  <Camera className="w-4 h-4" />
                  <span>
                    {faceBusy
                      ? 'Matching...'
                      : mySelfieEmbeddings.length === 0
                        ? t('takeSelfie')
                        : t('addAnotherSelfie')}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    data-testid="my-selfie-input"
                    onChange={(e) => handleSelfieUpload(e.target.files?.[0] || null, 'me')}
                  />
                </label>
              </GlassCard>
            )}

            {/* Family & Friends Profile Bar */}
            {tab === 'family' && consentFace && (
              <GlassCard className="space-y-3" data-testid="family-friends-controls">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-bold text-base">{t('familyFriends')}</h2>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={newPersonLabel}
                      onChange={(e) => setNewPersonLabel(e.target.value)}
                      placeholder="e.g. Mom, Dad, Best Friend"
                      data-testid="family-label-input"
                      className="min-h-[42px] px-3 rounded-xl bg-white dark:bg-neutral-800 border border-black/15 text-sm"
                    />
                    <label
                      className={`min-h-[42px] px-3.5 rounded-xl bg-[#C97A63] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                        !newPersonLabel.trim() ? 'opacity-50 pointer-events-none' : ''
                      }`}
                    >
                      <UserPlus className="w-4 h-4" /> {t('addPerson')}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        data-testid="family-selfie-input"
                        onChange={(e) => handleSelfieUpload(e.target.files?.[0] || null, 'family')}
                      />
                    </label>
                  </div>
                </div>

                {familyProfiles.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {familyProfiles.map((fp) => (
                      <div
                        key={fp.id}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                          (activeProfileId || familyProfiles[0]?.id) === fp.id
                            ? 'bg-[#C97A63] text-white'
                            : 'bg-black/5 dark:bg-white/10'
                        }`}
                        onClick={() => setActiveProfileId(fp.id)}
                        data-testid={`family-chip-${fp.label}`}
                      >
                        <span>{fp.label}</span>
                        <button
                          type="button"
                          onClick={async (e) => {
                            e.stopPropagation();
                            await deleteFamilyProfile(fp.id);
                            setFamilyProfiles((prev) => prev.filter((x) => x.id !== fp.id));
                          }}
                          className="hover:opacity-75 cursor-pointer"
                          aria-label={`Remove ${fp.label}`}
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </GlassCard>
            )}

            {/* Masonry Photo Grid */}
            {(tab === 'main' || consentFace) && (
              <>
                {displayedPhotos.length === 0 ? (
                  <StateBanner type="empty" title={t('emptyGallery')} />
                ) : (
                  <div
                    className="columns-2 sm:columns-3 md:columns-4 gap-3.5 space-y-3.5"
                    data-testid="guest-gallery-grid"
                  >
                    {displayedPhotos.map((p, idx) => (
                      <div
                        key={p.id}
                        data-testid={`guest-photo-card-${p.id}`}
                        onClick={() => setViewerIndex(idx)}
                        className="break-inside-avoid relative group rounded-2xl overflow-hidden bg-neutral-200 dark:bg-neutral-800 cursor-pointer shadow-xs"
                      >
                        <img
                          src={`/api/photos/${p.id}/file?t=${encodeURIComponent(token)}`}
                          alt={`By ${p.uploader_name}`}
                          loading="lazy"
                          className="w-full h-auto object-cover block"
                        />
                        <div className="absolute inset-x-0 bottom-0 p-2.5 bg-gradient-to-t from-black/75 via-black/30 to-transparent flex items-center justify-between text-white">
                          <span className="text-xs font-medium truncate">{p.uploader_name}</span>
                          <div className="flex items-center gap-1">
                            {p.hd_status === 'done' && (
                              <span className="px-1.5 py-0.5 rounded bg-[#C97A63] text-[10px] font-bold">
                                HD
                              </span>
                            )}
                            {tab === 'my' && (
                              <button
                                type="button"
                                data-testid={`not-me-btn-${p.id}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setExcludedMyPhotoIds((prev) => new Set(prev).add(p.id));
                                }}
                                className="px-2 py-0.5 rounded bg-black/70 text-[10px] hover:bg-red-600 cursor-pointer"
                              >
                                {t('notMe')}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}

            {/* Guest Privacy Self-Delete Footer */}
            <div className="pt-6 flex justify-center">
              <button
                type="button"
                data-testid="delete-my-uploads-btn"
                onClick={async () => {
                  await fetch(`/api/events/${eventId}/photos`, {
                    method: 'DELETE',
                    headers: {
                      'Content-Type': 'application/json',
                      'X-Guest-Token': token
                    },
                    body: JSON.stringify({
                      delete_all_mine: true,
                      uploader_name: guestName
                    })
                  });
                  await clearLocalFaceCache(eventId);
                  setMySelfieEmbeddings([]);
                  setFamilyProfiles([]);
                  await loadGallery();
                }}
                className="min-h-[44px] px-4 rounded-xl text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-500/10 flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" /> {t('deleteMyData')}
              </button>
            </div>
          </>
        )}
      </main>

      {/* Full-Screen Swipeable Viewer */}
      {activeViewerPhoto && viewerIndex !== null && (
        <div
          className="fixed inset-0 z-50 bg-black/95 backdrop-blur-xl flex flex-col justify-between text-white p-4"
          data-testid="fullscreen-photo-viewer"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="font-semibold text-sm">{activeViewerPhoto.uploader_name}</p>
              <p className="text-xs text-white/60">
                {viewerIndex + 1} of {displayedPhotos.length}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <a
                href={`/api/photos/${activeViewerPhoto.id}/file?t=${encodeURIComponent(token)}${
                  activeViewerPhoto.hd_status === 'done' ? '&tier=hd' : ''
                }`}
                download={`wedding_${activeViewerPhoto.id.slice(0, 8)}.jpg`}
                data-testid="viewer-download-btn"
                className="min-h-[44px] px-3.5 rounded-full bg-[#C97A63] text-white text-xs font-semibold flex items-center gap-1.5"
              >
                <Download className="w-4 h-4" />
                {activeViewerPhoto.hd_status === 'done' ? 'Download HD' : 'Download'}
              </a>
              <button
                type="button"
                onClick={() => setViewerIndex(null)}
                data-testid="close-viewer-btn"
                className="w-11 h-11 rounded-full bg-white/15 flex items-center justify-center cursor-pointer"
                aria-label="Close Viewer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="relative flex-1 flex items-center justify-center overflow-hidden my-2">
            {viewerIndex > 0 && (
              <button
                type="button"
                onClick={() => setViewerIndex(viewerIndex - 1)}
                className="absolute left-2 w-11 h-11 rounded-full bg-white/15 flex items-center justify-center cursor-pointer z-10"
                aria-label="Previous photo"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
            )}
            <img
              src={`/api/photos/${activeViewerPhoto.id}/file?t=${encodeURIComponent(token)}${
                activeViewerPhoto.hd_status === 'done' ? '&tier=hd' : ''
              }`}
              alt="Full screen view"
              className="max-h-[75dvh] max-w-full object-contain rounded-xl"
            />
            {viewerIndex < displayedPhotos.length - 1 && (
              <button
                type="button"
                onClick={() => setViewerIndex(viewerIndex + 1)}
                className="absolute right-2 w-11 h-11 rounded-full bg-white/15 flex items-center justify-center cursor-pointer z-10"
                aria-label="Next photo"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            )}
          </div>

          {/* Tap to tag face in this photo into Family & Friends */}
          {faceSearchEnabled && (
            <div className="flex items-center justify-center gap-2 pb-2">
              <button
                type="button"
                data-testid="tag-face-in-photo-btn"
                onClick={() => handleLabelFaceFromViewer(activeViewerPhoto, 'Mom')}
                className="min-h-[40px] px-3.5 rounded-full bg-white/15 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5 text-[#C97A63]" /> Tag Face as &ldquo;Mom&rdquo; in Family &amp; Friends
              </button>
            </div>
          )}
        </div>
      )}

      {/* Minimal Apple-style Frosted Bottom Tab Bar */}
      <nav
        className="fixed bottom-0 inset-x-0 z-30 backdrop-blur-xl bg-white/85 dark:bg-neutral-900/85 border-t border-black/10 dark:border-white/10 px-4 py-2 flex items-center justify-around"
        data-testid="guest-gallery-tabbar"
      >
        <button
          type="button"
          data-testid="gallery-tab-main"
          onClick={() => setTab('main')}
          className={`min-h-[48px] px-4 rounded-2xl flex flex-col items-center justify-center text-xs font-semibold transition cursor-pointer ${
            tab === 'main' ? 'text-[#C97A63]' : 'text-neutral-500'
          }`}
        >
          <Images className="w-5 h-5 mb-0.5" />
          <span>{t('mainGallery')}</span>
        </button>

        {faceSearchEnabled && (
          <>
            <button
              type="button"
              data-testid="gallery-tab-my"
              onClick={() => setTab('my')}
              className={`min-h-[48px] px-4 rounded-2xl flex flex-col items-center justify-center text-xs font-semibold transition cursor-pointer ${
                tab === 'my' ? 'text-[#C97A63]' : 'text-neutral-500'
              }`}
            >
              <Smile className="w-5 h-5 mb-0.5" />
              <span>{t('myPhotos')}</span>
            </button>

            <button
              type="button"
              data-testid="gallery-tab-family"
              onClick={() => setTab('family')}
              className={`min-h-[48px] px-4 rounded-2xl flex flex-col items-center justify-center text-xs font-semibold transition cursor-pointer ${
                tab === 'family' ? 'text-[#C97A63]' : 'text-neutral-500'
              }`}
            >
              <Heart className="w-5 h-5 mb-0.5" />
              <span>{t('familyFriends')}</span>
            </button>
          </>
        )}
      </nav>
    </div>
  );
};
