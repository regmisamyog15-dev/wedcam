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
  const syncingCount = mySlides.filter((s) => s.statusLabel === 'uploading').length;
  const offlineCount = mySlides.filter((s) => s.statusLabel === 'offline' || s.statusLabel === 'failed').length;

  return (
    <div
      className="flex items-center gap-4 overflow-x-auto pb-1 pt-0.5 px-0.5 select-none"
      data-testid="instagram-stories-strip"
    >
      {/* Single Clean Instagram-Style "Your Story" Ring */}
      <button
        type="button"
        data-testid="my-story-ring-btn"
        onClick={() => (mySlides.length > 0 ? onOpenSlides(mySlides, 0) : onOpenCamera())}
        className="flex flex-col items-center gap-1.5 shrink-0 w-[68px] cursor-pointer group"
      >
        <div
          className={`relative w-[62px] h-[62px] rounded-full p-[2.5px] transition group-active:scale-95 ${
            mySlides.length > 0
              ? 'bg-gradient-to-tr from-[#FF9500] via-[#FF2D55] to-[#AF52DE]'
              : 'bg-black/15 dark:bg-white/20'
          }`}
        >
          <div className="w-full h-full rounded-full overflow-hidden bg-neutral-200 dark:bg-neutral-800 border-2 border-[#F2F2F7] dark:border-black flex items-center justify-center">
            {mySlides[0]?.thumbDataUrl || mySlides[0]?.src ? (
              <img
                src={mySlides[0].thumbDataUrl || mySlides[0].src}
                alt="Your story"
                onError={(e) => {
                  const img = e.currentTarget;
                  if (mySlides[0]?.thumbDataUrl && img.src !== mySlides[0].thumbDataUrl) {
                    img.src = mySlides[0].thumbDataUrl;
                  }
                }}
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
        <span className="text-[11px] font-medium truncate w-full text-center">
          {lang === 'ne' ? 'तपाईंको स्टोरी' : 'Your Story'}
        </span>
      </button>

      {/* Only show a subtle live status pill when uploads are actively syncing or offline */}
      {mySlides.length > 0 && (syncingCount > 0 || offlineCount > 0) && (
        <button
          type="button"
          onClick={() => onOpenSlides(mySlides, 0)}
          className="px-3 py-1.5 rounded-full bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.09] text-[11px] font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer"
        >
          {syncingCount > 0 ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0071E3]" />
              <span>{lang === 'ne' ? `${syncingCount} अपलोड हुँदै...` : `Syncing ${syncingCount}...`}</span>
            </>
          ) : (
            <>
              <CloudOff className="w-3.5 h-3.5 text-[#FF9500]" />
              <span>{lang === 'ne' ? `${offlineCount} अफलाइन सेभ` : `${offlineCount} saved offline`}</span>
            </>
          )}
        </button>
      )}

      {/* Subtle "All Live" quick story hint when guest is solo during collecting mode */}
      {mySlides.length > 0 && syncingCount === 0 && offlineCount === 0 && otherGroups.length === 0 && (
        <button
          type="button"
          onClick={() => onOpenSlides(mySlides, 0)}
          className="px-3.5 py-2 rounded-2xl bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08] text-left cursor-pointer hover:bg-black/[0.02] dark:hover:bg-white/[0.05] transition"
        >
          <p className="text-[12px] font-semibold flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5 text-[#34C759]" />
            <span>
              {lang === 'ne'
                ? `${mySlides.length} फोटो स्टोरीमा तयार छन्`
                : `${mySlides.length} shot${mySlides.length === 1 ? '' : 's'} live in Your Story`}
            </span>
          </p>
          <p className="text-[11px] text-[#86868B] mt-0.5">
            {lang === 'ne' ? 'तुरुन्त हेर्न वा मेटाउन रिंग थिच्नुहोस्' : 'Tap your ring to flip through or manage'}
          </p>
        </button>
      )}

      {/* Other Guests' Story Rings (once published) */}
      {otherGroups.slice(0, 12).map((grp) => (
        <button
          key={grp.uploaderName}
          type="button"
          onClick={() => onOpenSlides(grp.slides, 0)}
          className="flex flex-col items-center gap-1.5 shrink-0 w-[66px] cursor-pointer group"
        >
          <div className="w-[60px] h-[60px] rounded-full p-[2.5px] bg-gradient-to-tr from-[#C97A63] to-[#FF2D55] transition group-active:scale-95">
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
