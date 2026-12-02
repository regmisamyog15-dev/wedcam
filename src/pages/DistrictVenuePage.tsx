import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  MapPin,
  Users,
  Building2,
  Camera,
  ChevronRight,
  ChevronDown,
  MessageCircle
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
  NEPAL_WEDDING_FAQS,
  findDistrictBySlug
} from '../lib/nepalSeoData';
import { useSeoThumbnails, findSeoThumbnail, useSeoHead } from '../lib/seoThumbnails';

export const DistrictVenuePage: React.FC = () => {
  const { district: districtParam } = useParams<{ district?: string }>();
  const { lang } = useI18n();
  const isNe = lang === 'ne';
  const thumbnails = useSeoThumbnails();
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const selectedDistrict = findDistrictBySlug(districtParam) || NEPAL_DISTRICTS[0];
  const isAllOverview = !districtParam;

  const districtHeroThumb = findSeoThumbnail(thumbnails, [
    selectedDistrict.slug,
    `${selectedDistrict.slug}-venues`,
    ...selectedDistrict.thumbnailKeys
  ]);

  const pageTitle = isAllOverview
    ? 'Wedding Venues & Party Palaces Across Nepal | Chitwan, Bharatpur, Kathmandu & Pokhara'
    : `Top Party Palaces & Wedding Venues in ${selectedDistrict.name}, Nepal | WedCam`;

  const pageDesc = isAllOverview
    ? 'Browse verified wedding venues and party palaces across Chitwan, Bharatpur, Narayangadh, Kathmandu, Pokhara, Butwal, and 14+ Nepal districts. Pair your venue with WedCam QR wedding camera.'
    : `${selectedDistrict.introLine1} Book WedCam's instant QR wedding camera on WhatsApp ${WHATSAPP_NUMBER}.`;

  const jsonLd = useMemo(
    () => [
      {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: `Top Wedding Venues & Party Palaces in ${selectedDistrict.name}, Nepal`,
        itemListElement: selectedDistrict.venues.map((v, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: `${v.name} (${v.area})`
        }))
      },
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: NEPAL_WEDDING_FAQS.map((f) => ({
          '@type': 'Question',
          name: f.qEn,
          acceptedAnswer: { '@type': 'Answer', text: f.aEn }
        }))
      }
    ],
    [selectedDistrict]
  );

  useSeoHead({
    title: pageTitle,
    description: pageDesc,
    canonicalPath: isAllOverview ? '/wedding-venues' : `/wedding-venues/${selectedDistrict.slug}`,
    jsonLd
  });

  return (
    <div className="min-h-dvh flex flex-col bg-[#F5F5F7] dark:bg-[#000000] text-[#1D1D1F] dark:text-[#F5F5F7] pb-24">
      <SiteNavbar />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-7 sm:py-10 space-y-8">
        {/* Top Answer Section: 2 Crisp Lines + WedCam Promo RIGHT AFTER LINE 2 */}
        <section className="space-y-4">
          <div className="space-y-2.5 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-[12px] font-semibold">
              <Link to="/party-palace-near-me" className="text-[#0071E3] dark:text-[#2997FF] no-underline hover:underline">
                {isNe ? 'पार्टी प्यालेस गाइड' : 'Party Palaces Nepal'}
              </Link>
              <span className="text-[#86868B]">/</span>
              <span className="text-[#C97A63]">
                {isAllOverview ? (isNe ? 'सबै जिल्ला' : 'All Districts') : isNe ? selectedDistrict.nameNe : selectedDistrict.name}
              </span>
            </div>

            <h1 className="text-[28px] sm:text-[40px] leading-[1.1] font-bold tracking-[-0.03em]">
              {isAllOverview
                ? isNe
                  ? 'नेपालका प्रमुख सहरका पार्टी प्यालेस र विवाह भेन्युहरू।'
                  : 'Wedding Venues & Party Palaces Across Nepal.'
                : isNe
                  ? `${selectedDistrict.nameNe} मा उत्कृष्ट पार्टी प्यालेस र विवाह भेन्युहरू।`
                  : `Best Party Palaces & Wedding Venues in ${selectedDistrict.name}, Nepal.`}
            </h1>

            <p className="text-[15px] text-[#424245] dark:text-[#D1D1D6] leading-relaxed">
              {isNe ? selectedDistrict.introLine1Ne : selectedDistrict.introLine1}
            </p>
            <p className="text-[14px] text-[#6E6E73] dark:text-[#98989D] leading-relaxed">
              {isNe ? selectedDistrict.introLine2Ne : selectedDistrict.introLine2}
            </p>
          </div>

          {/* RIGHT AFTER THE 2ND LINE: High-Converting WedCam Promo */}
          <SeoPromoBanner
            variant="district"
            locationLabel={isAllOverview ? 'Nepal' : selectedDistrict.name}
          />
        </section>

        {/* Optional Custom Uploaded District Hero Thumbnail */}
        {districtHeroThumb && (
          <div className="rounded-[24px] overflow-hidden border border-black/[0.08] dark:border-white/[0.1] h-48 sm:h-60 relative">
            <img
              src={districtHeroThumb.image_data}
              alt={districtHeroThumb.title || selectedDistrict.name}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent flex items-end p-5 text-white">
              <div>
                <p className="text-[11px] uppercase tracking-[0.06em] font-semibold text-amber-300">
                  {selectedDistrict.region}
                </p>
                <p className="text-[20px] font-bold">{districtHeroThumb.title}</p>
              </div>
            </div>
          </div>
        )}

        {/* District Switcher Strip */}
        <section className="space-y-2.5">
          <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-[#86868B]">
            {isNe ? 'जिल्ला छान्नुहोस्' : 'Browse by City / District'}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {NEPAL_DISTRICTS.map((d) => {
              const active = !isAllOverview && d.slug === selectedDistrict.slug;
              return (
                <Link
                  key={d.slug}
                  to={`/wedding-venues/${d.slug}`}
                  className={`min-h-[32px] px-3 rounded-full text-[12px] font-semibold inline-flex items-center gap-1 transition no-underline ${
                    active
                      ? 'bg-[#1D1D1F] dark:bg-white text-white dark:text-[#1D1D1F]'
                      : 'bg-white dark:bg-[#1C1C1E] border border-black/[0.07] dark:border-white/[0.1] text-[#424245] dark:text-[#D1D1D6] hover:bg-black/[0.05]'
                  }`}
                >
                  <span>{isNe ? d.nameNe : d.name}</span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Local Venues Grid */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-[22px] sm:text-[26px] font-bold tracking-[-0.02em]">
                {isNe
                  ? `${selectedDistrict.nameNe} का प्रमुख विवाह हल र पार्टी प्यालेस`
                  : `Featured Party Palaces & Halls in ${selectedDistrict.name}`}
              </h2>
              <p className="text-[13px] text-[#86868B] mt-0.5">
                {isNe ? 'प्रमुख क्षेत्रहरू: ' : 'Key wedding hubs: '}
                {selectedDistrict.keyAreas.join(' • ')}
              </p>
            </div>
            <Link
              to={`/wedding-photographers/${selectedDistrict.slug}`}
              className="min-h-[36px] px-3.5 rounded-full bg-[#0071E3]/10 dark:bg-[#0071E3]/20 text-[#0071E3] dark:text-[#2997FF] text-[12px] font-semibold inline-flex items-center gap-1.5 no-underline"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>
                {isNe ? `${selectedDistrict.nameNe} फोटोग्राफर →` : `${selectedDistrict.name} Photographers →`}
              </span>
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4" data-testid="district-venues-grid">
            {selectedDistrict.venues.map((venue) => {
              const thumb = findSeoThumbnail(thumbnails, [venue.id, venue.name, ...venue.thumbnailKeys]);
              return (
                <article
                  key={venue.id}
                  className="apple-surface-card rounded-[22px] bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.09] overflow-hidden flex flex-col"
                >
                  <div className={`relative h-36 bg-gradient-to-br ${venue.gradient} overflow-hidden`}>
                    {thumb ? (
                      <img src={thumb.image_data} alt={venue.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full p-4 flex flex-col justify-between text-white">
                        <span className="inline-flex items-center gap-1 self-start px-2.5 py-0.5 rounded-full bg-black/35 text-[11px] font-semibold">
                          <Building2 className="w-3 h-3" />
                          {venue.area}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] text-white/85">
                          <Users className="w-3.5 h-3.5" />
                          {venue.capacity}
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                    <div className="space-y-1">
                      <h3 className="text-[16px] font-bold leading-snug">{venue.name}</h3>
                      <p className="text-[12px] font-medium text-[#C97A63] flex items-center gap-1">
                        <MapPin className="w-3 h-3 shrink-0" />
                        <span>{venue.area}</span>
                      </p>
                      <p className="text-[13px] text-[#6E6E73] dark:text-[#98989D] leading-relaxed pt-1">
                        {venue.vibe}
                      </p>
                    </div>
                    <div className="pt-2 border-t border-black/[0.05] dark:border-white/[0.08] flex items-center justify-between text-[12px]">
                      <span className="text-[#86868B] font-medium">{venue.capacity}</span>
                      <a
                        href={getWhatsAppUrl(
                          `Namaste WedCam! We are booking ${venue.name} in ${selectedDistrict.name} and would love to reserve WedCam QR camera.`,
                          lang
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-[#128C43] dark:text-[#30D158] hover:underline no-underline"
                      >
                        WhatsApp {WHATSAPP_NUMBER} →
                      </a>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Local Tip + Direct WhatsApp Studio Card */}
        <GlassCard className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#C97A63]">
              {isNe ? `${selectedDistrict.nameNe} वेडिङ टिप` : `${selectedDistrict.name} Wedding Insider Tip`}
            </span>
            <p className="text-[14px] font-medium leading-relaxed">{selectedDistrict.photographerNote}</p>
          </div>
          <a
            href={getWhatsAppUrl(
              `Namaste WedCam! We are planning our wedding in ${selectedDistrict.name}. Please share WedCam package details.`,
              lang
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] px-5 rounded-full bg-[#25D366] hover:bg-[#1FB858] text-white text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 no-underline transition"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Book WedCam · {WHATSAPP_NUMBER}</span>
          </a>
        </GlassCard>

        {/* Related Districts Grid (if viewing a specific district, show other hubs including Chitwan/Bharatpur) */}
        <section className="space-y-3">
          <h2 className="text-[18px] font-bold tracking-[-0.015em]">
            {isNe ? 'अन्य लोकप्रिय विवाह सहरहरू' : 'Explore More Wedding Venues in Nepal'}
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {NEPAL_DISTRICTS.filter((d) => d.slug !== selectedDistrict.slug)
              .slice(0, 8)
              .map((d) => (
                <Link
                  key={d.slug}
                  to={`/wedding-venues/${d.slug}`}
                  className="px-3.5 py-3 rounded-2xl bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.09] hover:border-[#0071E3]/40 flex items-center justify-between gap-2 text-[13px] font-semibold no-underline text-inherit transition"
                >
                  <span className="truncate">{isNe ? d.nameNe : d.name}</span>
                  <ChevronRight className="w-3.5 h-3.5 text-[#86868B] shrink-0" />
                </Link>
              ))}
          </div>
        </section>

        {/* FAQs */}
        <section className="space-y-3">
          <h2 className="text-[20px] font-bold">
            {isNe ? 'विवाह हल बुकिङ प्रश्नोत्तर' : `Wedding Venue Booking FAQs — ${selectedDistrict.name}`}
          </h2>
          <GlassCard className="divide-y divide-black/[0.06] dark:divide-white/[0.08] p-5">
            {NEPAL_WEDDING_FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={idx} className="py-3 first:pt-0 last:pb-0">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between gap-3 text-left cursor-pointer"
                  >
                    <span className="text-[14px] font-semibold">{isNe ? faq.qNe : faq.qEn}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#86868B] shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {isOpen && (
                    <p className="text-[13px] text-[#6E6E73] dark:text-[#98989D] leading-relaxed mt-2 pr-4">
                      {isNe ? faq.aNe : faq.aEn}
                    </p>
                  )}
                </div>
              );
            })}
          </GlassCard>
        </section>
      </main>

      <SiteFooter />
      <WedCamConcierge />
    </div>
  );
};
