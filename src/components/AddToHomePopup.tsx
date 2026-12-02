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
  onStartPhotos: () => void;
}> = ({ coupleNames = 'Wedding Camera', onClose, onStartPhotos }) => {
  const { lang } = useI18n();
  const isNe = lang === 'ne';
  const detected = useMemo(() => detectDeviceEnvironment(), []);
  const env = detected.env === 'desktop' ? 'ios-safari' : detected.env;
  const isBottomShare = env === 'ios-safari';

  const steps =
    env === 'android-chrome' || env === 'android-inapp'
      ? isNe
        ? [
            '१. माथि दायाँको तीन थोप्ला (⋮) मेनु थिच्नुहोस्',
            '२. "Install app" वा "Add to Home screen" छान्नुहोस्',
            '३. होम स्क्रिनको क्यामेरा आइकन थिचेर फोटो खिच्नुहोस्!'
          ]
        : [
            '1. Tap the top-right menu (⋮) in Chrome',
            '2. Tap "Install app" or "Add to Home screen"',
            '3. Tap the Camera icon on your Home Screen to click photos!'
          ]
      : env === 'ios-chrome'
        ? isNe
          ? [
              '१. माथि दायाँपट्टिको Share आइकन थिच्नुहोस्',
              '२. तल सारेर "Add to Home Screen" छान्नुहोस्',
              '३. "Add" थिच्नुहोस् — होम स्क्रिनको क्यामेरा आइकन तयार हुन्छ!'
            ]
          : [
              '1. Tap the Share icon at the top-right of Chrome',
              '2. Scroll down and tap "Add to Home Screen"',
              '3. Tap "Add" — then tap that Camera icon anytime to shoot!'
            ]
        : isNe
          ? [
              '१. तल सफारी बारको Share बटन थिच्नुहोस्',
              '२. तल सारेर "Add to Home Screen" छान्नुहोस्',
              '३. "Add" थिच्नुहोस् — अनि होम स्क्रिनको क्यामेरा आइकन थिचेर फोटो खिच्नुहोस्!'
            ]
          : [
              '1. Tap the Share button at the bottom of Safari',
              '2. Scroll down and tap "Add to Home Screen"',
              '3. Tap "Add" — then click that Camera icon anytime to take photos!'
            ];

  return (
    <div
      className="fixed inset-x-0 top-[54px] bottom-0 z-40 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4 pb-16"
      data-testid="ios-install-guide"
    >
      <div className="relative w-full max-w-sm rounded-[26px] bg-white dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.12] p-5 shadow-2xl space-y-4">
        {/* Top Row: Voice Guide + Close */}
        <div className="flex items-center justify-between gap-2">
          <VoiceGuidePill
            topic="addhome"
            labelEn="Listen (Voice Guide)"
            labelNe="नेपालीमा सुन्नुहोस्"
          />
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

        {/* Visual Camera Icon Preview */}
        <div className="flex flex-col items-center text-center space-y-2.5">
          <div className="relative">
            <span className="absolute -inset-2 rounded-[26px] bg-[#0071E3]/25 animate-ping" />
            <img
              src="/icons/icon-512.png?v=2"
              alt="Home Screen Camera Icon"
              className="relative w-16 h-16 rounded-[18px] shadow-lg border border-black/[0.08]"
            />
          </div>
          <div className="space-y-1">
            <h2 className="text-[19px] font-bold tracking-[-0.02em]">
              {isNe ? 'होम स्क्रिनमा क्यामेरा राख्नुहोस्' : 'Add Camera to Home Screen'}
            </h2>
            <p className="text-[12px] text-[#6E6E73] dark:text-[#A1A1A6]">
              {isNe
                ? `राखेपछि यो क्यामेरा आइकन थिचेर ${coupleNames} को विवाहका फोटो सजिलै खिच्न सक्नुहुन्छ।`
                : `Once added, just click this camera icon anytime to snap photos for ${coupleNames}.`}
            </p>
          </div>
        </div>

        {/* Simple 3-Step Visual Instructions */}
        <div className="rounded-2xl bg-[#F5F5F7] dark:bg-[#2C2C2E] p-3.5 space-y-2.5 text-[13px]">
          {steps.map((s, i) => (
            <div key={i} className="flex items-start gap-2.5">
              <div className="w-6 h-6 rounded-full bg-[#0071E3]/15 text-[#0071E3] dark:text-[#2997FF] flex items-center justify-center shrink-0 mt-0.5">
                {i === 0 ? (
                  env.startsWith('android') ? (
                    <MoreVertical className="w-3.5 h-3.5" />
                  ) : (
                    <Share className="w-3.5 h-3.5" />
                  )
                ) : i === 1 ? (
                  <PlusSquare className="w-3.5 h-3.5" />
                ) : (
                  <Camera className="w-3.5 h-3.5" />
                )}
              </div>
              <p className="font-medium leading-snug text-[#1D1D1F] dark:text-[#F5F5F7]">{s}</p>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={onStartPhotos}
          data-testid="continue-camera-btn"
          className="w-full min-h-[46px] rounded-2xl bg-[#0071E3] hover:bg-[#0077ED] text-white text-[14px] font-semibold flex items-center justify-center gap-2 cursor-pointer transition"
        >
          <Camera className="w-4 h-4" />
          <span>{isNe ? 'अहिले नै फोटो खिच्न सुरु गर्नुहोस्' : 'Start Taking Photos Now'}</span>
        </button>
      </div>

      {/* Floating Animated Bouncing Arrow Pointing to Real Browser Toolbar */}
      {isBottomShare ? (
        <div
          className="fixed bottom-3 left-1/2 -translate-x-1/2 z-50 pointer-events-none"
          data-testid="floating-bottom-share-pointer"
        >
          <div className="px-4 py-2 rounded-full bg-[#0071E3] text-white text-[12px] font-bold shadow-2xl flex items-center gap-1.5 animate-bounce">
            <span>{isNe ? 'यहाँ तल Share थिच्नुहोस्' : 'Tap Share right here'}</span>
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
                  ? 'माथि दायाँ Share थिच्नुहोस्'
                  : 'Tap Share up here'
                : isNe
                  ? 'माथि दायाँ (⋮) थिच्नुहोस्'
                  : 'Tap Menu (⋮) up here'}
            </span>
            <ArrowUpRight className="w-4 h-4" />
          </div>
        </div>
      )}
    </div>
  );
};
