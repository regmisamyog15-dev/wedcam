import React, { useState, useMemo } from 'react';
import { ChevronDown, Smartphone, CheckCircle2, AlertCircle } from 'lucide-react';
import { GlassCard } from '../design/components';
import { useI18n } from '../lib/i18n';
import { isStandaloneMode } from '../lib/session';
import { AnimatedBrowserCoach } from './AnimatedBrowserCoach';

export type DetectedEnv =
  | 'ios-safari'
  | 'ios-chrome'
  | 'ios-inapp'
  | 'ios-standalone'
  | 'android-chrome'
  | 'android-inapp'
  | 'android-standalone'
  | 'desktop';

export function detectDeviceEnvironment(): {
  env: DetectedEnv;
  osLabel: string;
  browserLabel: string;
  standalone: boolean;
  isInAppWebview: boolean;
} {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const standalone = typeof window !== 'undefined' ? isStandaloneMode() : false;
  const isIOS =
    /iPad|iPhone|iPod/.test(ua) ||
    (typeof navigator !== 'undefined' && navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);
  const isInAppWebview = /FBAN|FBAV|Instagram|WhatsApp|Viber|Line|Messenger/i.test(ua);
  const isCriOS = /CriOS/i.test(ua);
  const isFxiOS = /FxiOS/i.test(ua);

  if (isIOS) {
    if (standalone) {
      return { env: 'ios-standalone', osLabel: 'iPhone / iOS', browserLabel: 'Home Screen App', standalone: true, isInAppWebview: false };
    }
    if (isInAppWebview || isFxiOS) {
      return { env: 'ios-inapp', osLabel: 'iPhone / iOS', browserLabel: isFxiOS ? 'Firefox on iOS' : 'In-App Browser', standalone: false, isInAppWebview: true };
    }
    if (isCriOS) {
      return { env: 'ios-chrome', osLabel: 'iPhone / iOS', browserLabel: 'Chrome on iOS', standalone: false, isInAppWebview: false };
    }
    return { env: 'ios-safari', osLabel: 'iPhone / iOS', browserLabel: 'Safari', standalone: false, isInAppWebview: false };
  }

  if (isAndroid) {
    if (standalone) {
      return { env: 'android-standalone', osLabel: 'Android', browserLabel: 'Home Screen App', standalone: true, isInAppWebview: false };
    }
    if (isInAppWebview) {
      return { env: 'android-inapp', osLabel: 'Android', browserLabel: 'In-App Browser', standalone: false, isInAppWebview: true };
    }
    return { env: 'android-chrome', osLabel: 'Android', browserLabel: 'Chrome', standalone: false, isInAppWebview: false };
  }

  const isSafariMac = /Safari/i.test(ua) && !/Chrome|Chromium/i.test(ua);
  return {
    env: 'desktop',
    osLabel: /Mac/i.test(ua) ? 'macOS' : 'Desktop',
    browserLabel: isSafariMac ? 'Safari' : 'Chrome / Desktop',
    standalone,
    isInAppWebview: false
  };
}

interface FaqItem {
  q: string;
  a: string;
  highlight?: boolean;
}

