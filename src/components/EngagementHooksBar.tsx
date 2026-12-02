import React from 'react';
import { Heart, Flame, Sparkles, Crown, X } from 'lucide-react';
import { useI18n } from '../lib/i18n';

export const NewLikeNotificationToast: React.FC<{
  delta: number;
  totalLikes: number;
  onViewMyLikes: () => void;
  onDismiss: () => void;
}> = ({ delta, totalLikes, onViewMyLikes, onDismiss }) => {
  const { lang } = useI18n();
  const isNe = lang === 'ne';

  if (delta <= 0) return null;

  return (
    <div
      data-testid="new-like-toast"
      className="fixed top-16 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-sm animate-bounce"
      style={{ animationIterationCount: 1, animationDuration: '450ms' }}
    >
      <div className="rounded-2xl bg-[#181216]/95 backdrop-blur-xl border border-rose-500/45 shadow-2xl px-3.5 py-2.5 text-white flex items-center justify-between gap-2.5">
        <button
          type="button"
          onClick={onViewMyLikes}
          className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer flex-1"
        >
          <span className="relative w-9 h-9 rounded-full bg-gradient-to-tr from-[#FE2C55] to-[#FF9500] flex items-center justify-center shrink-0 shadow-[0_0_16px_rgba(254,44,85,0.75)]">
            <Heart className="w-4 h-4 fill-white text-white" />
          </span>
          <div className="min-w-0">
            <p className="text-[12px] font-bold leading-snug text-white">
              {isNe
                ? `+${delta} नयाँ लाइक आयो! (जम्मा ${totalLikes})`
                : `+${delta} new ${delta === 1 ? 'like' : 'likes'} on your photos!`}
            </p>
            <p className="text-[11px] text-rose-200/85 truncate">
              {isNe
                ? 'यहाँ हजुरको फोटोमा आएको लाइकहरू हेर्न सकिन्छ'
                : 'Tap to see your most-loved moments'}
            </p>
          </div>
        </button>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss like notification"
          className="w-6 h-6 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/75 shrink-0 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

export const EngagementHooksBar: React.FC<{
  myUploadsCount: number;
  myTotalLikes: number;
  unreadLikes: number;
  isPopularActive: boolean;
  isMyLikesActive: boolean;
  topPhotoHearts: number;
  isTopOneMine: boolean;
  onClickYourLikes: () => void;
  onTogglePopular: () => void;
}> = ({
  myUploadsCount,
  myTotalLikes,
  unreadLikes,
  isPopularActive,
  isMyLikesActive,
  topPhotoHearts,
  isTopOneMine,
  onClickYourLikes,
  onTogglePopular
}) => {
  const { lang } = useI18n();
  const isNe = lang === 'ne';

  const milestoneText = isTopOneMine && myTotalLikes > 0
    ? isNe
      ? '👑 तपाईंको फोटो #१ लोकप्रिय छ!'
      : '👑 Your shot is #1 Most Loved!'
    : myTotalLikes >= 10
      ? isNe
        ? '🏆 दर्शकहरूको मनपर्ने फोटोग्राफर!'
        : '🏆 Crowd favorite photographer!'
      : myTotalLikes >= 3
        ? isNe
          ? '✨ सबैले तपाईंको फोटो मन पराउँदैछन्!'
          : '✨ Guests are loving your shots!'
        : null;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5" data-testid="engagement-hooks-bar">
      {/* 1. Glowing Circle "Your Likes" Hook Card */}
      {myUploadsCount > 0 && (
        <button
          type="button"
          onClick={onClickYourLikes}
          data-testid="your-likes-glow-btn"
          className={`relative overflow-hidden rounded-2xl p-3 text-left transition cursor-pointer flex items-center gap-3 border ${
            isMyLikesActive
              ? 'bg-gradient-to-r from-[#FE2C55]/15 via-[#FF6B6B]/10 to-[#FF9500]/15 border-[#FE2C55]/50 shadow-sm'
              : 'bg-white dark:bg-[#1C1C1E] border-black/[0.06] dark:border-white/[0.08] hover:border-[#FE2C55]/40'
          }`}
        >
          {/* Glowing Animated Circle Showing Live Like Count */}
          <div className="relative shrink-0">
            <span
              className="pointer-events-none absolute -inset-1 rounded-full bg-gradient-to-tr from-[#FE2C55] via-[#FF7A1A] to-[#FFD60A] opacity-55 blur-sm animate-pulse"
              aria-hidden="true"
            />
            <div className="relative w-12 h-12 rounded-full bg-gradient-to-tr from-[#FE2C55] via-[#FF4D6D] to-[#FF9500] text-white flex flex-col items-center justify-center shadow-md ring-2 ring-white/80 dark:ring-black/80">
              <Heart className="w-3.5 h-3.5 fill-white text-white leading-none" />
              <span
                className="text-[12px] font-extrabold leading-none mt-0.5"
                data-testid="your-likes-count"
              >
                {myTotalLikes}
              </span>
            </div>
            {unreadLikes > 0 && (
              <span
                data-testid="unread-likes-badge"
                className="absolute -top-1 -right-1.5 px-1.5 py-0.5 rounded-full bg-[#34C759] text-white text-[9px] font-extrabold shadow"
              >
                +{unreadLikes}
              </span>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-[12.5px] font-bold leading-snug text-[#1D1D1F] dark:text-white">
              {isNe
                ? 'यहाँ हजुरको फोटोमा आएको लाइकहरू हेर्न सकिन्छ'
                : 'See your likes here'}
            </p>
            <p className="text-[11px] text-[#6E6E73] dark:text-[#A1A1A6] truncate mt-0.5">
              {milestoneText ||
                (isNe
                  ? `${myUploadsCount} फोटो • ${myTotalLikes} जम्मा लाइक`
                  : `${myUploadsCount} ${myUploadsCount === 1 ? 'upload' : 'uploads'} • Tap to sort by most loved`)}
            </p>
          </div>
          <Sparkles className="w-4 h-4 text-[#FE2C55] shrink-0" />
        </button>
      )}

      {/* 2. Most Popular Uploads Leaderboard Button */}
      <button
        type="button"
        onClick={onTogglePopular}
        data-testid="most-popular-btn"
        className={`relative overflow-hidden rounded-2xl p-3 text-left transition cursor-pointer flex items-center gap-3 border ${
          myUploadsCount === 0 ? 'sm:col-span-2' : ''
        } ${
          isPopularActive
            ? 'bg-gradient-to-r from-amber-500/20 via-orange-500/15 to-rose-500/15 border-amber-500/60 shadow-sm'
            : 'bg-white dark:bg-[#1C1C1E] border-black/[0.06] dark:border-white/[0.08] hover:border-amber-500/40'
        }`}
      >
        <div
          className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 transition ${
            isPopularActive
              ? 'bg-gradient-to-tr from-amber-500 to-rose-500 text-white shadow-[0_0_16px_rgba(245,158,11,0.5)]'
              : 'bg-amber-500/12 text-amber-600 dark:text-amber-400'
          }`}
        >
          {isPopularActive ? <Crown className="w-5 h-5" /> : <Flame className="w-5 h-5" />}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <p className="text-[13px] font-bold leading-snug text-[#1D1D1F] dark:text-white truncate">
              {isNe ? 'सबैभन्दा लोकप्रिय फोटोहरू' : 'Most Popular Uploads'}
            </p>
            {isPopularActive && (
              <span className="px-1.5 py-0.5 rounded-full bg-amber-500 text-black text-[9px] font-extrabold uppercase shrink-0">
                {isNe ? 'चालु' : 'TOP'}
              </span>
            )}
          </div>
          <p className="text-[11px] text-[#6E6E73] dark:text-[#A1A1A6] truncate mt-0.5">
            {topPhotoHearts > 0
              ? isNe
                ? `शीर्ष फोटोमा ❤️ ${topPhotoHearts} लाइक • टप ३ हेर्नुहोस्`
                : `Top photo has ❤️ ${topPhotoHearts} • Crown the top 3 moments`
              : isNe
                ? 'सबैभन्दा धेरै लाइक पाएका पलहरू हेर्नुहोस्'
                : 'See the wedding moments everyone loves most'}
          </p>
        </div>
      </button>
    </div>
  );
};
