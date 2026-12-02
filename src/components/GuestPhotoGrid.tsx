import React, { useState } from 'react';
import { Heart, Trash2, Check, Image as ImageIcon } from 'lucide-react';
import { GalleryPhoto, canGuestDeletePhoto } from './GallerySections';
import { useI18n } from '../lib/i18n';
import { buildPhotoFileUrl } from '../lib/session';

export const GuestPhotoGrid: React.FC<{
  photos: GalleryPhoto[];
  token: string;
  guestName?: string;
  localThumbs?: Record<string, string>;
  likedIds?: Set<string>;
  popularRankMap?: Record<string, number>;
  tab: 'main' | 'my' | 'family' | 'blessings';
  selectMode: boolean;
  selectedIds: Set<string>;
  onToggleSelect: (id: string) => void;
  onOpenViewer: (idx: number) => void;
  onHeart: (id: string, e: React.MouseEvent) => void;
  onNotMe: (id: string) => void;
  onDeleteSingle: (p: GalleryPhoto) => Promise<void>;
}> = ({
  photos,
  token,
  guestName,
  localThumbs,
  likedIds,
  popularRankMap,
  tab,
  selectMode,
  selectedIds,
  onToggleSelect,
  onOpenViewer,
  onHeart,
  onNotMe,
  onDeleteSingle
}) => {
  const { lang, t } = useI18n();
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [loadedMap, setLoadedMap] = useState<Record<string, boolean>>({});
  const [failedMap, setFailedMap] = useState<Record<string, boolean>>({});
  const [poppingId, setPoppingId] = useState<string | null>(null);

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5" data-testid="guest-gallery-grid">
      {photos.map((p, idx) => {
        const isSelected = selectedIds.has(p.id);
        const canDelete = canGuestDeletePhoto(p);
        const canSelect = selectMode && canDelete;
        const primaryUrl = buildPhotoFileUrl(p.id, token, {
          guestName: guestName || (p.is_mine ? p.uploader_name : undefined)
        });
        const fallbackThumb = (p.client_id && localThumbs?.[p.client_id]) || localThumbs?.[p.id];
        const imgSrc = failedMap[p.id] && fallbackThumb ? fallbackThumb : primaryUrl;
        const isLoaded = !!loadedMap[p.id];
        const isBroken = !!failedMap[p.id] && !fallbackThumb;

        return (
          <div
            key={p.id}
            data-testid={`guest-photo-card-${p.id}`}
            onClick={() => (canSelect ? onToggleSelect(p.id) : onOpenViewer(idx))}
            className={`relative group rounded-2xl overflow-hidden bg-neutral-200 dark:bg-neutral-900 cursor-pointer shadow-xs aspect-[4/5] transition ${
              isSelected ? 'ring-3 ring-[#FF3B30]' : ''
            }`}
          >
            {!isLoaded && !isBroken && (
              <div className="absolute inset-0 bg-gradient-to-br from-neutral-200 via-neutral-300/70 to-neutral-200 dark:from-neutral-800 dark:via-neutral-700/60 dark:to-neutral-800 animate-pulse" />
            )}
            {isBroken ? (
              <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 text-neutral-400 p-3 text-center">
                <ImageIcon className="w-6 h-6 opacity-60" />
                <span className="text-[11px]">{lang === 'ne' ? 'फोटो लोड हुँदैछ' : 'Syncing photo'}</span>
              </div>
            ) : (
              <img
                src={imgSrc}
                alt={`By ${p.uploader_name}`}
                loading="lazy"
                onLoad={() => setLoadedMap((m) => (m[p.id] ? m : { ...m, [p.id]: true }))}
                onError={() => {
                  if (!failedMap[p.id]) {
                    setFailedMap((m) => ({ ...m, [p.id]: true }));
                  }
                }}
                className={`w-full h-full object-cover block transition-opacity duration-300 ${
                  isLoaded ? 'opacity-100' : 'opacity-0'
                }`}
              />
            )}

            {/* Top-Left Popular Leaderboard Crown Badge (#1, #2, #3) */}
            {popularRankMap && popularRankMap[p.id] && (
              <div
                data-testid={`popular-rank-badge-${popularRankMap[p.id]}`}
                className={`absolute top-2 left-2 z-10 px-2 py-0.5 rounded-full text-[10px] font-extrabold shadow-md backdrop-blur-md flex items-center gap-1 ${
                  popularRankMap[p.id] === 1
                    ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-black'
                    : popularRankMap[p.id] === 2
                      ? 'bg-neutral-200/95 text-neutral-900'
                      : 'bg-amber-700/90 text-white'
                }`}
              >
                <span>{popularRankMap[p.id] === 1 ? '👑' : popularRankMap[p.id] === 2 ? '🥈' : '🥉'}</span>
                <span>#{popularRankMap[p.id]}</span>
              </div>
            )}

            {/* Top-Right Own-Photo Delete / Multi-Select Control (locked after 7 days) */}
            {canDelete && (
              <div className="absolute top-2 right-2 z-10 flex items-center gap-1">
                {selectMode ? (
                  <div
                    data-testid={`select-own-photo-${p.id}`}
                    className={`w-7 h-7 rounded-full flex items-center justify-center border-2 transition ${
                      isSelected
                        ? 'bg-[#FF3B30] border-[#FF3B30] text-white'
                        : 'bg-black/50 border-white/80 text-transparent'
                    }`}
                  >
                    <Check className="w-4 h-4" />
                  </div>
                ) : confirmId === p.id ? (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      data-testid={`confirm-delete-photo-${p.id}`}
                      onClick={async (e) => {
                        e.stopPropagation();
                        setConfirmId(null);
                        await onDeleteSingle(p);
                      }}
                      className="px-2.5 py-1 rounded-full bg-[#FF3B30] text-white text-[11px] font-semibold shadow-md cursor-pointer"
                    >
                      {lang === 'ne' ? 'मेटाउनुहोस्' : 'Delete'}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setConfirmId(null);
                      }}
                      className="px-2 py-1 rounded-full bg-black/70 text-white text-[11px] font-medium cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    data-testid={`delete-photo-btn-${p.id}`}
                    aria-label="Delete my upload"
                    onClick={(e) => {
                      e.stopPropagation();
                      setConfirmId(p.id);
                    }}
                    className="w-8 h-8 rounded-full bg-black/55 hover:bg-[#FF3B30] backdrop-blur-md text-white flex items-center justify-center transition cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}

            <div className="absolute inset-x-0 bottom-0 p-2.5 bg-gradient-to-t from-black/75 via-black/30 to-transparent flex items-center justify-between text-white">
              <span className="text-xs font-medium truncate">{p.uploader_name}</span>
              <div className="flex items-center gap-1.5">
                {(() => {
                  const isLiked = likedIds?.has(p.id) ?? false;
                  const isPopping = poppingId === p.id;
                  return (
                    <button
                      type="button"
                      data-testid={`heart-btn-${p.id}`}
                      data-liked={isLiked ? 'true' : 'false'}
                      aria-pressed={isLiked}
                      aria-label={isLiked ? 'Unlike photo' : 'Like photo'}
                      onClick={(e) => {
                        if (!isLiked) {
                          setPoppingId(p.id);
                          setTimeout(() => setPoppingId((cur) => (cur === p.id ? null : cur)), 260);
                        }
                        onHeart(p.id, e);
                      }}
                      className={`px-2 py-0.5 rounded-full backdrop-blur-md text-[11px] font-semibold flex items-center gap-1 cursor-pointer active:scale-95 transition ${
                        isLiked
                          ? 'bg-rose-500/30 ring-1 ring-rose-400/60 text-white'
                          : 'bg-black/50 text-white hover:bg-rose-500/70'
                      }`}
                    >
                      <Heart
                        className={`w-3 h-3 transition-transform duration-200 ${
                          isPopping ? 'scale-125' : 'scale-100'
                        } ${isLiked ? 'fill-rose-500 text-rose-500' : 'text-white'}`}
                      />
                      <span>{p.hearts || 0}</span>
                    </button>
                  );
                })()}
                {p.hd_status === 'done' && (
                  <span className="px-1.5 py-0.5 rounded bg-white/20 text-[10px] font-bold">HD</span>
                )}
                {tab === 'my' && (
                  <button
                    type="button"
                    data-testid={`not-me-btn-${p.id}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onNotMe(p.id);
                    }}
                    className="px-2 py-0.5 rounded bg-black/70 text-[10px] cursor-pointer"
                  >
                    {t('notMe')}
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