export const GuestFaqCard: React.FC = () => {
  const { lang } = useI18n();
  const detected = useMemo(() => detectDeviceEnvironment(), []);
  const [overrideEnv, setOverrideEnv] = useState<DetectedEnv | null>(null);
  const activeEnv = overrideEnv || detected.env;
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const items = useMemo((): FaqItem[] => {
    const isNe = lang === 'ne';

    // 1. Top priority device-specific install / browser tip
    const deviceInstallItem: Record<DetectedEnv, FaqItem> = {
      'ios-safari': {
        highlight: true,
        q: isNe
          ? 'तपाईं आइफोन (Safari) मा हुनुहुन्छ — होम स्क्रिनमा क्यामेरा कसरी राख्ने?'
          : 'You’re on iPhone Safari — how do I install this to my Home Screen?',
        a: isNe
          ? '१. पहिले माथि आफ्नो नाम लेख्नुहोस्। २. तलको सफारी बारमा रहेको Share (माथि तीर भएको) बटन थिच्नुहोस्। ३. तल सारेर "Add to Home Screen" र माथि "Add" थिच्नुहोस्।'
          : '1. Type your name above first (so your name links to the icon). 2. Tap the Share button in Safari’s bottom bar. 3. Scroll down, tap "Add to Home Screen", then tap "Add".'
      },
      'ios-chrome': {
        highlight: true,
        q: isNe
          ? 'तपाईं आइफोनको Chrome मा हुनुहुन्छ — होम स्क्रिनमा कसरी राख्ने?'
          : 'You’re on Chrome for iPhone — where is the Add to Home Screen button?',
        a: isNe
          ? '१. आइफोनको Chrome मा माथि दायाँपट्टि एड्रेस बारको छेउमा रहेको Share आइकन थिच्नुहोस्। २. तल सारेर "Add to Home Screen" र "Add" थिच्नुहोस्।'
          : '1. In Chrome on iPhone, tap the Share icon at the TOP-RIGHT corner next to the address bar (not the bottom bar). 2. Scroll down and tap "Add to Home Screen", then tap "Add".'
      },
      'ios-inapp': {
        highlight: true,
        q: isNe
          ? 'तपाईं इन-एप ब्राउजर वा iOS Chrome मा हुनुहुन्छ — सफारीमा कसरी खोल्ने?'
          : 'You’re in an in-app browser on iPhone — why should I switch to Safari?',
        a: isNe
          ? 'आइफोनमा WhatsApp/Instagram वा Chrome बाट होम स्क्रिनमा एप राख्न मिल्दैन। कृपया दायाँ कुनामा थिचेर "Open in Safari" गर्नुहोस् र त्यहाँबाट होम स्क्रिनमा राख्नुहोस्।'
          : 'Apple only allows "Add to Home Screen" and reliable offline camera storage from Safari. Tap the corner menu ("..." or compass icon) and choose "Open in Safari".'
      },
      'ios-standalone': {
        highlight: true,
        q: isNe
          ? 'तपाईंको आइफोन होम स्क्रिन एप तयार छ — फोटो अपलोड कसरी हुन्छ?'
          : 'Your iPhone Home Screen Camera is active — how do uploads work on iOS?',
        a: isNe
          ? 'आइफोनले एप बन्द हुँदा ब्याकग्राउन्डमा अपलोड गर्दैन। फोटो खिच्दा तुरुन्तै फोनमा सेभ हुन्छ र एप खुला हुँदा वा Wi-Fi मा जोडिँदा आफैं अपलोड हुन्छ।'
          : 'iOS pauses background uploads when you lock your phone. Every photo saves instantly offline, and uploads run automatically whenever this app is open on Wi-Fi or cellular.'
      },
      'android-chrome': {
        highlight: true,
        q: isNe
          ? 'तपाईं एन्ड्रोइड (Chrome) मा हुनुहुन्छ — १-ट्यापमा क्यामेरा कसरी इन्स्टल गर्ने?'
          : 'You’re on Android Chrome — how do I install with one tap?',
        a: isNe
          ? 'माथि आफ्नो नाम लेखेर "होम स्क्रिनमा क्यामेरा राख्नुहोस्" बटन थिच्नुहोस्। एन्ड्रोइडमा इन्टरनेट नहुँदा खिचेका फोटोहरू पछि ब्याकग्राउन्डमै आफैं अपलोड हुन्छन्!'
          : 'Enter your name above and tap "Add Wedding Camera to Home Screen". On Android Chrome, Background Sync is supported—so offline photos upload automatically even after you close the app!'
      },
      'android-inapp': {
        highlight: true,
        q: isNe
          ? 'तपाईं इन-एप ब्राउजरमा हुनुहुन्छ — Chrome मा कसरी खोल्ने?'
          : 'You’re inside an in-app browser (WhatsApp/Instagram) — switch to Chrome!',
        a: isNe
          ? 'पूर्ण क्यामेरा गुणस्तर र अफलाइन स्टोरेजको लागि माथि दायाँपट्टि तीन थोप्ला (⋮) मा थिचेर "Open in Chrome" छान्नुहोस्।'
          : 'In-app browsers restrict camera resolution and offline storage. Tap the top-right menu (⋮) and select "Open in Chrome" for one-tap install and Background Sync.'
      },
      'android-standalone': {
        highlight: true,
        q: isNe
          ? 'तपाईंको एन्ड्रोइड होम स्क्रिन क्यामेरा तयार छ!'
          : 'Your Android Home Screen Camera is installed & Background Sync is ready!',
        a: isNe
          ? 'तपाईंले बिना इन्टरनेट जति पनि फोटो खिच्न सक्नुहुन्छ। इन्टरनेट जोडिने बित्तिकै ब्याकग्राउन्डमै फोटो अपलोड हुनेछ।'
          : 'Snap freely even with zero reception. Android Chrome will automatically sync your queued photos in the background as soon as connection returns.'
      },
      desktop: {
        highlight: true,
        q: isNe
          ? 'तपाईं म्याक वा ल्यापटपमा हुनुहुन्छ — फोटो खिच्न के गर्ने?'
          : 'You’re on a Mac or laptop — can I take wedding photos here?',
        a: isNe
          ? 'विवाहको क्यामेरा फोन र ट्याब्लेटको लागि मात्र बनाइएको हो (ल्यापटपबाट फोटो खिच्न मिल्दैन)। फोटो खिच्न यो साइट आफ्नो फोन/ट्याब्लेटमा खोल्नुहोस् वा QR कोड स्क्यान गर्नुहोस्। ल्यापटपबाट डिजिटल फोटो हल (ग्यालरी) हेर्न र HD फोटो डाउनलोड गर्न सक्नुहुन्छ।'
          : 'The wedding camera is exclusively for handheld phones and tablets — laptops and Macs can’t take photos here. Open this site on your phone or tablet (or scan the event QR code) to snap photos. You can still browse and download the digital photo hall from your laptop.'
      }
    };

    const commonItems: FaqItem[] = isNe
      ? [
          {
            q: 'के म फोनको सामान्य क्यामेराले खिचेका HD फोटो पछि अपलोड गर्न सक्छु?',
            a: 'अवश्य! रातिको समयमा (Night Mode / HDR) फोनको सामान्य क्यामेराले फोटो खिच्नुहोस् र पछि Wi-Fi मा "ग्यालरीबाट फोटो छान्नुहोस्" (Folder+ आइकन) बाट सक्कली HD फोटो अपलोड गर्नुहोस्।'
          },
          {
            q: 'अहिले अरू पाहुनाले खिचेका फोटो किन देखिँदैनन्?',
            a: 'जोडीले फोटोहरू छान्दै (Film Developing) गर्दा तपाईंले आफूले खिचेका फोटो मात्र देख्नुहुन्छ। एल्बम प्रकाशित (Publish) भएपछि सबै पाहुनाका फोटोहरू मुख्य ग्यालरीमा देखिनेछन्।'
          },
          {
            q: '"मेरा फोटोहरू" (Face Search) ले मेरो गोपनीयता कसरी सुरक्षित राख्छ?',
            a: 'अनुहार पहिचान तपाईंको अनुमति पछि ब्राउजरभित्रै सुरक्षित रूपमा हुन्छ। तपाईंले जुनसुकै बेला तलको बटन थिचेर आफ्ना फोटो र अनुहार डाटा मेटाउन सक्नुहुन्छ।'
          }
        ]
      : [
          {
            q: 'How do I get the best Night Mode & HDR photo quality on my phone?',
            a: 'Web cameras can’t access Apple/Google’s proprietary multi-frame Night Mode. In dim reception lighting, snap with your phone’s native Camera app, then tap the Folder+ icon ("Add from Photos") to upload the full HD originals over Wi-Fi.'
          },
          {
            q: 'Why can’t I see other guests’ photos while the album says "Film Developing"?',
            a: 'Before the couple publishes the album, you only see your own shots so the couple can curate first. Once published, everyone’s approved photos unlock in the Main Gallery.'
          },
          {
            q: 'Is Face Search ("My Photos") private on my device?',
            a: 'Yes—face matching runs inside your browser after you grant consent, and Family & Friends tags stay strictly on your phone. You can delete your uploads and face data anytime with one tap.'
          }
        ];

    return [deviceInstallItem[activeEnv], ...commonItems];
  }, [activeEnv, lang]);

  return (
    <GlassCard className="space-y-3.5 p-5" data-testid="guest-faq-card">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-[#0071E3]/10 dark:bg-[#0071E3]/20 text-[#0071E3] dark:text-[#2997FF] flex items-center justify-center shrink-0">
            <Smartphone className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-semibold text-[15px] tracking-[-0.01em] text-[#1D1D1F] dark:text-[#F5F5F7]">
                {lang === 'ne' ? 'तपाईंको डिभाइसको लागि जानकारी' : 'Guide for Your Device'}
              </h2>
              <span
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#0071E3]/12 text-[#0071E3] dark:text-[#2997FF]"
                data-testid="detected-device-badge"
              >
                {detected.isInAppWebview ? (
                  <AlertCircle className="w-3 h-3 text-[#FF9500]" />
                ) : (
                  <CheckCircle2 className="w-3 h-3" />
                )}
                {detected.osLabel} • {detected.browserLabel}
              </span>
            </div>
            <p className="text-[12px] text-[#86868B]">
              {lang === 'ne'
                ? 'तपाईंको ब्राउजर अनुसार स्वतः मिलाइएको सहयोग'
                : 'Automatically tailored to your detected browser & OS'}
            </p>
          </div>
        </div>

        {/* Optional pill switcher in case a guest wants to check instructions for their phone while viewing on desktop */}
        <div className="inline-flex flex-wrap p-0.5 rounded-xl bg-black/[0.05] dark:bg-white/[0.08] text-[11px] font-semibold">
          {(
            [
              ['ios-safari', 'iPhone Safari'],
              ['ios-chrome', 'iPhone Chrome'],
              ['android-chrome', 'Android'],
              ['ios-inapp', 'In-App']
            ] as const
          ).map(([envKey, label]) => {
            const selected = activeEnv === envKey;
            return (
              <button
                key={envKey}
                type="button"
                onClick={() => {
                  setOverrideEnv(envKey);
                  setOpenIdx(0);
                }}
                data-testid={`faq-env-${envKey}`}
                className={`px-2.5 py-1 rounded-[10px] transition cursor-pointer ${
                  selected
                    ? 'bg-white dark:bg-[#2C2C2E] text-[#1D1D1F] dark:text-white shadow-2xs'
                    : 'text-[#86868B]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Animated Visual Browser Coach */}
      <AnimatedBrowserCoach env={activeEnv} />

      <div className="divide-y divide-black/[0.06] dark:divide-white/[0.08]">
        {items.map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div key={idx} className="py-2.5">
              <button
                type="button"
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                data-testid={`faq-question-${idx}`}
                className="w-full flex items-center justify-between gap-3 text-left py-1 cursor-pointer select-none"
              >
                <span
                  className={`text-[14px] font-medium leading-snug ${
                    item.highlight
                      ? 'text-[#0071E3] dark:text-[#2997FF] font-semibold'
                      : 'text-[#1D1D1F] dark:text-[#F5F5F7]'
                  }`}
                >
                  {item.q}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-[#86868B] shrink-0 transition-transform duration-200 ${
                    isOpen ? 'rotate-180 text-[#0071E3] dark:text-[#2997FF]' : ''
                  }`}
                />
              </button>
              {isOpen && (
                <p
                  className="text-[13px] text-[#86868B] leading-relaxed mt-1.5 pr-4"
                  data-testid={`faq-answer-${idx}`}
                >
                  {item.a}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </GlassCard>
  );
};
