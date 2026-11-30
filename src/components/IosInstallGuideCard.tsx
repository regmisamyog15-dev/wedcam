import React, { useMemo } from 'react';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { useI18n } from '../lib/i18n';
import { detectDeviceEnvironment, DetectedEnv } from './GuestFaqCard';
import { AnimatedBrowserCoach } from './AnimatedBrowserCoach';

export const IosInstallGuideCard: React.FC<{
  sessionReady: boolean;
  coupleNames?: string;
  overrideEnv?: DetectedEnv;
}> = ({ sessionReady, coupleNames, overrideEnv }) => {
  const { lang } = useI18n();
  const isNe = lang === 'ne';
  const detected = useMemo(() => detectDeviceEnvironment(), []);
  const env = overrideEnv || (detected.env === 'desktop' ? 'ios-safari' : detected.env);

  // Determine where the physical browser button lives on the screen
  const isBottomBar = env === 'ios-safari';
  const isTopRightBar =
    env === 'ios-chrome' || env === 'android-chrome' || env === 'ios-inapp' || env === 'android-inapp';

  return (
    <div className="space-y-3" data-testid="ios-install-guide">
      <AnimatedBrowserCoach
        env={env}
        coupleNames={coupleNames}
        sessionReady={sessionReady}
      />

      {/* Floating Screen-Edge Pointer Pill pointing directly to the real browser toolbar */}
      {isBottomBar && (
        <div
          className="fixed bottom-3 left-1/2 -translate-x-1/2 z-40 pointer-events-none flex flex-col items-center gap-1"
          data-testid="floating-bottom-share-pointer"
        >
          <div className="px-4 py-2 rounded-full bg-[#0071E3] text-white text-[12px] font-semibold shadow-2xl flex items-center gap-1.5 animate-bounce">
            <span>
              {isNe
                ? 'यहाँ तल सफारीको Share बटन थिच्नुहोस्'
                : 'Tap Safari’s Share button right below'}
            </span>
            <ArrowDown className="w-4 h-4" />
          </div>
        </div>
      )}

      {isTopRightBar && (
        <div
          className="fixed top-14 right-3 z-40 pointer-events-none flex flex-col items-end gap-1"
          data-testid="floating-topright-share-pointer"
        >
          <div className="px-3.5 py-2 rounded-full bg-[#0071E3] text-white text-[12px] font-semibold shadow-2xl flex items-center gap-1.5 animate-bounce">
            <span>
              {env === 'ios-chrome'
                ? isNe
                  ? 'माथि दायाँको Share आइकन थिच्नुहोस्'
                  : 'Tap Chrome’s Share icon up here'
                : isNe
                  ? 'माथि दायाँको (⋮) मेनु थिच्नुहोस्'
                  : 'Tap the browser menu up here'}
            </span>
            <ArrowUpRight className="w-4 h-4" />
          </div>
        </div>
      )}
    </div>
  );
};
