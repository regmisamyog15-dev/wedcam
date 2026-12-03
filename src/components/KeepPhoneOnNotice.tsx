import React, { useEffect, useRef } from 'react';
import { Loader2 } from 'lucide-react';
import { useI18n } from '../lib/i18n';
import { speakVoiceGuide } from '../lib/elderHelper';

const isIos = (): boolean =>
  typeof navigator !== 'undefined' &&
  (/iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

/**
 * iPhone/iPad pause uploads when the screen locks. While photos are still uploading, show a clear
 * "don't lock your phone" notice and speak it aloud (Nepali by default) once per upload batch.
 */
export const KeepPhoneOnNotice: React.FC<{ pendingCount: number; isOnline: boolean }> = ({
  pendingCount,
  isOnline
}) => {
  const { lang } = useI18n();
  const spokenRef = useRef(false);
  const active = pendingCount > 0 && isIos();

  useEffect(() => {
    if (!active) {
      spokenRef.current = false;
      return;
    }
    if (spokenRef.current) return;
    spokenRef.current = true;
    void speakVoiceGuide('ne', undefined, 'keepopen');
  }, [active]);

  if (!active) return null;
  const isNe = lang === 'ne';
  return (
    <div
      className="fixed top-14 inset-x-3 z-40 max-w-[420px] mx-auto pointer-events-none"
      data-testid="keep-phone-on-notice"
      role="status"
    >
      <div className="rounded-2xl bg-[#FF9F0A] text-black px-3.5 py-2.5 shadow-xl flex items-center gap-2.5">
        <Loader2 className="w-4 h-4 animate-spin shrink-0" />
        <p className="text-[13px] font-semibold leading-snug">
          {isNe
            ? `फोटो पठाइँदै छ (${pendingCount}) — सबै नपठाएसम्म फोन बन्द नगर्नुहोस्`
            : `Uploading ${pendingCount} photo${pendingCount === 1 ? '' : 's'} — don’t lock your phone until it finishes${
                isOnline ? '' : ' (waiting for internet)'
              }`}
        </p>
      </div>
    </div>
  );
};
