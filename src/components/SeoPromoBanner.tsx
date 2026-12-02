import React from 'react';
import { Link } from 'react-router-dom';
import { MessageCircle, PlayCircle, Sparkles } from 'lucide-react';
import { useI18n } from '../lib/i18n';
import { WHATSAPP_NUMBER, getWhatsAppUrl } from '../lib/conciergeData';

interface SeoPromoBannerProps {
  variant?: 'party-palace' | 'district' | 'photographer';
  locationLabel?: string;
}

export const SeoPromoBanner: React.FC<SeoPromoBannerProps> = ({
  variant = 'party-palace',
  locationLabel
}) => {
  const { lang } = useI18n();
  const isNe = lang === 'ne';

  const headline = (() => {
    if (variant === 'photographer') {
      return isNe
        ? `फोटोग्राफर बुक गर्दै हुनुहुन्छ? WedCam सँगै हरेक पाहुनाको क्यान्डिड पल सँगाल्नुहोस्!`
        : `Booking a wedding photographer${locationLabel ? ` in ${locationLabel}` : ''}? Capture 1,000+ candid guest photos with WedCam's instant QR camera!`;
    }
    if (variant === 'district' && locationLabel) {
      return isNe
        ? `${locationLabel} मा पार्टी प्यालेस बुक गर्नुभयो? WedCam को QR क्यामेराबाट १,०००+ पाहुनाका फोटो सँगाल्नुहोस्!`
        : `Booked your party palace in ${locationLabel}? Capture 1,000+ candid guest photos with WedCam's instant QR camera!`;
    }
    return isNe
      ? 'पार्टी प्यालेस बुक गर्नुभयो? WedCam को इन्स्ट्यान्ट QR क्यामेराबाट १,०००+ पाहुनाका रमाइला फोटो सँगाल्नुहोस्!'
      : "Booked your party palace? Capture 1,000+ candid guest photos with WedCam's instant QR camera";
  })();

  const subcopy = isNe
    ? `परिवार, ज्येष्ठ र हरेक उमेरका पाहुनाको लागि कुनै एप डाउनलोड वा लगइन चाहिँदैन — अफलाइन पार्टी प्यालेसमा पनि चल्छ। आजै ह्वाट्सएपमा बुक गर्नुहोस्: ${WHATSAPP_NUMBER}`
    : `Zero app download or login for guests of every generation — works even in offline banquet halls, with live projector wall & private AI face search. Book on WhatsApp: ${WHATSAPP_NUMBER}`;

  const waCustom = locationLabel
    ? `Namaste WedCam! We are planning our wedding in ${locationLabel} and would love to book WedCam's instant QR wedding camera.`
    : "Namaste WedCam! We're booking our party palace and would love to add WedCam's instant QR wedding camera for our guests.";

  return (
    <aside
      data-testid="seo-wedcam-promo-banner"
      aria-label="WedCam QR Wedding Camera Promotion"
      className="relative overflow-hidden rounded-[22px] bg-[#1D1D1F] dark:bg-[#141418] text-white border border-[#C97A63]/35 shadow-[0_14px_38px_-12px_rgba(0,0,0,0.35)] p-5 sm:p-6"
    >
      <div
        className="pointer-events-none absolute -right-12 -top-12 w-48 h-48 rounded-full opacity-25"
        style={{ background: 'radial-gradient(circle, #C97A63 0%, transparent 70%)' }}
      />
      <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#C97A63]/20 text-[#F4B49F] text-[11px] font-semibold tracking-[0.02em]">
            <Sparkles className="w-3 h-3" />
            <span>{isNe ? 'WedCam नेपाल · निजी QR विवाह क्यामेरा' : 'WedCam Nepal · Instant QR Wedding Camera'}</span>
          </span>
          <h2 className="text-[17px] sm:text-[20px] font-bold leading-snug tracking-[-0.02em]">
            {headline}
          </h2>
          <p className="text-[13px] text-white/75 leading-relaxed">{subcopy}</p>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
          <a
            href={getWhatsAppUrl(waCustom, lang)}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="seo-promo-whatsapp-btn"
            className="min-h-[42px] px-4 rounded-full bg-[#25D366] hover:bg-[#1FB858] text-white text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 shadow-[0_2px_10px_rgba(37,211,102,0.35)] transition active:scale-[0.98] no-underline whitespace-nowrap"
          >
            <MessageCircle className="w-4 h-4 shrink-0" />
            <span>WhatsApp {WHATSAPP_NUMBER}</span>
          </a>
          <Link
            to="/why"
            data-testid="seo-promo-why-btn"
            className="min-h-[42px] px-4 rounded-full bg-white/12 hover:bg-white/20 text-white text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition no-underline whitespace-nowrap"
          >
            <PlayCircle className="w-4 h-4 shrink-0" />
            <span>{isNe ? 'किन WedCam?' : 'Why WedCam'}</span>
          </Link>
        </div>
      </div>
    </aside>
  );
};
