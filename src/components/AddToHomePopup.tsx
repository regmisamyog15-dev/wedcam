import React, { useMemo } from 'react';
import { X, ArrowDown, ArrowUpRight, Share, PlusSquare, MoreVertical, Camera, Download } from 'lucide-react';
import { useI18n } from '../lib/i18n';
import { detectDeviceEnvironment } from './GuestFaqCard';
import { VoiceGuidePill } from './VoiceGuidePill';

export const AddToHomeBanner: React.FC<{
  onOpenPopup: () => void;
  onDismiss: () => void;
}> = ({ onOpenPopup, onDismiss }) => {
  const { lang } = useI18n();
  const isNe = lang === 'ne';

  return (
    <div
      className="fixed bottom-4 inset-x-4 z-30 max-w-[420px] mx-auto"
      data-testid="add-to-home-floating-banner"
    >
      <div className="p-3 rounded-[20px] bg-white/95 dark:bg-[#1C1C1E]/95 backdrop-blur-xl border border-black/[0.08] dark:border-white/[0.12] shadow-2xl flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="relative shrink-0">
            <img
              src="/icons/icon-192.png?v=2"
              alt="Camera App Icon"
              className="w-10 h-10 rounded-xl shadow-xs"
            />
            <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-[#0071E3] animate-ping opacity-75" />
            <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-[#0071E3] border-2 border-white dark:border-[#1C1C1E]" />
          </div>
          <div className="min-w-0">
            <p className="text-[13px] font-bold truncate">
              {isNe ? 'होम स्क्रिनमा क्यामेरा राख्नुहोस्' : 'Add Camera to Home Screen'}
            </p>
            <p className="text-[11px] text-[#6E6E73] dark:text-[#A1A1A6] truncate">
              {isNe ? 'आइकन थिचेर सजिलै फोटो खिच्नुहोस्' : 'Tap the icon anytime to click photos'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <VoiceGuidePill topic="addhome" labelEn="" labelNe="" />
          <button
            type="button"
            onClick={onOpenPopup}
            data-testid="floating-banner-add-btn"
            className="min-h-[34px] px-3 rounded-full bg-[#0071E3] text-white text-[12px] font-semibold flex items-center gap-1 cursor-pointer active:scale-95 transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isNe ? 'राख्नुहोस्' : 'Add'}</span>
          </button>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss Add to Home prompt"
            className="w-7 h-7 rounded-full hover:bg-black/[0.06] dark:hover:bg-white/[0.1] flex items-center justify-center text-[#86868B] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export const AddToHomePopup: React.FC<{
  coupleNames?: string;
  onClose: () => void;
  onStartPhotos?: () => void;
  fullScreenBackdrop?: boolean;
}> = ({ coupleNames = 'WedCam', onClose, onStartPhotos, fullScreenBackdrop = false }) => {
  const { lang } = useI18n();
  const isNe = lang === 'ne';
  const detected = useMemo(() => detectDeviceEnvironment(), []);
  const env = detected.env === 'desktop' ? 'ios-safari' : detected.env;
  const isBottomShare = env === 'ios-safari';

  const steps =
    env === 'android-chrome' || env === 'android-inapp'
      ? isNe
        ? ['माथिको मेनु (⋮) थिच्नुहोस्', '"Add to Home screen" छान्नुहोस्']
        : ['Tap menu (⋮) above', 'Tap "Add to Home screen"']
      : env === 'ios-chrome'
        ? isNe
          ? ['माथि दायाँ Share थिच्नुहोस्', '"Add to Home Screen" छान्नुहोस्']
          : ['Tap Share at top-right', 'Tap "Add to Home Screen"']
        : isNe
          ? ['तल Safari को Share थिच्नुहोस्', '"Add to Home Screen" छान्नुहोस्']
          : ['Tap Share below in Safari', 'Tap "Add to Home Screen"'];

  return (
    <div
      className={`fixed inset-x-0 bottom-0 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4 pb-16 ${
        fullScreenBackdrop ? 'top-0 z-50' : 'top-[54px] z-40'
      }`}
      data-testid="ios-install-guide"
    >
      <div className="relative w-full max-w-[336px] rounded-[26px] bg-white dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.12] p-5 shadow-2xl space-y-4">
        {/* Top Row: Voice + Close */}
        <div className="flex items-center justify-between gap-2">
          <VoiceGuidePill topic="addhome" labelEn="Listen" labelNe="सुन्नुहोस्" />
          <button
            type="button"
            onClick={onClose}
            data-testid="close-addhome-popup-btn"
            aria-label="Close"
            className="w-8 h-8 rounded-full bg-black/[0.06] dark:bg-white/[0.1] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Crisp Icon + Short Heading */}
        <div className="flex flex-col items-center text-center space-y-2">
          <img
            src="/icons/icon-192.png?v=2"
            alt="Home Screen Camera Icon"
            className="w-16 h-16 rounded-[18px] shadow-md border border-black/[0.08]"
          />
          <h2 className="text-[18px] font-bold tracking-[-0.02em]">
            {isNe ? 'होम स्क्रिनमा राख्नुहोस्' : 'Add to Home Screen'}
          </h2>
          <p className="text-[12px] text-[#6E6E73] dark:text-[#A1A1A6] truncate max-w-full">
            {coupleNames}
          </p>
        </div>

        {/* Ultra-Clean 2-Step Visual Guide */}
        <div className="rounded-2xl bg-[#F5F5F7] dark:bg-[#2C2C2E] p-3.5 space-y-2.5 text-[13.5px]">
          {steps.map((s, i) => (
            <div key={i} className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-full bg-[#0071E3]/15 text-[#0071E3] dark:text-[#2997FF] flex items-center justify-center shrink-0">
                {i === 0 ? (
                  env.startsWith('android') ? (
                    <MoreVertical className="w-4 h-4" />
                  ) : (
                    <Share className="w-4 h-4" />
                  )
                ) : (
                  <PlusSquare className="w-4 h-4" />
                )}
              </div>
              <p className="font-semibold leading-snug text-[#1D1D1F] dark:text-[#F5F5F7]">
                {i + 1}. {s}
              </p>
            </div>
          ))}
          {isBottomShare && (
            <div className="pt-1 border-t border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between text-[11px] text-[#6E6E73] dark:text-[#A1A1A6]">
              <span>{isNe ? '"Open as Web App" अन राख्नुहोस्' : 'Keep "Open as Web App" ON'}</span>
              <span className="px-1.5 py-0.5 rounded-full bg-[#34C759]/15 text-[#248A3D] dark:text-[#30D158] font-bold text-[10px]">
                ON
              </span>
            </div>
          )}
        </div>

        {onStartPhotos ? (
          <button
            type="button"
            onClick={onStartPhotos}
            data-testid="continue-camera-btn"
            className="w-full min-h-[46px] rounded-2xl bg-[#0071E3] hover:bg-[#0077ED] text-white text-[14px] font-semibold flex items-center justify-center gap-2 cursor-pointer transition"
          >
            <Camera className="w-4 h-4" />
            <span>{isNe ? 'क्यामेरा खोल्नुहोस्' : 'Open Camera'}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onClose}
            data-testid="addhome-done-btn"
            className="w-full min-h-[44px] rounded-2xl bg-[#0071E3] hover:bg-[#0077ED] text-white text-[14px] font-semibold cursor-pointer transition"
          >
            {isNe ? 'ठिक छ' : 'Got it'}
          </button>
        )}
      </div>

      {/* Floating Animated Bouncing Arrow Pointing to Real Browser Toolbar */}
      {isBottomShare ? (
        <div
          className="fixed bottom-3 left-1/2 -translate-x-1/2 z-50 pointer-events-none"
          data-testid="floating-bottom-share-pointer"
        >
          <div className="px-4 py-2 rounded-full bg-[#0071E3] text-white text-[12px] font-bold shadow-2xl flex items-center gap-1.5 animate-bounce">
            <span>{isNe ? 'तल Share थिच्नुहोस्' : 'Tap Share below'}</span>
            <ArrowDown className="w-4 h-4" />
          </div>
        </div>
      ) : (
        <div
          className="fixed top-4 right-4 z-50 pointer-events-none"
          data-testid="floating-topright-share-pointer"
        >
          <div className="px-3.5 py-2 rounded-full bg-[#0071E3] text-white text-[12px] font-bold shadow-2xl flex items-center gap-1.5 animate-bounce">
            <span>
              {env === 'ios-chrome'
                ? isNe
                  ? 'माथि Share थिच्नुहोस्'
                  : 'Tap Share above'
                : isNe
                  ? 'माथि (⋮) थिच्नुहोस्'
                  : 'Tap Menu (⋮)'}
            </span>
            <ArrowUpRight className="w-4 h-4" />
          </div>
        </div>
      )}
    </div>
  );
};
