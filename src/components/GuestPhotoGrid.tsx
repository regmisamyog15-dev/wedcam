import React, { useState } from 'react';
import { Heart, Trash2, Check } from 'lucide-react';
import { GalleryPhoto } from './GallerySections';
import { useI18n } from '../lib/i18n';

export const GuestPhotoGrid: React.FC<{
  photos: GalleryPhoto[];
  token: string;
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

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5" data-testid="guest-gallery-grid">
      {photos.map((p, idx) => {
        const isSelected = selectedIds.has(p.id);
        const canSelect = selectMode && p.is_mine;
        return (
          <div
            key={p.id}
            data-testid={`guest-photo-card-${p.id}`}
            onClick={() => (canSelect ? onToggleSelect(p.id) : onOpenViewer(idx))}
            className={`relative group rounded-2xl overflow-hidden bg-neutral-200 dark:bg-neutral-800 cursor-pointer shadow-xs aspect-[4/5] transition ${
              isSelected ? 'ring-3 ring-[#FF3B30]' : ''
            }`}
          >
            <img
              src={`/api/photos/${p.id}/file?t=${encodeURIComponent(token)}`}
              alt={`By ${p.uploader_name}`}
              loading="lazy"
              className="w-full h-full object-cover block"
            />

            {/* Top-Right Own-Photo Delete / Multi-Select Control */}
            {p.is_mine && (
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
                <button
                  type="button"
                  data-testid={`heart-btn-${p.id}`}
                  onClick={(e) => onHeart(p.id, e)}
                  className="px-2 py-0.5 rounded-full bg-black/50 backdrop-blur-md text-[11px] font-semibold flex items-center gap-1 cursor-pointer hover:bg-rose-500/80 transition"
                >
                  <Heart className={`w-3 h-3 ${(p.hearts || 0) > 0 ? 'fill-rose-500 text-rose-500' : ''}`} />
                  <span>{p.hearts || 0}</span>
                </button>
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
