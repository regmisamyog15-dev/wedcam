import React, { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Camera,
  CheckCircle2,
  MapPin,
  MessageCircle,
  PlayCircle,
  Sparkles,
  QrCode,
  ScanFace,
  Tv
} from 'lucide-react';
import { SiteNavbar } from '../components/SiteNavbar';
import { SiteFooter } from '../components/SiteFooter';
import { SeoPromoBanner } from '../components/SeoPromoBanner';
import { WedCamConcierge } from '../components/WedCamConcierge';
import { GlassCard } from '../design/components';
import { useI18n } from '../lib/i18n';
import { WHATSAPP_NUMBER, getWhatsAppUrl } from '../lib/conciergeData';
import {
  NEPAL_DISTRICTS,
  PHOTOGRAPHER_TIERS,
  findDistrictBySlug
} from '../lib/nepalSeoData';
import { useSeoThumbnails, findSeoThumbnail, useSeoHead } from '../lib/seoThumbnails';

export const PhotographersPage: React.FC = () => {
  const { district: districtParam } = useParams<{ district?: string }>();
  const { lang } = useI18n();
  const isNe = lang === 'ne';
  const thumbnails = useSeoThumbnails();

  const selectedDistrict = findDistrictBySlug(districtParam);
  const locName = selectedDistrict ? (isNe ? selectedDistrict.nameNe : selectedDistrict.name) : isNe ? 'नेपाल' : 'Nepal';
  const locNameEn = selectedDistrict ? selectedDistrict.name : 'Nepal';

  const heroThumb = findSeoThumbnail(thumbnails, [
    'wedding-photographers',
    'photographers',
    ...(selectedDistrict ? selectedDistrict.thumbnailKeys : ['chitwan-venues'])
  ]);

  const jsonLd = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'Service',
      name: `Wedding Photography Companion & Instant Guest QR Camera in ${locNameEn}`,
      provider: {
        '@type': 'LocalBusiness',
        name: 'WedCam Nepal',
        telephone: '+977-9768530353'
      },
      areaServed: locNameEn,
      description: `Compare wedding photographer pricing in ${locNameEn} and pair your pro crew with WedCam to capture 1,000+ candid guest table photos instantly via QR.`
    }),
    [locNameEn]
  );

  useSeoHead({
    title: selectedDistrict
      ? `Wedding Photographer in ${selectedDistrict.name}, Nepal | Pricing Guide & WedCam QR Camera`
      : 'Wedding Photographers in Nepal, Chitwan & Bharatpur | Pricing Guide & WedCam QR Studio',
    description: `Planning wedding photography in ${locNameEn}? Compare local photographer pricing tiers and discover how WedCam captures 1,000+ candid guest moments the same night. WhatsApp ${WHATSAPP_NUMBER}.`,
    canonicalPath: selectedDistrict
      ? `/wedding-photographers/${selectedDistrict.slug}`
      : '/wedding-photographers',
    jsonLd
  });

  return (
    <div className="min-h-dvh flex flex-col bg-[#F5F5F7] dark:bg-[#000000] text-[#1D1D1F] dark:text-[#F5F5F7] pb-24">
      <SiteNavbar />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-7 sm:py-10 space-y-8">
        {/* Top Answer Section: 2 Crisp Lines + WedCam Promo RIGHT AFTER LINE 2 */}
        <section className="space-y-4">
          <div className="space-y-2.5 max-w-3xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0071E3]/10 dark:bg-[#0071E3]/20 text-[#0071E3] dark:text-[#2997FF] text-[12px] font-semibold">
              <Camera className="w-3.5 h-3.5" />
              <span>
                {isNe
                  ? `${locName} वेडिङ फोटोग्राफी र क्यान्डिड गाइड`
                  : `${locNameEn} Wedding Photography & Candid Guide`}
              </span>
            </span>
            <h1 className="text-[28px] sm:text-[40px] leading-[1.1] font-bold tracking-[-0.03em]">
              {isNe
                ? `${locName} मा वेडिङ फोटोग्राफर — प्याकेज गाइड र हरेक पाहुनाको क्यान्डिड फोटो।`
                : `Wedding Photographers in ${locNameEn} — Pricing Guide & Instant Guest Captures.`}
            </h1>
            <p className="text-[15px] text-[#424245] dark:text-[#D1D1D6] leading-relaxed">
              {isNe
                ? `${locName} मा विवाह फोटोग्राफी र भिडियोग्राफी प्याकेजहरू सामान्यतया रु १८,००० देखि ३,००,०००+ सम्म पर्छन् — जसले मुख्य स्टेज र जोडीका पोर्ट्रेटहरू समेट्छन्।`
                : `Wedding photography packages in ${locNameEn} range from NPR 18,000 for single-day ceremony coverage to NPR 3,00,000+ for multi-day cinematic teams covering Mehendi, Swayamvar, and Reception.`}
            </p>
            <p className="text-[14px] text-[#6E6E73] dark:text-[#98989D] leading-relaxed">
              {isNe
                ? 'तपाईंको व्यावसायिक फोटोग्राफरले औपचारिक तस्बिर खिच्दै गर्दा हरेक टेबलको हाँसो, परिवार र साथीभाइको सेल्फी र पर्दापछाडिको रमाइलो कहिल्यै नछुटाउन WedCam QR जोड्नुहोस्।'
                : 'While your professional photographer focuses on staged portraits and takes 4–8 weeks to deliver, pairing them with WedCam captures every candid guest table moment live the same night.'}
            </p>
          </div>

          {/* RIGHT AFTER LINE 2: High-Converting WedCam Promo */}
          <SeoPromoBanner variant="photographer" locationLabel={locNameEn} />
        </section>

        {/* Host-Customizable Photographer Cover Thumbnail */}
        {heroThumb && (
          <div className="rounded-[24px] overflow-hidden border border-black/[0.08] dark:border-white/[0.1] h-48 sm:h-60 relative">
            <img
              src={heroThumb.image_data}
              alt={heroThumb.title || `Wedding Photographers in ${locNameEn}`}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent flex items-end p-5 text-white">
              <div>
                <p className="text-[11px] uppercase tracking-[0.06em] font-semibold text-amber-300">
                  WedCam Studio × Pro Photography
                </p>
                <p className="text-[20px] font-bold">{heroThumb.title}</p>
              </div>
            </div>
          </div>
        )}

        {/* Pricing Benchmarks in Nepal & Chitwan */}
        <section className="space-y-4">
          <div className="space-y-1">
            <span className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#C97A63]">
              {isNe ? 'बजेट र प्याकेज तुलना' : `${locNameEn} Photography Pricing Benchmarks`}
            </span>
            <h2 className="text-[22px] sm:text-[28px] font-bold tracking-[-0.025em]">
              {isNe
                ? 'विवाह फोटोग्राफी प्याकेज र WedCam ले पूरा गर्ने खालीपन'
                : 'Typical Photographer Packages & What Only WedCam Captures'}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {PHOTOGRAPHER_TIERS.map((tier, idx) => (
              <GlassCard key={idx} className="p-5 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-black/[0.05] dark:bg-white/[0.09] text-[11px] font-semibold text-[#6E6E73] dark:text-[#A1A1A6]">
                    {tier.priceRange}
                  </span>
                  <h3 className="text-[17px] font-bold">{isNe ? tier.tierNe : tier.tierEn}</h3>
                  <p className="text-[13px] text-[#6E6E73] dark:text-[#98989D] leading-relaxed">
                    {isNe ? tier.includesNe : tier.includesEn}
                  </p>
                </div>
                <div className="pt-3 border-t border-black/[0.06] dark:border-white/[0.08] flex items-start gap-2 text-[12px] font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">
                  <CheckCircle2 className="w-4 h-4 text-[#34C759] shrink-0 mt-0.5" />
                  <span>{tier.gapEn}</span>
                </div>
              </GlassCard>
            ))}
          </div>
        </section>

        {/* Why Couples & Photographers Both Love WedCam */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            {
              icon: QrCode,
              title: isNe ? '० एप · हरेक टेबलमा QR' : '0 Apps · QR on Every Table',
              desc: isNe
                ? 'परिवार, ज्येष्ठ र साथीभाइले फोन क्यामेराबाट स्क्यान गरी १ सेकेन्डमा फोटो खिच्छन्।'
                : 'Family, elders & friends of every generation scan once and snap freely — zero app downloads.'
            },
            {
              icon: ScanFace,
              title: isNe ? 'एक सेल्फीमा आफ्ना सबै फोटो' : 'One Selfie, Every Photo',
              desc: isNe
                ? 'पाहुनाले फोटोग्राफरलाई मेसेज गरिरहनु पर्दैन — निजी AI फेस सर्चले सबै फोटो तुरुन्तै देखाउँछ।'
                : 'No guests texting the couple for months — private AI face search finds every photo in 2 seconds.'
            },
            {
              icon: Tv,
              title: isNe ? 'रिसेप्सन हलमा लाइभ स्क्रिन' : 'Live Reception Projector Wall',
              desc: isNe
                ? 'त्यही रात पार्टी प्यालेसको ठूलो स्क्रिनमा रमाइला पलहरू लाइभ देखिनुको मजा बेग्लै हुन्छ।'
                : 'Turn dinner into a shared celebration by streaming approved candid photos live in the hall.'
            }
          ].map((card, i) => {
            const Icon = card.icon;
            return (
              <GlassCard key={i} className="p-5 space-y-2.5">
                <div className="w-10 h-10 rounded-2xl bg-[#0071E3]/10 dark:bg-[#0071E3]/20 text-[#0071E3] dark:text-[#2997FF] flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-[16px] font-bold">{card.title}</h3>
                <p className="text-[13px] text-[#6E6E73] dark:text-[#98989D] leading-relaxed">{card.desc}</p>
              </GlassCard>
            );
          })}
        </section>

        {/* District Links for Wedding Photographers */}
        <section className="space-y-3">
          <h2 className="text-[18px] font-bold">
            {isNe ? 'सहर अनुसार वेडिङ फोटोग्राफी गाइड' : 'Wedding Photographers by City in Nepal'}
          </h2>
          <div className="flex flex-wrap gap-2">
            {NEPAL_DISTRICTS.map((d) => {
              const active = selectedDistrict?.slug === d.slug;
              return (
                <Link
                  key={d.slug}
                  to={`/wedding-photographers/${d.slug}`}
                  className={`min-h-[34px] px-3.5 rounded-full text-[12px] font-semibold inline-flex items-center gap-1.5 transition no-underline ${
                    active
                      ? 'bg-[#1D1D1F] dark:bg-white text-white dark:text-[#1D1D1F]'
                      : d.priority
                        ? 'bg-[#C97A63]/15 text-[#9A4E38] dark:text-[#F4B49F] border border-[#C97A63]/30'
                        : 'bg-white dark:bg-[#1C1C1E] border border-black/[0.07] dark:border-white/[0.1] text-[#1D1D1F] dark:text-[#F5F5F7]'
                  }`}
                >
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  <span>{isNe ? `${d.nameNe} फोटोग्राफर` : `${d.name} Photographers`}</span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Final WhatsApp CTA */}
        <GlassCard className="p-6 sm:p-8 text-center space-y-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#25D366]/15 text-[#128C43] dark:text-[#30D158] text-[12px] font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isNe ? 'तपाईंको फोटोग्राफरसँग उत्कृष्ट जोडी' : 'The Perfect Companion to Your Wedding Photographer'}</span>
          </div>
          <h2 className="text-[22px] sm:text-[28px] font-bold tracking-[-0.025em]">
            {isNe
              ? `${locName} को विवाहको लागि आजै WedCam बुक गर्नुहोस्।`
              : `Add WedCam to Your ${locNameEn} Wedding Today.`}
          </h2>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <a
              href={getWhatsAppUrl(
                `Namaste WedCam! We are booking photography for our wedding in ${locNameEn} and want to add WedCam QR camera.`,
                lang
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[46px] px-6 rounded-full bg-[#25D366] hover:bg-[#1FB858] text-white font-semibold text-[14px] inline-flex items-center gap-2 no-underline transition"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Book on WhatsApp · {WHATSAPP_NUMBER}</span>
            </a>
            <Link
              to="/why"
              className="min-h-[46px] px-5 rounded-full bg-[#1D1D1F] dark:bg-white text-white dark:text-[#1D1D1F] font-semibold text-[14px] inline-flex items-center gap-2 no-underline transition"
            >
              <PlayCircle className="w-4 h-4" />
              <span>{isNe ? '४० सेकेन्डको टुर हेर्नुहोस्' : 'Watch 40s Visual Tour'}</span>
            </Link>
          </div>
        </GlassCard>
      </main>

      <SiteFooter />
      <WedCamConcierge />
    </div>
  );
};
