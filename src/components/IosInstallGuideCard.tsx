import React from 'react';
import { Share, PlusSquare, CheckCircle2 } from 'lucide-react';
import { GlassCard } from '../design/components';
import { useI18n } from '../lib/i18n';

export const IosInstallGuideCard: React.FC<{ sessionReady: boolean }> = ({ sessionReady }) => {
  const { t } = useI18n();
  return (
    <GlassCard className="space-y-4 border-[#C97A63]/40" data-testid="ios-install-guide">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-[#C97A63]">
          iPhone / iPad Home Screen Guide
        </span>
        {sessionReady && (
          <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
            ✓ Name linked to icon
          </span>
        )}
      </div>

      <div className="space-y-3 text-sm">
        <div className="flex items-center gap-3.5 p-3 rounded-2xl bg-black/4 dark:bg-white/5">
          <div className="w-10 h-10 rounded-xl bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 animate-bounce">
            <Share className="w-5 h-5" />
          </div>
          <p className="font-medium">{t('iosStep1')}</p>
        </div>

        <div className="flex items-center gap-3.5 p-3 rounded-2xl bg-black/4 dark:bg-white/5">
          <div className="w-10 h-10 rounded-xl bg-[#C97A63]/15 text-[#C97A63] flex items-center justify-center shrink-0">
            <PlusSquare className="w-5 h-5" />
          </div>
          <p className="font-medium">{t('iosStep2')}</p>
        </div>

        <div className="flex items-center gap-3.5 p-3 rounded-2xl bg-black/4 dark:bg-white/5">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <p className="font-medium">{t('iosStep3')}</p>
        </div>
      </div>

      <p className="text-xs text-neutral-500 dark:text-neutral-400 text-center">
        {t('iosPermNote')}
      </p>
    </GlassCard>
  );
};
