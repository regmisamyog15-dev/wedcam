import React, { useState, useEffect } from 'react';
import { Share, PlusSquare, MoreVertical, Compass, Check } from 'lucide-react';
import { GlassCard } from '../design/components';
import { useI18n } from '../lib/i18n';
import { DetectedEnv } from './GuestFaqCard';
import { VoiceGuidePill } from './VoiceGuidePill';

export const AnimatedBrowserCoach: React.FC<{
  env: DetectedEnv;
  coupleNames?: string;
  sessionReady?: boolean;
}> = ({ env, coupleNames = 'Wedding Camera', sessionReady = false }) => {
  const { lang } = useI18n();
  const isNe = lang === 'ne';
  const [step, setStep] = useState(0);

  // Cycle through steps 0 -> 1 -> 2 every 2.4 seconds
  useEffect(() => {
    const timer = window.setInterval(() => {
      setStep((s) => (s + 1) % 3);
    }, 2400);
    return () => clearInterval(timer);
  }, [env]);

  const shortTitle = coupleNames.slice(0, 12) || 'WedCam';

  const stepDescriptions: Record<DetectedEnv, [string, string, string]> = {
    'ios-safari': isNe
      ? [
          '१. तलको सफारी बारमा रहेको Share आइकन थिच्नुहोस्',
          '२. मेनुमा तल सारेर "Add to Home Screen" थिच्नुहोस्',
          '३. माथि दायाँपट्टि "Add" थिच्नुहोस् — होम स्क्रिनमा क्यामेरा आउँछ!'
        ]
      : [
          '1. Tap the Share button in Safari’s bottom bar',
          '2. Scroll the sheet and tap "Add to Home Screen"',
          '3. Tap "Add" in the top-right corner to finish!'
        ],
    'ios-chrome': isNe
      ? [
          '१. आइफोनको Chrome मा माथि दायाँपट्टि रहेको Share आइकन थिच्नुहोस्',
          '२. तल सारेर "Add to Home Screen" छान्नुहोस्',
          '३. माथि दायाँपट्टि "Add" थिचेर होम स्क्रिनमा राख्नुहोस्!'
        ]
      : [
          '1. In Chrome on iPhone, tap the Share icon at the top-right address bar',
          '2. Scroll down the share sheet and tap "Add to Home Screen"',
          '3. Tap "Add" in the top-right corner to place the icon!'
        ],
    'ios-inapp': isNe
      ? [
          '१. तल वा माथि दायाँपट्टि रहेको "..." वा Safari कम्पास आइकन थिच्नुहोस्',
          '२. "Open in Safari" वा "Open in System Browser" छान्नुहोस्',
          '३. सफारीमा खुलेपछि Share → "Add to Home Screen" गर्नुहोस्'
        ]
      : [
          '1. Tap the "..." or compass icon in the corner of this in-app browser',
          '2. Tap "Open in Safari" (Apple blocks installs inside WhatsApp/Instagram)',
          '3. Once in Safari, tap Share → "Add to Home Screen"'
        ],
    'ios-standalone': [
      '1. Installed on iPhone Home Screen!',
      '2. Tap the shutter anytime—even offline',
      '3. Keep screen open on Wi-Fi to finish HD uploads'
    ],
    'android-chrome': isNe
      ? [
          '१. माथिको "होम स्क्रिनमा राख्नुहोस्" बटन वा दायाँको (⋮) मेनु थिच्नुहोस्',
          '२. "Install app" वा "Add to Home screen" छान्नुहोस्',
          '३. "Install" थिच्नुहोस् — अफलाइन र ब्याकग्राउन्ड अपलोड तयार हुन्छ!'
        ]
      : [
          '1. Tap the Install button above OR tap Chrome’s top-right (⋮) menu',
          '2. Tap "Install app" or "Add to Home screen"',
          '3. Tap "Install" — your offline camera with Background Sync is ready!'
        ],
    'android-inapp': isNe
      ? [
          '१. माथि दायाँ कुनामा रहेको तीन थोप्ला (⋮) मेनु थिच्नुहोस्',
          '२. "Open in Chrome" छान्नुहोस्',
          '३. Chrome मा खुलेपछि १-ट्यापमा क्यामेरा इन्स्टल गर्नुहोस्'
        ]
      : [
          '1. Tap the top-right three-dots (⋮) menu in this in-app browser',
          '2. Tap "Open in Chrome"',
          '3. In Chrome, tap "Add Wedding Camera to Home Screen"'
        ],
    'android-standalone': [
      '1. Installed on Android Home Screen!',
      '2. Snap photos offline all night',
      '3. Background Sync uploads automatically'
    ],
    desktop: isNe
      ? [
          '१. फोटो खिच्न फोन वा ट्याब्लेट मात्र प्रयोग गर्नुहोस् — ल्यापटपमा क्यामेरा बन्द छ',
          '२. फोनको क्यामेराले विवाहको QR कोड स्क्यान गरी डिजिटल फोटो हलमा प्रवेश गर्नुहोस्',
          '३. ल्यापटपबाट पूरा एल्बम हेर्न र HD फोटो डाउनलोड गर्न सक्नुहुन्छ'
        ]
      : [
          '1. Taking photos is for phones & tablets only — laptops can’t click pictures',
          '2. Scan the wedding QR code with your phone or tablet to enter the digital photo hall',
          '3. Use your laptop to browse the shared album or download HD originals'
        ]
  };

  const currentCaptions = stepDescriptions[env] || stepDescriptions['ios-safari'];

  return (
    <GlassCard className="space-y-4 p-5 overflow-hidden" data-testid="animated-browser-coach">
      <div className="flex items-center justify-between gap-2">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#0071E3] dark:text-[#2997FF]">
            {isNe ? 'एनिमेटेड गाइड — कहाँ थिच्ने हेर्नुहोस्' : 'Animated Visual Guide — Where to Tap'}
          </span>
          <h3 className="text-[15px] font-bold tracking-[-0.01em] mt-0.5">
            {currentCaptions[step]}
          </h3>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <VoiceGuidePill topic="install" />
          {sessionReady && (
            <span className="px-2.5 py-1 rounded-full bg-[#34C759]/15 text-[#248A3D] dark:text-[#30D158] text-[11px] font-semibold">
              ✓ Name Linked
            </span>
          )}
        </div>
      </div>

      {/* Interactive Phone Screen Mockup */}
      <div className="relative mx-auto w-full max-w-[300px] h-[230px] rounded-[24px] bg-[#141416] border-2 border-white/15 shadow-inner overflow-hidden flex flex-col justify-between p-3 text-white select-none">
        {/* Top Browser Bar (Chrome iOS, Android Chrome, In-App, or Desktop) */}
        <div className="relative z-10 flex items-center justify-between px-3 py-2 rounded-xl bg-white/10 backdrop-blur-md text-[11px]">
          <span className="font-mono text-white/70 truncate">wedding.camera/e/...</span>

          {/* Top-Right Target Highlight for iOS Chrome Share, Android ⋮, or In-App ... */}
          {env === 'ios-chrome' && (
            <div className="relative flex items-center justify-center">
              {step === 0 && (
                <span className="absolute -inset-2 rounded-full bg-[#0071E3] animate-ping opacity-75" />
              )}
              <div
                className={`relative w-7 h-7 rounded-lg flex items-center justify-center ${
                  step === 0 ? 'bg-[#0071E3] text-white scale-110' : 'bg-white/15 text-white/80'
                } transition-all`}
              >
                <Share className="w-3.5 h-3.5" />
              </div>
            </div>
          )}

          {(env === 'android-chrome' || env === 'android-inapp') && (
            <div className="relative flex items-center justify-center">
              {step === 0 && (
                <span className="absolute -inset-2 rounded-full bg-[#34C759] animate-ping opacity-75" />
              )}
              <div
                className={`relative w-7 h-7 rounded-lg flex items-center justify-center ${
                  step === 0 ? 'bg-[#34C759] text-black scale-110' : 'bg-white/15 text-white/80'
                } transition-all`}
              >
                <MoreVertical className="w-3.5 h-3.5" />
              </div>
            </div>
          )}

          {env === 'ios-inapp' && (
            <div className="relative flex items-center justify-center">
              {step === 0 && (
                <span className="absolute -inset-2 rounded-full bg-[#FF9500] animate-ping opacity-75" />
              )}
              <div
                className={`relative w-7 h-7 rounded-lg flex items-center justify-center ${
                  step === 0 ? 'bg-[#FF9500] text-black scale-110' : 'bg-white/15 text-white/80'
                } transition-all`}
              >
                <Compass className="w-3.5 h-3.5" />
              </div>
            </div>
          )}
        </div>

        {/* Center Animated Stage (Step 1: Tap bar, Step 2: Sheet menu row, Step 3: Home Screen Icon) */}
        <div className="relative flex-1 flex items-center justify-center my-1.5">
          {step === 0 && (
            <div className="text-center space-y-1.5 animate-fade-in">
              <div className="w-11 h-11 mx-auto rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center">
                <img src="/icons/icon-192.png" alt="Icon" className="w-8 h-8 rounded-lg" />
              </div>
              <p className="text-[12px] font-semibold text-white/90">
                {env === 'ios-safari'
                  ? 'Look at Safari’s bottom bar ↓'
                  : env === 'ios-chrome'
                    ? 'Look at Chrome’s top-right Share icon ↗'
                    : env === 'android-chrome'
                      ? 'Tap Install or top-right (⋮) menu ↗'
                      : 'Follow the highlighted pulsing button'}
              </p>
            </div>
          )}

          {step === 1 && (
            <div className="w-full rounded-2xl bg-[#2C2C2E] border border-white/15 p-2.5 space-y-1.5 shadow-xl">
              <div className="text-[10px] text-white/50 px-1">
                {env.includes('inapp') ? 'Browser Menu' : 'System Share Sheet'}
              </div>
              <div className="relative flex items-center justify-between px-3 py-2 rounded-xl bg-[#0071E3] text-white text-[12px] font-semibold shadow-md">
                <span className="flex items-center gap-2">
                  {env.includes('inapp') ? (
                    <Compass className="w-4 h-4" />
                  ) : (
                    <PlusSquare className="w-4 h-4" />
                  )}
                  {env === 'ios-inapp'
                    ? 'Open in Safari'
                    : env === 'android-inapp'
                      ? 'Open in Chrome'
                      : env === 'android-chrome'
                        ? 'Install app / Add to Home screen'
                        : 'Add to Home Screen'}
                </span>
                <span className="w-3 h-3 rounded-full bg-white animate-ping" />
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="w-full rounded-2xl bg-[#2C2C2E] border border-white/15 p-3 flex items-center justify-between shadow-xl">
              <div className="flex items-center gap-2.5">
                <img src="/icons/icon-192.png" alt="App Icon" className="w-10 h-10 rounded-xl shadow-md" />
                <div>
                  <p className="text-[12px] font-bold">{shortTitle}</p>
                  <p className="text-[10px] text-emerald-400 flex items-center gap-1">
                    <Check className="w-3 h-3" /> Added to Home Screen
                  </p>
                </div>
              </div>
              <span className="px-3 py-1.5 rounded-xl bg-[#0071E3] text-white text-[12px] font-bold animate-pulse">
                {env.startsWith('android') ? 'Install' : 'Add'}
              </span>
            </div>
          )}
        </div>

        {/* Bottom Safari Toolbar (for iOS Safari) */}
        <div className="relative z-10 flex items-center justify-around px-3 py-1.5 rounded-xl bg-white/10 backdrop-blur-md">
          <span className="text-white/40 text-xs">‹</span>
          <span className="text-white/40 text-xs">›</span>
          <div className="relative flex items-center justify-center">
            {env === 'ios-safari' && step === 0 && (
              <span className="absolute -inset-2.5 rounded-full bg-[#0071E3] animate-ping opacity-80" />
            )}
            <div
              className={`relative px-2.5 py-1 rounded-lg flex items-center gap-1 text-[11px] font-semibold transition-all ${
                env === 'ios-safari' && step === 0
                  ? 'bg-[#0071E3] text-white scale-110 shadow-lg'
                  : 'text-white/70'
              }`}
            >
              <Share className="w-3.5 h-3.5" />
              <span>Share</span>
            </div>
          </div>
          <span className="text-white/40 text-xs">▢</span>
        </div>
      </div>

      {/* Step Selector Dots */}
      <div className="flex items-center justify-center gap-2 pt-1">
        {[0, 1, 2].map((idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => setStep(idx)}
            data-testid={`coach-step-btn-${idx}`}
            className={`h-2 rounded-full transition-all cursor-pointer ${
              step === idx ? 'w-7 bg-[#0071E3]' : 'w-2 bg-black/15 dark:bg-white/20'
            }`}
            aria-label={`Step ${idx + 1}`}
          />
        ))}
      </div>
    </GlassCard>
  );
};
