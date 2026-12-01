import React from 'react';
import { Plus, CloudOff, Loader2, Check } from 'lucide-react';
import { StorySlide } from './InstantStoryViewer';
import { useI18n } from '../lib/i18n';

export const RecentStoriesStrip: React.FC<{
  mySlides: StorySlide[];
  otherGroups: Array<{ uploaderName: string; coverSrc: string; slides: StorySlide[] }>;
  onOpenSlides: (slides: StorySlide[], startIndex?: number) => void;
  onOpenCamera: () => void;
}> = ({ mySlides, otherGroups, onOpenSlides, onOpenCamera }) => {
  const { lang } = useI18n();

  return (
    <div
      className="flex items-start gap-3.5 overflow-x-auto pb-1.5 pt-0.5 px-0.5 select-none"
      data-testid="instagram-stories-strip"
    >
      {/* First Ring: Your Instant Uploads Story (Instagram "Your Story" style) */}
      <button
        type="button"
        data-testid="my-story-ring-btn"
        onClick={() => (mySlides.length > 0 ? onOpenSlides(mySlides, 0) : onOpenCamera())}
        className="flex flex-col items-center gap-1.5 shrink-0 w-[72px] cursor-pointer group"
      >
        <div
          className={`relative w-[64px] h-[64px] rounded-full p-[2.5px] transition group-active:scale-95 ${
            mySlides.length > 0
              ? 'bg-gradient-to-tr from-[#FF9500] via-[#FF2D55] to-[#AF52DE]'
              : 'bg-black/15 dark:bg-white/20'
          }`}
        >
          <div className="w-full h-full rounded-full overflow-hidden bg-neutral-200 dark:bg-neutral-800 border-2 border-[#F2F2F7] dark:border-black flex items-center justify-center">
            {mySlides[0]?.src || mySlides[0]?.thumbDataUrl ? (
              <img
                src={mySlides[0].src || mySlides[0].thumbDataUrl}
                alt="Your uploads"
                className="w-full h-full object-cover"
              />
            ) : (
              <Plus className="w-6 h-6 text-[#0071E3]" />
            )}
          </div>
          <span className="absolute -bottom-0.5 -right-0.5 min-w-[20px] h-5 px-1 rounded-full bg-[#0071E3] text-white text-[10px] font-bold flex items-center justify-center border-2 border-[#F2F2F7] dark:border-black">
            {mySlides.length > 0 ? mySlides.length : '+'}
          </span>
        </div>
        <span className="text-[11px] font-semibold truncate w-full text-center">
          {lang === 'ne' ? 'तपाईंको स्टोरी' : 'Your Uploads'}
        </span>
      </button>

      {/* Individual Live Thumbnail Rings for Your Most Recent Shots (instant feedback!) */}
      {mySlides.slice(0, 6).map((slide, idx) => (
        <button
          key={slide.id}
          type="button"
          data-testid={`instant-upload-bubble-${idx}`}
          onClick={() => onOpenSlides(mySlides, idx)}
          className="flex flex-col items-center gap-1.5 shrink-0 w-[68px] cursor-pointer group"
        >
          <div className="relative w-[60px] h-[60px] rounded-2xl p-[2px] bg-gradient-to-tr from-[#0071E3] to-[#34C759] transition group-active:scale-95">
            <div className="w-full h-full rounded-[14px] overflow-hidden bg-neutral-800 border border-black/10">
              {(slide.src || slide.thumbDataUrl) && (
                <img
                  src={slide.src || slide.thumbDataUrl}
                  alt="Recent upload"
                  className="w-full h-full object-cover"
                />
              )}
            </div>
            <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-black/85 text-white flex items-center justify-center border border-white/20">
              {slide.statusLabel === 'uploaded' ? (
                <Check className="w-3 h-3 text-[#34C759]" />
              ) : slide.statusLabel === 'uploading' ? (
                <Loader2 className="w-3 h-3 animate-spin text-[#2997FF]" />
              ) : (
                <CloudOff className="w-3 h-3 text-[#FF9500]" />
              )}
            </span>
          </div>
          <span className="text-[10px] text-[#86868B] truncate w-full text-center">
            {slide.statusLabel === 'uploaded'
              ? lang === 'ne' ? 'अपलोड भयो' : 'Live'
              : slide.statusLabel === 'uploading'
                ? 'Syncing'
                : 'Offline'}
          </span>
        </button>
      ))}

      {/* Other Guests' Story Rings (once published) */}
      {otherGroups.slice(0, 10).map((grp) => (
        <button
          key={grp.uploaderName}
          type="button"
          onClick={() => onOpenSlides(grp.slides, 0)}
          className="flex flex-col items-center gap-1.5 shrink-0 w-[68px] cursor-pointer group"
        >
          <div className="w-[62px] h-[62px] rounded-full p-[2.5px] bg-gradient-to-tr from-[#C97A63] to-[#FF2D55] transition group-active:scale-95">
            <div className="w-full h-full rounded-full overflow-hidden bg-neutral-800 border-2 border-[#F2F2F7] dark:border-black">
              <img src={grp.coverSrc} alt={grp.uploaderName} className="w-full h-full object-cover" />
            </div>
          </div>
          <span className="text-[11px] font-medium text-[#86868B] truncate w-full text-center">
            {grp.uploaderName}
          </span>
        </button>
      ))}
    </div>
  );
};
