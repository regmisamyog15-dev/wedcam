import React, { useState } from 'react';
import { ChevronDown, HelpCircle } from 'lucide-react';
import { GlassCard } from '../design/components';
import { useI18n } from '../lib/i18n';

interface FaqItem {
  q: string;
  a: string;
}

const FAQ_DATA: Record<'en' | 'ne', { title: string; subtitle: string; items: FaqItem[] }> = {
  en: {
    title: 'Guest FAQ & Tips',
    subtitle: 'Everything you need to know about our wedding camera',
    items: [
      {
        q: 'Do I need internet or Wi-Fi at the venue to take photos?',
        a: 'No! Once you open or install the Wedding Camera, it works completely offline. Every photo you snap is saved instantly on your phone and uploads automatically when internet returns.'
      },
      {
        q: 'How do I add the camera to my iPhone or Android Home Screen?',
        a: 'On iPhone Safari: tap the Share button at the bottom, scroll down, and tap "Add to Home Screen". On Android Chrome: tap the "Add Wedding Camera to Home Screen" button directly on the welcome card.'
      },
      {
        q: 'Can I upload photos taken with my phone’s normal camera later?',
        a: 'Yes! For the highest Night-Mode and HDR quality, take photos with your phone’s native camera and tap "Add from Photos" (the folder+ icon) when you are back on Wi-Fi at home.'
      },
      {
        q: 'Why can’t I see other guests’ photos right now?',
        a: 'While the wedding album is in "Film Developing" (Collecting) mode, you see only the photos you took. As soon as the couple publishes the album, every guest’s approved photos appear in the Main Gallery.'
      },
      {
        q: 'How does "My Photos" Face Search protect my privacy?',
        a: 'Face matching runs privately inside your browser after you give consent. No biometric data is ever sold or shared outside this wedding album, and you can delete your uploads and face data anytime with one tap.'
      },
      {
        q: 'Why should I keep the screen open while uploading on iPhone?',
        a: 'Apple pauses web uploads a few seconds after an iPhone is locked or switched to another app. Keeping the screen open on Wi-Fi for a moment lets your queued photos and HD originals finish uploading.'
      }
    ]
  },
  ne: {
    title: 'पाहुनाहरूको लागि बारम्बार सोधिने प्रश्नहरू (FAQ)',
    subtitle: 'विवाह क्यामेरा चलाउने सजिलो जानकारी',
    items: [
      {
        q: 'के फोटो खिच्न विवाह स्थलमा इन्टरनेट वा Wi-Fi चाहिन्छ?',
        a: 'चाहिँदैन! यो क्यामेरा अफलाइनमा पनि चल्छ। तपाईंले खिचेका प्रत्येक फोटो फोनमा तुरुन्तै सुरक्षित हुन्छन् र इन्टरनेट आएपछि आफैं अपलोड हुन्छन्।'
      },
      {
        q: 'आइफोन वा एन्ड्रोइडको होम स्क्रिनमा क्यामेरा कसरी राख्ने?',
        a: 'आइफोन (Safari) मा: तलको Share बटन थिच्नुहोस् र "Add to Home Screen" छान्नुहोस्। एन्ड्रोइड (Chrome) मा: सिधै "होम स्क्रिनमा क्यामेरा राख्नुहोस्" बटन थिच्नुहोस्।'
      },
      {
        q: 'के म फोनको सामान्य क्यामेराले खिचेका फोटो पछि अपलोड गर्न सक्छु?',
        a: 'अवश्य! रातिको समयमा वा उच्च गुणस्तर (HDR) को लागि फोनको सामान्य क्यामेराले फोटो खिच्नुहोस् र घरको Wi-Fi मा पुगेपछि "ग्यालरीबाट फोटो छान्नुहोस्" (Folder+ आइकन) बाट एकैचोटि अपलोड गर्नुहोस्।'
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
  }
};

export const GuestFaqCard: React.FC = () => {
  const { lang } = useI18n();
  const content = FAQ_DATA[lang];
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <GlassCard className="space-y-3 p-5" data-testid="guest-faq-card">
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-full bg-[#0071E3]/10 dark:bg-[#0071E3]/20 text-[#0071E3] dark:text-[#2997FF] flex items-center justify-center shrink-0">
          <HelpCircle className="w-4 h-4" />
        </div>
        <div>
          <h2 className="font-semibold text-[16px] tracking-[-0.01em] text-[#1D1D1F] dark:text-[#F5F5F7]">
            {content.title}
          </h2>
          <p className="text-[12px] text-[#86868B]">{content.subtitle}</p>
        </div>
      </div>

      <div className="divide-y divide-black/[0.06] dark:divide-white/[0.08]">
        {content.items.map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div key={idx} className="py-2.5">
              <button
                type="button"
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                data-testid={`faq-question-${idx}`}
                className="w-full flex items-center justify-between gap-3 text-left py-1 cursor-pointer select-none"
              >
                <span className="text-[14px] font-medium text-[#1D1D1F] dark:text-[#F5F5F7] leading-snug">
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
