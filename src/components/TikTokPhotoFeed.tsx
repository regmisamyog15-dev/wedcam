import React, { useState } from 'react';
import { Heart, Download, Share2, Trash2, ChevronUp, Grid2X2, Plus } from 'lucide-react';
import { GalleryPhoto, canGuestDeletePhoto } from './GallerySections';
import { useI18n } from '../lib/i18n';
import { VoiceGuidePill } from './VoiceGuidePill';
import { buildPhotoFileUrl } from '../lib/session';

type ReelMediaPhoto = GalleryPhoto & {
  media_type?: 'image' | 'video';
  content_type?: string;
};

function isReelVideo(photo: ReelMediaPhoto): boolean {
  return photo.media_type === 'video' || Boolean(photo.content_type?.toLowerCase().startsWith('video/'));
}

export const TikTokPhotoFeed: React.FC<{
  photos: ReelMediaPhoto[];
  token: string;
  guestName?: string;
  coupleNames: string;
  likedIds?: Set<string>;
  onSwitchToGrid: () => void;
  onOpenCamera: () => void;
  onHeart: (photoId: string) => void;
  onLikeOnly?: (photoId: string) => void;
  onShare: () => void;
  onDeleteSingle: (photo: GalleryPhoto) => Promise<void>;
}> = ({
  photos,
  token,
  guestName,
  coupleNames,
  likedIds,
  onSwitchToGrid,
  onOpenCamera,
  onHeart,
  onLikeOnly,
  onShare,
  onDeleteSingle
}) => {
  const { lang } = useI18n();
  const isNe = lang === 'ne';
  const [heartBurstId, setHeartBurstId] = useState<string | null>(null);
  const [poppingId, setPoppingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const lastTapRef = React.useRef<{ id: string; time: number }>({ id: '', time: 0 });

  const triggerPop = (photoId: string) => {
    setPoppingId(photoId);
    setTimeout(() => setPoppingId((cur) => (cur === photoId ? null : cur)), 260);
  };

  const handleStageTap = (photoId: string) => {
    const now = Date.now();
    if (lastTapRef.current.id === photoId && now - lastTapRef.current.time < 320) {
      const alreadyLiked = likedIds?.has(photoId) ?? false;
      if (!alreadyLiked) {
        if (onLikeOnly) onLikeOnly(photoId);
        else onHeart(photoId);
        triggerPop(photoId);
      }
      setHeartBurstId(photoId);
      setTimeout(() => setHeartBurstId((cur) => (cur === photoId ? null : cur)), 650);
    }
    lastTapRef.current = { id: photoId, time: now };
  };

  return (
    <div
      className="fixed inset-0 z-40 bg-black text-white flex flex-col select-none"
      data-testid="tiktok-reel-feed"
    >
      {/* Floating TikTok-Style Top Bar: Grid | For You (Reel) */}
      <div className="absolute top-0 inset-x-0 z-30 px-4 pt-3 pb-4 flex items-center justify-between bg-gradient-to-b from-black/75 via-black/30 to-transparent pointer-events-none">
        <button
          type="button"
          onClick={onSwitchToGrid}
          data-testid="reel-back-to-grid-btn"
          className="pointer-events-auto min-h-[36px] px-3 rounded-full bg-white/15 backdrop-blur-md text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
        >
          <Grid2X2 className="w-3.5 h-3.5" />
          <span>{isNe ? 'ग्रिड' : 'Grid'}</span>
        </button>

        <div className="pointer-events-auto flex items-center gap-4 text-[14px] font-bold">
          <button
            type="button"
            onClick={onSwitchToGrid}
            className="text-white/60 hover:text-white cursor-pointer"
          >
            {isNe ? 'एल्बम' : 'Album'}
          </button>
          <span className="text-white relative pb-1 after:content-[''] after:absolute after:bottom-0 after:left-1/2 after:-translate-x-1/2 after:w-7 after:h-[2.5px] after:rounded-full after:bg-white">
            {isNe ? 'तपाईंको लागि' : 'For You'}
          </span>
        </div>

        <div className="pointer-events-auto">
          <VoiceGuidePill topic="gallery" dark labelEn="Guide" labelNe="सुन्नुहोस्" />
        </div>
      </div>

      {/* Vertical Snap-Scrolling TikTok Feed */}
      <div className="flex-1 overflow-y-scroll snap-y snap-mandatory scroll-smooth">
        {photos.length === 0 ? (
          <div className="h-dvh flex flex-col items-center justify-center text-center px-8 space-y-4">
            <p className="text-lg font-bold">
              {isNe ? 'अहिलेसम्म फोटो छैन' : 'No wedding shots yet'}
            </p>
            <p className="text-sm text-white/65">
              {isNe ? 'तलको + बटन थिचेर पहिलो फोटो खिच्नुहोस्!' : 'Tap the + button below to snap the very first moment.'}
            </p>
            <button
              type="button"
              onClick={onOpenCamera}
              className="min-h-[46px] px-6 rounded-full bg-white text-black text-sm font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{isNe ? 'फोटो खिच्नुहोस्' : 'Snap First Photo'}</span>
            </button>
          </div>
        ) : (
          photos.map((photo, idx) => {
            const imgSrc = buildPhotoFileUrl(photo.id, token, {
              guestName: guestName || (photo.is_mine ? photo.uploader_name : undefined)
            });
            const isVideo = isReelVideo(photo);
            const downloadExt = photo.content_type?.includes('webm')
              ? 'webm'
              : photo.content_type?.includes('quicktime')
                ? 'mov'
                : isVideo
                  ? 'mp4'
                  : 'jpg';
            const isConfirming = confirmDeleteId === photo.id;
            return (
              <section
                key={photo.id}
                className="relative h-dvh w-full snap-start snap-always flex items-center justify-center bg-black overflow-hidden"
                data-testid={`reel-slide-${photo.id}`}
                onClick={() => handleStageTap(photo.id)}
              >
                {isVideo ? (
                  <video
                    src={imgSrc}
                    controls
                    playsInline
                    loop
                    muted
                    data-testid={`reel-video-${photo.id}`}
                    className="max-h-full max-w-full w-full h-full object-contain"
                  />
                ) : (
                  <img
                    src={imgSrc}
                    alt={`Photo by ${photo.uploader_name}`}
                    className="max-h-full max-w-full w-full h-full object-contain"
                    loading={idx < 2 ? 'eager' : 'lazy'}
                  />
                )}

                {/* Double-Tap Heart Burst Animation */}
                {heartBurstId === photo.id && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-20 animate-ping">
                    <Heart className="w-24 h-24 fill-[#FE2C55] text-[#FE2C55] drop-shadow-2xl" />
                  </div>
                )}

                {/* Right-Side Iconic TikTok Action Rail */}
                <div
                  className="absolute right-3 bottom-24 z-20 flex flex-col items-center gap-4"
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Uploader Avatar Circle */}
                  <div className="w-11 h-11 rounded-full bg-gradient-to-tr from-[#25F4EE] via-white to-[#FE2C55] p-[2px] shadow-lg">
                    <div className="w-full h-full rounded-full bg-neutral-900 flex items-center justify-center text-sm font-bold">
                      {(photo.uploader_name || 'G').slice(0, 1).toUpperCase()}
                    </div>
                  </div>

                  {/* Heart Button */}
                  {(() => {
                    const isLiked = likedIds?.has(photo.id) ?? false;
                    const isPopping = poppingId === photo.id;
                    return (
                      <button
                        type="button"
                        onClick={() => {
                          if (!isLiked) triggerPop(photo.id);
                          onHeart(photo.id);
                        }}
                        data-testid={`reel-heart-${photo.id}`}
                        data-liked={isLiked ? 'true' : 'false'}
                        aria-pressed={isLiked}
                        className="flex flex-col items-center gap-1 cursor-pointer active:scale-90 transition"
                        aria-label={isLiked ? 'Unlike photo' : 'Like photo'}
                      >
                        <div
                          className={`w-11 h-11 rounded-full backdrop-blur-md flex items-center justify-center transition ${
                            isLiked ? 'bg-[#FE2C55]/25 ring-1 ring-[#FE2C55]/60' : 'bg-black/45'
                          }`}
                        >
                          <Heart
                            className={`w-6 h-6 transition-transform duration-200 ${
                              isPopping ? 'scale-125' : 'scale-100'
                            } ${isLiked ? 'fill-[#FE2C55] text-[#FE2C55]' : 'text-white'}`}
                          />
                        </div>
                        <span className="text-[11px] font-semibold drop-shadow">{photo.hearts || 0}</span>
                      </button>
                    );
                  })()}

                  {/* Save / Download */}
                  <a
                    href={imgSrc}
                    download={`wedding-${photo.id.slice(0, 8)}.${downloadExt}`}
                    className="flex flex-col items-center gap-1 cursor-pointer active:scale-90 transition text-white no-underline"
                    aria-label="Save photo"
                  >
                    <div className="w-11 h-11 rounded-full bg-black/45 backdrop-blur-md flex items-center justify-center">
                      <Download className="w-5 h-5" />
                    </div>
                    <span className="text-[11px] font-semibold drop-shadow">
                      {isNe ? 'सेभ' : 'Save'}
                    </span>
                  </a>

                  {/* Share */}
                  <button
                    type="button"
                    onClick={onShare}
                    className="flex flex-col items-center gap-1 cursor-pointer active:scale-90 transition"
                    aria-label="Share album"
                  >
                    <div className="w-11 h-11 rounded-full bg-black/45 backdrop-blur-md flex items-center justify-center">
                      <Share2 className="w-5 h-5" />
                    </div>
                    <span className="text-[11px] font-semibold drop-shadow">
                      {isNe ? 'सेयर' : 'Share'}
                    </span>
                  </button>

                  {/* Delete Own Upload (locked after 7 days) */}
                  {canGuestDeletePhoto(photo) && (
                    isConfirming ? (
                      <button
                        type="button"
                        disabled={deletingId === photo.id}
                        onClick={async () => {
                          setDeletingId(photo.id);
                          await onDeleteSingle(photo);
                          setDeletingId(null);
                          setConfirmDeleteId(null);
                        }}
                        className="px-2.5 py-2 rounded-2xl bg-[#FF3B30] text-white text-[10px] font-bold shadow-lg cursor-pointer"
                      >
                        {deletingId === photo.id ? '...' : isNe ? 'पक्का?' : 'Delete?'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(photo.id)}
                        className="flex flex-col items-center gap-1 cursor-pointer active:scale-90 transition"
                        aria-label="Delete my photo"
                      >
                        <div className="w-11 h-11 rounded-full bg-black/45 hover:bg-[#FF3B30] backdrop-blur-md flex items-center justify-center transition">
                          <Trash2 className="w-5 h-5" />
                        </div>
                        <span className="text-[11px] font-semibold drop-shadow">
                          {isNe ? 'हटाउनु' : 'Delete'}
                        </span>
                      </button>
                    )
                  )}
                </div>

                {/* Bottom-Left TikTok Caption Overlay */}
                <div className="pointer-events-none absolute left-4 right-20 bottom-24 z-20 space-y-1.5 bg-gradient-to-t from-black/70 via-black/25 to-transparent p-3 -m-3 rounded-2xl">
                  <p className="text-[15px] font-bold drop-shadow">
                    @{photo.uploader_name}
                  </p>
                  <p className="text-[13px] text-white/90 drop-shadow">
                    {coupleNames} • <span className="font-semibold">#{photo.moment || 'Reception'}</span>
                  </p>
                  {idx === 0 && photos.length > 1 && (
                    <p className="text-[11px] text-white/75 flex items-center gap-1 pt-1 animate-bounce">
                      <ChevronUp className="w-3.5 h-3.5" />
                      <span>{isNe ? 'अर्को फोटो हेर्न माथि सार्नुहोस्' : 'Swipe up for next photo • Double-tap to ❤️'}</span>
                    </p>
                  )}
                </div>
              </section>
            );
          })
        )}
      </div>

      {/* Iconic TikTok Bottom Create Bar */}
      <div className="absolute bottom-0 inset-x-0 z-30 px-6 pb-5 pt-3 bg-gradient-to-t from-black via-black/80 to-transparent flex items-center justify-around">
        <button
          type="button"
          onClick={onSwitchToGrid}
          className="text-[11px] font-semibold text-white/75 cursor-pointer"
        >
          {isNe ? 'एल्बम' : 'Album'}
        </button>

        {/* Iconic TikTok Center [ + ] Camera Button */}
        <button
          type="button"
          onClick={onOpenCamera}
          data-testid="tiktok-center-plus-btn"
          aria-label="Take Photo"
          className="relative w-12 h-8 rounded-xl bg-white text-black flex items-center justify-center shadow-[−3px_0_0_#25F4EE,3px_0_0_#FE2C55] active:scale-95 transition cursor-pointer"
          style={{ boxShadow: '-3px 0 0 #25F4EE, 3px 0 0 #FE2C55' }}
        >
          <Plus className="w-5 h-5 stroke-[3]" />
        </button>

        <button
          type="button"
          onClick={onShare}
          className="text-[11px] font-semibold text-white/75 cursor-pointer"
        >
          {isNe ? 'सेयर' : 'Share'}
        </button>
      </div>
    </div>
  );
};
