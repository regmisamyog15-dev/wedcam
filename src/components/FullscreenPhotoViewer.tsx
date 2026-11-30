import React from 'react';
import { UserPlus, X, Download, ChevronLeft, ChevronRight } from 'lucide-react';
import { GalleryPhoto } from './GallerySections';

export const FullscreenPhotoViewer: React.FC<{
  photo: GalleryPhoto;
  index: number;
  total: number;
  token: string;
  faceSearchEnabled: boolean;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  onTagMom: (p: GalleryPhoto) => void;
}> = ({ photo, index, total, token, faceSearchEnabled, onClose, onPrev, onNext, onTagMom }) => (
  <div
    className="fixed inset-0 z-50 bg-black/95 backdrop-blur-xl flex flex-col justify-between text-white p-4"
    data-testid="fullscreen-photo-viewer"
  >
    <div className="flex items-center justify-between">
      <div>
        <p className="font-semibold text-sm">{photo.uploader_name}</p>
        <p className="text-xs text-white/60">
          {index + 1} of {total}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <a
          href={`/api/photos/${photo.id}/file?t=${encodeURIComponent(token)}${photo.hd_status === 'done' ? '&tier=hd' : ''}`}
          download={`wedding_${photo.id.slice(0, 8)}.jpg`}
          data-testid="viewer-download-btn"
          className="min-h-[44px] px-3.5 rounded-full bg-[#C97A63] text-white text-xs font-semibold flex items-center gap-1.5"
        >
          <Download className="w-4 h-4" />
          {photo.hd_status === 'done' ? 'Download HD' : 'Download'}
        </a>
        <button
          type="button"
          onClick={onClose}
          data-testid="close-viewer-btn"
          className="w-11 h-11 rounded-full bg-white/15 flex items-center justify-center cursor-pointer"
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
          onClick={onPrev}
          className="absolute left-2 w-11 h-11 rounded-full bg-white/15 flex items-center justify-center cursor-pointer z-10"
          aria-label="Previous photo"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
      )}
      <img
        src={`/api/photos/${photo.id}/file?t=${encodeURIComponent(token)}${photo.hd_status === 'done' ? '&tier=hd' : ''}`}
        alt="Full screen view"
        className="max-h-[75dvh] max-w-full object-contain rounded-xl"
      />
      {index < total - 1 && (
        <button
          type="button"
          onClick={onNext}
          className="absolute right-2 w-11 h-11 rounded-full bg-white/15 flex items-center justify-center cursor-pointer z-10"
          aria-label="Next photo"
        >
          <ChevronRight className="w-6 h-6" />
        </button>
      )}
    </div>
    {faceSearchEnabled && (
      <div className="flex items-center justify-center gap-2 pb-2">
        <button
          type="button"
          data-testid="tag-face-in-photo-btn"
          onClick={() => onTagMom(photo)}
          className="min-h-[40px] px-3.5 rounded-full bg-white/15 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
        >
          <UserPlus className="w-3.5 h-3.5 text-[#C97A63]" /> Tag Face as &ldquo;Mom&rdquo; in Family &amp; Friends
        </button>
      </div>
    )}
  </div>
);
