import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { GlassCard } from '../design/components';
import { useI18n } from '../lib/i18n';

export const HostPitchDeckCard: React.FC = () => {
  const { lang } = useI18n();
  const isNe = lang === 'ne';

  const metrics = isNe
    ? [
        { value: '०', label: 'एप वा लगइन' },
        { value: 'अफलाइन', label: 'बिना वाइफाइ चल्छ' },
        { value: 'HD', label: 'सक्कली गुणस्तर' }
      ]
    : [
        { value: '0', label: 'Apps or logins' },
        { value: 'Offline', label: 'Works anywhere' },
        { value: 'Full HD', label: 'Original quality' }
      ];

  const rows = isNe
    ? [
        { title: 'स्क्यान र क्लिक', desc: 'हजुरआमादेखि साथीभाइसम्म, एक ट्यापमा सहभागी।' },
        { title: 'निजी र सुरक्षित', desc: 'तपाईंले छानिसकेपछि मात्र एल्बम सबैका लागि खुल्छ।' },
        { title: 'एक सेल्फी, सबै फोटो', desc: 'पाहुनाले आफ्नो सबै तस्बिर एकैछिनमा भेटाउँछन्।' },
        { title: 'हलको ठूलो स्क्रिनमा लाइभ', desc: 'रिसेप्सनका रमाइला पल तुरुन्तै प्रोजेक्टरमा।' }
      ]
    : [
        { title: 'Scan & shoot', desc: 'No downloads. Even grandparents join in one tap.' },
        { title: 'Curated by you', desc: 'Photos stay private until you publish the album.' },
        { title: 'One selfie, every photo', desc: 'Guests find every shot they appear in, privately.' },
        { title: 'Live in the hall', desc: 'Project candid moments on the reception screen.' }
      ];

  return (
    <GlassCard className="p-6 space-y-6" data-testid="host-pitch-card">
      {/* Quiet Editorial Hero */}
      <div className="space-y-2">
        <h2 className="text-[22px] font-bold tracking-[-0.025em] leading-[1.15]">
          {isNe ? 'एउटा QR। हरेक पाहुनाको नजर।' : 'One QR. Every perspective.'}
        </h2>
        <p className="text-[13px] text-[#6E6E73] dark:text-[#98989D] leading-relaxed">
          {isNe
            ? 'औपचारिक तस्बिर फोटोग्राफरको, अनि हरेक टेबलको हाँसो र अपनत्व तपाईंका पाहुनाको।'
            : 'The portraits belong to your photographer. The laughter at every table belongs to your guests.'}
        </p>
      </div>

      {/* Minimal 3-Column Stat Strip */}
      <div className="grid grid-cols-3 divide-x divide-black/[0.08] dark:divide-white/[0.1] py-3 rounded-2xl bg-[#F5F5F7] dark:bg-[#2C2C2E]/70 text-center">
        {metrics.map((m, i) => (
          <div key={i} className="px-2">
            <p className="text-[17px] font-bold tracking-[-0.02em]">{m.value}</p>
            <p className="text-[11px] text-[#86868B] mt-0.5">{m.label}</p>
          </div>
        ))}
      </div>

      {/* Hairline Editorial Feature List */}
      <div className="divide-y divide-black/[0.06] dark:divide-white/[0.08]">
        {rows.map((r, i) => (
          <div key={i} className="py-2.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-0.5 sm:gap-4">
            <span className="text-[13px] font-semibold tracking-[-0.01em] shrink-0">{r.title}</span>
            <span className="text-[12px] text-[#6E6E73] dark:text-[#98989D] sm:text-right">{r.desc}</span>
          </div>
        ))}
      </div>

      {/* Clear CTA to full /why showcase */}
      <div className="pt-1">
        <Link
          to="/why"
          data-testid="pitch-why-link"
          className="min-h-[42px] w-full px-4 rounded-[14px] bg-[#0071E3] hover:bg-[#0077ED] text-white text-[13px] font-semibold flex items-center justify-center gap-1.5 shadow-[0_1px_3px_rgba(0,113,227,0.3)] transition no-underline"
        >
          <span>{isNe ? 'किन WedCam? पूर्ण टुर हेर्नुहोस्' : 'Why WedCam'}</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </GlassCard>
  );
};
