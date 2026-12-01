import React, { useState, useEffect } from 'react';
import { Volume2, Square } from 'lucide-react';
import { useI18n } from '../lib/i18n';
import { VoiceTopic, speakVoiceGuide, stopVoiceGuide } from '../lib/elderHelper';

export const VoiceGuidePill: React.FC<{
  topic: VoiceTopic;
  dark?: boolean;
  labelEn?: string;
  labelNe?: string;
}> = ({ topic, dark = false, labelEn = 'Listen', labelNe = 'सुन्नुहोस्' }) => {
  const { lang } = useI18n();
  const [state, setState] = useState<'idle' | 'loading' | 'playing'>('idle');

  useEffect(() => {
    setState('idle');
    return () => stopVoiceGuide();
  }, [lang, topic]);

  const toggle = async () => {
    if (state !== 'idle') {
      stopVoiceGuide();
      setState('idle');
      return;
    }
    setState('loading');
    const mode = await speakVoiceGuide(lang, () => setState('idle'), topic);
    if (mode === 'unavailable') setState('idle');
    else setState('playing');
  };

  return (
    <button
      type="button"
      onClick={toggle}
      data-testid={`voice-guide-${topic}`}
      className={`min-h-[32px] px-3 rounded-full text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition ${
        state === 'playing'
          ? 'bg-[#0071E3] text-white'
          : dark
            ? 'bg-white/15 hover:bg-white/25 text-white'
            : 'bg-[#0071E3]/12 hover:bg-[#0071E3]/20 text-[#0071E3] dark:text-[#2997FF]'
      }`}
    >
      {state === 'playing' ? (
        <Square className="w-3 h-3 fill-current" />
      ) : (
        <Volume2 className={`w-3.5 h-3.5 ${state === 'loading' ? 'animate-pulse' : ''}`} />
      )}
      <span>
        {state === 'loading'
          ? '...'
          : state === 'playing'
            ? lang === 'ne'
              ? 'रोक्नुहोस्'
              : 'Stop'
            : lang === 'ne'
              ? labelNe
              : labelEn}
      </span>
    </button>
  );
};
