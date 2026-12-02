import React, { useState, useEffect } from 'react';
import { X, Trash2, CheckCircle2, CloudOff, Loader2, ExternalLink, Heart } from 'lucide-react';
import { readBinaryFile } from '../lib/storage';
import { useI18n } from '../lib/i18n';

export interface StorySlide {
  id: string;
  clientId?: string;
  serverPhotoId?: string;
  src?: string;
  thumbDataUrl?: string;
  uploaderName: string;
  moment?: string;
  capturedAt: string;
  statusLabel: 'uploaded' | 'uploading' | 'offline' | 'failed';
  hdDone?: boolean;
  isMine: boolean;
  canDelete?: boolean;
  hearts?: number;
}

export const InstantStoryViewer: React.FC<{
  slides: StorySlide[];
  initialIndex?: number;
  likedIds?: Set<string>;
  onClose: () => void;
  onDeleteSlide?: (slide: StorySlide) => Promise<void>;
  onHeartSlide?: (slide: StorySlide) => void;
  onOpenFullAlbum?: () => void;
}> = ({ slides, initialIndex = 0, likedIds, onClose, onDeleteSlide, onHeartSlide, onOpenFullAlbum }) => {
  const { lang } = useI18n();
  const [idx, setIdx] = useState(Math.min(initialIndex, Math.max(0, slides.length - 1)));
  const [resolvedSrc, setResolvedSrc] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [poppingHeart, setPoppingHeart] = useState(false);

  const safeIdx = Math.min(idx, Math.max(0, slides.length - 1));
  const current = slides[safeIdx] || null;

  useEffect(() => {
    setConfirmDelete(false);
    if (!current) return;
    if (current.src) {
      setResolvedSrc(current.src);
      return;
    }
    let revoked = '';
    setResolvedSrc(current.thumbDataUrl || null);
    if (current.clientId) {
      (async () => {
        const blob =
          (await readBinaryFile(`tier1_${current.clientId}`)) ||
          (await readBinaryFile(`orig_${current.clientId}`));
        if (blob) {
          revoked = URL.createObjectURL(blob);
          setResolvedSrc(revoked);
        }
      })();
    }
    return () => {
      if (revoked) URL.revokeObjectURL(revoked);
    };
  }, [current]);

  if (!current) return null;

  const goPrev = () => setIdx((i) => Math.max(0, i - 1));
  const goNext = () => {
    if (safeIdx < slides.length - 1) setIdx(safeIdx + 1);
    else onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black text-white flex flex-col select-none"
      data-testid="instant-story-viewer"
    >
      {/* Instagram-Style Segmented Progress Bars */}
      <div className="relative z-20 px-3 pt-3 flex gap-1">
        {slides.map((s, i) => (
          <div key={s.id} className="h-[3px] flex-1 rounded-full bg-white/25 overflow-hidden">
            <div
              className={`h-full rounded-full bg-white transition-all duration-300 ${
                i <= safeIdx ? 'w-full' : 'w-0'
              }`}
            />
          </div>
        ))}
      </div>

      {/* Story Header */}
      <div className="relative z-20 px-4 pt-3 pb-2 flex items-center justify-between gap-2 bg-gradient-to-b from-black/75 to-transparent">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-[#C97A63] via-[#FF2D55] to-[#FFD60A] p-[2px] shrink-0">
            <div className="w-full h-full rounded-full bg-neutral-900 flex items-center justify-center text-xs font-bold">
              {(current.uploaderName || 'G').slice(0, 1).toUpperCase()}
            </div>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold truncate">{current.uploaderName}</span>
              {current.moment && (
                <span className="px-2 py-0.5 rounded-full bg-white/15 text-[10px] font-medium">
                  {current.moment}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-white/70" data-testid="story-upload-status">
              {current.statusLabel === 'uploaded' ? (
                <><CheckCircle2 className="w-3 h-3 text-[#34C759]" /><span>Uploaded</span></>
              ) : current.statusLabel === 'uploading' ? (
                <><Loader2 className="w-3 h-3 animate-spin text-[#2997FF]" /><span>Uploading...</span></>
              ) : (
                <><CloudOff className="w-3 h-3 text-[#FF9500]" /><span>Saved offline</span></>
              )}
              {current.hdDone && <span className="px-1 rounded bg-white/20 text-[9px] font-bold">HD</span>}
              <span>• {safeIdx + 1}/{slides.length}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {(current.canDelete ?? current.isMine) && onDeleteSlide && (
            confirmDelete ? (
              <button
                type="button"
                disabled={deleting}
                data-testid="story-confirm-delete-btn"
                onClick={async () => {
                  setDeleting(true);
                  await onDeleteSlide(current);
                  setDeleting(false);
                  setConfirmDelete(false);
                  if (slides.length <= 1) onClose();
                  else if (safeIdx >= slides.length - 1) setIdx(Math.max(0, safeIdx - 1));
                }}
                className="min-h-[36px] px-3 rounded-full bg-[#FF3B30] text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {deleting ? '...' : lang === 'ne' ? 'मेटाउनुहोस्' : 'Confirm'}
              </button>
            ) : (
              <button
                type="button"
                data-testid="story-delete-btn"
                onClick={() => setConfirmDelete(true)}
                className="w-9 h-9 rounded-full bg-white/15 hover:bg-[#FF3B30] flex items-center justify-center cursor-pointer transition"
                aria-label="Delete this upload"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )
          )}
          <button
            type="button"
            onClick={onClose}
            data-testid="close-story-btn"
            className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center cursor-pointer"
            aria-label="Close Story"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Main Tap-Left / Tap-Right Story Stage */}
      <div className="relative flex-1 flex items-center justify-center overflow-hidden">
        <div
          className="absolute inset-y-0 left-0 w-[30%] z-10 cursor-pointer"
          onClick={goPrev}
          aria-label="Previous story"
        />
        <div
          className="absolute inset-y-0 right-0 w-[70%] z-10 cursor-pointer"
          onClick={goNext}
          aria-label="Next story"
        />
        {resolvedSrc ? (
          <img
            src={resolvedSrc}
            alt="Instant upload preview"
            onError={() => {
              if (current.thumbDataUrl && resolvedSrc !== current.thumbDataUrl) {
                setResolvedSrc(current.thumbDataUrl);
              }
            }}
            className="max-h-[78dvh] max-w-full object-contain rounded-2xl"
          />
        ) : (
          <div className="text-sm text-white/50">Loading preview...</div>
        )}
      </div>

      {/* Story Footer */}
      <div className="relative z-20 px-4 pb-6 pt-3 flex items-center justify-between gap-3 bg-gradient-to-t from-black/80 to-transparent">
        {onHeartSlide && current.serverPhotoId ? (
          (() => {
            const isLiked = likedIds?.has(current.serverPhotoId) ?? false;
            return (
              <button
                type="button"
                data-testid={`story-heart-${current.serverPhotoId}`}
                data-liked={isLiked ? 'true' : 'false'}
                aria-pressed={isLiked}
                aria-label={isLiked ? 'Unlike photo' : 'Like photo'}
                onClick={() => {
                  if (!isLiked) {
                    setPoppingHeart(true);
                    setTimeout(() => setPoppingHeart(false), 260);
                  }
                  onHeartSlide(current);
                }}
                className={`min-h-[40px] px-4 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer active:scale-95 transition ${
                  isLiked
                    ? 'bg-rose-500/25 ring-1 ring-rose-400/60 text-white'
                    : 'bg-white/15 text-white'
                }`}
              >
                <Heart
                  className={`w-4 h-4 transition-transform duration-200 ${
                    poppingHeart ? 'scale-125' : 'scale-100'
                  } ${isLiked ? 'fill-rose-500 text-rose-500' : 'text-white'}`}
                />
                <span>{current.hearts || 0}</span>
              </button>
            );
          })()
        ) : (
          <span className="text-xs text-white/60">
            {lang === 'ne' ? 'अर्को हेर्न दायाँ थिच्नुहोस्' : 'Tap left or right to flip shots'}
          </span>
        )}
        {onOpenFullAlbum && (
          <button
            type="button"
            onClick={onOpenFullAlbum}
            data-testid="story-open-album-btn"
            className="min-h-[40px] px-4 rounded-full bg-white text-black text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>{lang === 'ne' ? 'पूरा एल्बम खोल्नुहोस्' : 'Open Full Album'}</span>
          </button>
        )}
      </div>
    </div>
  );
};
