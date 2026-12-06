import React, { useState } from 'react';
import { UserPlus, X, Download, ChevronLeft, ChevronRight, Trash2, Lock } from 'lucide-react';
import { GalleryPhoto, canGuestDeletePhoto } from './GallerySections';
import { useI18n } from '../lib/i18n';
import { buildPhotoFileUrl } from '../lib/session';

type ViewerMediaPhoto = GalleryPhoto & {
  media_type?: 'image' | 'video';
  content_type?: string;
};

function isVideoMedia(photo: ViewerMediaPhoto): boolean {
  return photo.media_type === 'video' || Boolean(photo.content_type?.toLowerCase().startsWith('video/'));
}

function getDownloadExt(photo: ViewerMediaPhoto): string {
  const ct = (photo.content_type || '').toLowerCase();
  if (ct.includes('webm')) return 'webm';
  if (ct.includes('quicktime')) return 'mov';
  if (isVideoMedia(photo)) return 'mp4';
  return 'jpg';
}

export const FullscreenPhotoViewer: React.FC<{
  photo: ViewerMediaPhoto;
  index: number;
  total: number;
  token: string;
  guestName?: string;
  faceSearchEnabled: boolean;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  onTagMom: (p: GalleryPhoto) => void;
  onDeletePhoto?: (p: GalleryPhoto) => Promise<void>;
}> = ({
  photo,
  index,
  total,
  token,
  guestName,
  faceSearchEnabled,
  onClose,
  onPrev,
  onNext,
  onTagMom,
  onDeletePhoto
}) => {
  const { lang } = useI18n();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const isVideo = isVideoMedia(photo);
  const fileUrl = buildPhotoFileUrl(photo.id, token, {
    guestName: guestName || (photo.is_mine ? photo.uploader_name : undefined),
    tier: !isVideo && photo.hd_status === 'done' ? 'hd' : undefined
  });

  return (
    <div
      className="fixed inset-0 z-50 bg-black/95 backdrop-blur-xl flex flex-col justify-between text-white p-4"
      data-testid="fullscreen-photo-viewer"
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="font-semibold text-sm">{photo.uploader_name}</p>
          <p className="text-xs text-white/60">
            {index + 1} of {total}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {photo.is_mine && !canGuestDeletePhoto(photo) && (
            <span
              data-testid="viewer-delete-locked-badge"
              title={
                lang === 'ne'
                  ? '७ दिनपछि फोटो जोडीको एल्बममा स्थायी रूपमा सुरक्षित हुन्छ'
                  : 'Preserved permanently after 7 days'
              }
              className="min-h-[36px] px-3 rounded-full bg-white/10 text-white/75 text-xs font-medium flex items-center gap-1.5"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>{lang === 'ne' ? 'सुरक्षित' : 'Archived'}</span>
            </span>
          )}
          {canGuestDeletePhoto(photo) && onDeletePhoto && (
            confirmDelete ? (
              <button
                type="button"
                disabled={deleting}
                data-testid="viewer-confirm-delete-btn"
                onClick={async () => {
                  setDeleting(true);
                  await onDeletePhoto(photo);
                  setDeleting(false);
                  setConfirmDelete(false);
                }}
                className="min-h-[40px] px-3.5 rounded-full bg-[#FF3B30] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {deleting ? '...' : lang === 'ne' ? 'पक्का मेटाउनुहोस्' : 'Confirm Delete'}
              </button>
            ) : (
              <button
                type="button"
                data-testid="viewer-delete-btn"
                onClick={() => setConfirmDelete(true)}
                className="min-h-[40px] px-3 rounded-full bg-[#FF3B30]/20 hover:bg-[#FF3B30]/35 text-[#FF453A] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>{lang === 'ne' ? 'मेटाउनुहोस्' : 'Delete'}</span>
              </button>
            )
          )}
          <a
            href={fileUrl}
            download={`wedding_${photo.id.slice(0, 8)}.${getDownloadExt(photo)}`}
            data-testid="viewer-download-btn"
            className="min-h-[40px] px-3.5 rounded-full bg-[#0071E3] text-white text-xs font-semibold flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" />
            {!isVideo && photo.hd_status === 'done' ? 'Download HD' : 'Download'}
          </a>
          <button
            type="button"
            onClick={onClose}
            data-testid="close-viewer-btn"
            className="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center cursor-pointer"
            aria-label="Close Viewer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="relative flex-1 flex items-center justify-center overflow-hidden my-2">
        {index > 0 && (
          <button
            type="button"
            onClick={() => { setConfirmDelete(false); onPrev(); }}
            className="absolute left-2 w-11 h-11 rounded-full bg-white/15 flex items-center justify-center cursor-pointer z-10"
            aria-label="Previous photo"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
        )}
        {isVideo ? (
          <video
            key={photo.id}
            src={fileUrl}
            controls
            playsInline
            autoPlay
            data-testid="viewer-video-player"
            className="max-h-[75dvh] max-w-full rounded-xl bg-black"
          />
        ) : (
          <img
            src={fileUrl}
            alt="Full screen view"
            className="max-h-[75dvh] max-w-full object-contain rounded-xl"
          />
        )}
        {index < total - 1 && (
          <button
            type="button"
            onClick={() => { setConfirmDelete(false); onNext(); }}
            className="absolute right-2 w-11 h-11 rounded-full bg-white/15 flex items-center justify-center cursor-pointer z-10"
            aria-label="Next photo"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        )}
      </div>

      {faceSearchEnabled && !isVideo && (
        <div className="flex items-center justify-center gap-2 pb-2">
          <button
            type="button"
            data-testid="tag-face-in-photo-btn"
            onClick={() => onTagMom(photo)}
            className="min-h-[40px] px-3.5 rounded-full bg-white/15 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5 text-[#0071E3]" /> Tag Face as &ldquo;Mom&rdquo; in Family &amp; Friends
          </button>
        </div>
      )}
    </div>
  );
};
