import React from 'react';
import { WifiOff, ScanFace, Tv, HeartHandshake } from 'lucide-react';
import { GlassCard } from '../design/components';
import { useI18n } from '../lib/i18n';

export const HostPitchDeckCard: React.FC = () => {
  const { lang } = useI18n();
  const isNe = lang === 'ne';

  const pillars = isNe
    ? [
        {
          icon: WifiOff,
          color: 'text-[#0071E3] bg-[#0071E3]/12',
          title: '१००% अफलाइन क्यामेरा (<150ms)',
          body: 'पार्टी प्यालेसको कमजोर Wi-Fi मा पनि फोटो तुरुन्तै खिचिन्छ र फोनमा सुरक्षित रहन्छ।'
        },
        {
          icon: HeartHandshake,
          color: 'text-[#34C759] bg-[#34C759]/12',
          title: 'आन्टी र हजुरआमाको लागि १-ट्याप मोड',
          body: 'कुनै पासवर्ड वा टाइपिङ चाहिँदैन—आवाज गाइड र १-ट्याप आशीर्वादले सबैलाई समेट्छ।'
        },
        {
          icon: ScanFace,
          color: 'text-[#AF52DE] bg-[#AF52DE]/12',
          title: 'सेल्फीबाट आफ्नै फोटो खोज्नुहोस्',
          body: 'हजारौं फोटोमध्ये पाहुनाले १ सेकेन्डमा आफ्नो र परिवारको फोटो भेटाउँछन्।'
        },
        {
          icon: Tv,
          color: 'text-[#FF9500] bg-[#FF9500]/12',
          title: 'लाइभ हल प्रोजेक्टर र ४-फोटो स्ट्रिप',
          body: 'पाहुनाले खिचेका फोटो हलको ठूलो स्क्रिनमा लाइभ देखाउनुहोस् र १-क्लिकमा HD ZIP डाउनलोड गर्नुहोस्।'
        }
      ]
    : [
        {
          icon: WifiOff,
          color: 'text-[#0071E3] bg-[#0071E3]/12',
          title: 'Works in Zero-Wi-Fi Banquet Halls',
          body: 'Under 150ms shutter saves straight to the phone first, then syncs Tier-1 & HD originals automatically.'
        },
        {
          icon: HeartHandshake,
          color: 'text-[#34C759] bg-[#34C759]/12',
          title: 'Auntie & Elder Friendly (Zero Typing)',
          body: 'No App Store login, no passwords, 1-tap family badges, spoken voice guide, and 1-tap gallery upload.'
        },
        {
          icon: ScanFace,
          color: 'text-[#AF52DE] bg-[#AF52DE]/12',
          title: 'Private On-Device AI Face Search',
          body: 'Guests snap one selfie to find every photo of themselves, Mom, and Dad across thousands of shots.'
        },
        {
          icon: Tv,
          color: 'text-[#FF9500] bg-[#FF9500]/12',
          title: 'Live Projector Wall & 4-Shot Booth',
          body: 'Beam guest photos onto the reception screen in real time, auto-reject blurry shots, and export HD ZIPs.'
        }
      ];

  return (
    <GlassCard className="space-y-4 p-5" data-testid="host-pitch-card">
      <div className="flex items-center justify-between">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#0071E3] dark:text-[#2997FF]">
            {isNe ? 'किन यो प्लेटफर्म विशेष छ?' : 'Why Couples & Planners Choose Us'}
          </span>
          <h2 className="text-[17px] font-bold tracking-[-0.015em] mt-0.5">
            {isNe
              ? 'फोटोग्राफरले छुटाएका प्रत्येक रमाइला पलहरू संकलन गर्नुहोस्'
              : 'Capture the 1,000 Candid Moments Your Photographer Misses'}
          </h2>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {pillars.map((p, idx) => {
          const Icon = p.icon;
          return (
            <div
              key={idx}
              className="p-3.5 rounded-[16px] bg-[#F5F5F7] dark:bg-[#2C2C2E] border border-black/[0.04] dark:border-white/[0.06] space-y-1.5"
            >
              <div className="flex items-center gap-2">
                <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${p.color}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <h3 className="text-[13px] font-bold leading-snug">{p.title}</h3>
              </div>
              <p className="text-[12px] text-[#86868B] leading-relaxed">{p.body}</p>
            </div>
          );
        })}
      </div>
    </GlassCard>
  );
};
