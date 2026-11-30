import React from 'react';
import { Share, PlusSquare, Check } from 'lucide-react';
import { GlassCard } from '../design/components';
import { useI18n } from '../lib/i18n';

export const IosInstallGuideCard: React.FC<{ sessionReady: boolean }> = ({ sessionReady }) => {
  const { t } = useI18n();
  return (
    <GlassCard className="space-y-3.5" data-testid="ios-install-guide">
      <div className="flex items-center justify-between">
        <span className="text-[13px] font-semibold text-neutral-500">
          Add to iPhone Home Screen
        </span>
        {sessionReady && (
          <span className="text-[12px] text-emerald-600 dark:text-emerald-400 font-medium">
            Ready
          </span>
        )}
      </div>

      <div className="divide-y divide-black/[0.06] dark:divide-white/[0.08] text-[14px]">
        <div className="py-2.5 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[#007AFF]/10 text-[#007AFF] flex items-center justify-center shrink-0">
            <Share className="w-4 h-4" />
          </div>
          <p className="font-medium">{t('iosStep1')}</p>
        </div>

        <div className="py-2.5 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-black/[0.06] dark:bg-white/[0.1] flex items-center justify-center shrink-0">
            <PlusSquare className="w-4 h-4" />
          </div>
          <p className="font-medium">{t('iosStep2')}</p>
        </div>

        <div className="py-2.5 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
            <Check className="w-4 h-4" />
          </div>
          <p className="font-medium">{t('iosStep3')}</p>
        </div>
      </div>

      <p className="text-[12px] text-neutral-400">
        {t('iosPermNote')}
      </p>
    </GlassCard>
  );
};
