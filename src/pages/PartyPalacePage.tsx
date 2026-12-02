import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  MapPin,
  Users,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Building2,
  Camera,
  Sparkles,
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
  CHITWAN_BHARATPUR_VENUES,
  NEPAL_DISTRICTS,
  NEPAL_HALL_CHECKLIST,
  NEPAL_WEDDING_FAQS
} from '../lib/nepalSeoData';
import { useSeoThumbnails, findSeoThumbnail, useSeoHead } from '../lib/seoThumbnails';

export const PartyPalacePage: React.FC = () => {
  const { lang } = useI18n();
  const isNe = lang === 'ne';
  const thumbnails = useSeoThumbnails();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [areaFilter, setAreaFilter] = useState<'all' | 'bharatpur' | 'narayangadh' | 'sauraha'>('all');

  const partyPalaceHeroThumb = findSeoThumbnail(thumbnails, ['party-palaces', 'party palaces', 'party']);

  const filteredChitwanVenues = useMemo(() => {
    if (areaFilter === 'all') return CHITWAN_BHARATPUR_VENUES;
    if (areaFilter === 'bharatpur') {
      return CHITWAN_BHARATPUR_VENUES.filter((v) => v.area.toLowerCase().includes('bharatpur'));
    }
    if (areaFilter === 'narayangadh') {
      return CHITWAN_BHARATPUR_VENUES.filter(
        (v) => v.area.toLowerCase().includes('narayangadh') || v.area.toLowerCase().includes('gaindakot')
      );
    }
    return CHITWAN_BHARATPUR_VENUES.filter(
      (v) => v.area.toLowerCase().includes('sauraha') || v.area.toLowerCase().includes('ratnanagar')
    );
  }, [areaFilter]);

  const jsonLd = useMemo(
    () => [
      {
        '@context': 'https://schema.org',
        '@type': 'LocalBusiness',
        name: 'WedCam Nepal — Private Wedding QR Camera & Party Palace Partner',
        description:
          'Find top party palaces and marriage halls in Chitwan, Bharatpur, Narayangadh, Kathmandu, Pokhara and across Nepal — plus WedCam instant QR wedding photo sharing.',
        url: 'https://wedcam.pages.dev/party-palace-near-me',
        telephone: '+977-9768530353',
        areaServed: ['Chitwan', 'Bharatpur', 'Narayangadh', 'Kathmandu', 'Pokhara', 'Nepal']
      },
      {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: 'Top Party Palaces & Banquet Halls in Chitwan, Bharatpur & Nepal',
        itemListElement: CHITWAN_BHARATPUR_VENUES.slice(0, 8).map((v, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: `${v.name} — ${v.area}`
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
    []
  );

  useSeoHead({
    title: 'Party Palace Near Me in Chitwan, Bharatpur & Nepal | Top Marriage Halls & WedCam',
    description:
      'Compare top party palaces and banquet halls in Bharatpur, Chitwan, Narayangadh, Sauraha, Kathmandu, Pokhara & 14+ Nepal districts. Book WedCam QR camera on WhatsApp 9768530353.',
    canonicalPath: '/party-palace-near-me',
    jsonLd
  });

  return (
    <div className="min-h-dvh flex flex-col bg-[#F5F5F7] dark:bg-[#000000] text-[#1D1D1F] dark:text-[#F5F5F7] pb-24">
      <SiteNavbar />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-7 sm:py-10 space-y-8">
        {/* Top Answer Section: 2 Crisp Lines Directly Answering "Party Palace Near Me" */}
        <section className="space-y-4">
          <div className="space-y-2.5 max-w-3xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#C97A63]/15 text-[#A55841] dark:text-[#E89B84] text-[12px] font-semibold">
              <MapPin className="w-3.5 h-3.5" />
              <span>{isNe ? 'चितवन, भरतपुर र सम्पूर्ण नेपाल विवाह गाइड' : 'Chitwan, Bharatpur & All-Nepal Party Palace Guide'}</span>
            </span>
            <h1 className="text-[28px] sm:text-[40px] leading-[1.1] font-bold tracking-[-0.03em]">
              {isNe
                ? 'नजिकको उत्कृष्ट पार्टी प्यालेस — चितवन, भरतपुर र नेपाल।'
                : 'Party Palace Near Me — Chitwan, Bharatpur & Top Nepal Marriage Halls.'}
            </h1>
            <p className="text-[15px] text-[#424245] dark:text-[#D1D1D6] leading-relaxed">
              {isNe
                ? 'भरतपुर, हाकिमचोक, नारायणगढ, सौराहा, काठमाडौं, पोखरा र नेपालका १५+ प्रमुख सहरका भरपर्दा पार्टी प्यालेस र विवाह हलहरूको क्षमता र लोकेसन यहाँ तुलना गर्नुहोस्।'
                : 'Find verified party palaces, AC banquet halls, and destination wedding resorts across Bharatpur, Chitwan, Narayangadh, Sauraha, Kathmandu, Pokhara, and 14+ Nepal districts.'}
            </p>
            <p className="text-[14px] text-[#6E6E73] dark:text-[#98989D] leading-relaxed">
              {isNe
                ? '१५० देखि २,५०० पाहुना अटाउने हल, पार्किङ, र मेहेन्दीदेखि रिसेप्सनसम्मको विवाह बुकिङ गाइड एकै ठाउँमा पाउनुहोस्।'
                : 'Compare 150 to 2,500-guest capacities, car parking, and multi-day Mehendi-to-Reception facilities so you lock in your Saait date stress-free.'}
            </p>
          </div>

          {/* RIGHT AFTER THE 2ND LINE: High-Converting WedCam Promo Banner */}
          <SeoPromoBanner variant="party-palace" />
        </section>

        {/* Host-Customizable Featured Party Palace Banner (if uploaded via Couple Studio) */}
        {partyPalaceHeroThumb && (
          <section
            data-testid="seo-custom-thumbnail-party-palaces"
            className="rounded-[24px] overflow-hidden border border-black/[0.08] dark:border-white/[0.1] bg-white dark:bg-[#1C1C1E] shadow-xs"
          >
            <div className="relative h-48 sm:h-64 w-full">
              <img
                src={partyPalaceHeroThumb.image_data}
                alt={partyPalaceHeroThumb.title || 'Featured Party Palaces in Nepal'}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent flex items-end p-5">
                <div className="text-white">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-amber-300">
                    {isNe ? 'विशेष विवाह स्थल' : 'Featured Venue Collection'}
                  </span>
                  <p className="text-[18px] sm:text-[22px] font-bold">{partyPalaceHeroThumb.title}</p>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Interactive District Quick-Jump Chips (Chitwan & Bharatpur First!) */}
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[13px] font-bold uppercase tracking-[0.06em] text-[#86868B]">
              {isNe ? 'जिल्ला वा सहर अनुसार पार्टी प्यालेस हेर्नुहोस्' : 'Jump to Party Palaces by District'}
            </h2>
            <Link
              to="/wedding-venues"
              className="text-[12px] font-semibold text-[#0071E3] dark:text-[#2997FF] no-underline hover:underline"
            >
              {isNe ? 'सबै जिल्ला →' : 'All Districts →'}
            </Link>
          </div>
          <div className="flex flex-wrap gap-2" data-testid="district-quick-chips">
            {NEPAL_DISTRICTS.map((d) => (
              <Link
                key={d.slug}
                to={`/wedding-venues/${d.slug}`}
                data-testid={`district-chip-${d.slug}`}
                className={`min-h-[34px] px-3.5 rounded-full text-[13px] font-semibold inline-flex items-center gap-1.5 transition no-underline ${
                  d.priority
                    ? 'bg-[#C97A63]/15 hover:bg-[#C97A63]/25 text-[#9A4E38] dark:text-[#F4B49F] border border-[#C97A63]/30'
                    : 'bg-white dark:bg-[#1C1C1E] hover:bg-black/[0.05] dark:hover:bg-white/[0.1] border border-black/[0.07] dark:border-white/[0.1] text-[#1D1D1F] dark:text-[#F5F5F7]'
                }`}
              >
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                <span>{isNe ? d.nameNe : d.name}</span>
              </Link>
            ))}
          </div>
        </section>

        {/* Priority Featured Hub: Chitwan & Bharatpur Party Palaces */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="space-y-1">
              <span className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#C97A63]">
                {isNe ? 'प्रमुख विवाह केन्द्र · चितवन र भरतपुर' : 'Featured Hub · Chitwan & Bharatpur'}
              </span>
              <h2 className="text-[22px] sm:text-[28px] font-bold tracking-[-0.025em]">
                {isNe
                  ? 'चितवन र भरतपुरका १२ उत्कृष्ट पार्टी प्यालेस र विवाह हल'
                  : '12 Top Party Palaces & Banquet Halls in Chitwan & Bharatpur'}
              </h2>
            </div>

            {/* Area Filter Tabs */}
            <div className="inline-flex p-0.5 rounded-full bg-black/[0.05] dark:bg-white/[0.09] text-[12px] font-semibold">
              {(
                [
                  ['all', isNe ? 'सबै चितवन' : 'All Chitwan'],
                  ['bharatpur', isNe ? 'भरतपुर' : 'Bharatpur'],
                  ['narayangadh', isNe ? 'नारायणगढ' : 'Narayangadh'],
                  ['sauraha', isNe ? 'सौराहा / टाँडी' : 'Sauraha / Tandi']
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setAreaFilter(key)}
                  className={`px-3 py-1.5 rounded-full transition cursor-pointer ${
                    areaFilter === key
                      ? 'bg-white dark:bg-[#2C2C2E] text-[#1D1D1F] dark:text-white shadow-2xs'
                      : 'text-[#6E6E73] dark:text-[#98989D]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4" data-testid="chitwan-venue-grid">
            {filteredChitwanVenues.map((venue) => {
              const thumb = findSeoThumbnail(thumbnails, [venue.id, venue.name, ...venue.thumbnailKeys]);
              return (
                <article
                  key={venue.id}
                  className="apple-surface-card rounded-[22px] bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.09] overflow-hidden flex flex-col"
                >
                  {/* Custom Thumbnail or Luxury Gradient Cover */}
                  <div className={`relative h-36 bg-gradient-to-br ${venue.gradient} overflow-hidden`}>
                    {thumb ? (
                      <img
                        src={thumb.image_data}
                        alt={venue.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full p-4 flex flex-col justify-between text-white">
                        <span className="inline-flex items-center gap-1 self-start px-2.5 py-0.5 rounded-full bg-black/35 backdrop-blur-xs text-[11px] font-semibold">
                          <Building2 className="w-3 h-3" />
                          {venue.area}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-white/85">
                          <Users className="w-3.5 h-3.5" />
                          {venue.capacity}
                        </span>
                      </div>
                    )}
                    {thumb && (
                      <span className="absolute bottom-2.5 left-3 px-2.5 py-0.5 rounded-full bg-black/60 backdrop-blur-xs text-white text-[11px] font-semibold">
                        {venue.capacity}
                      </span>
                    )}
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                    <div className="space-y-1">
                      <h3 className="text-[16px] font-bold tracking-[-0.015em] leading-snug">{venue.name}</h3>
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
                          `Namaste WedCam! We are planning our wedding at ${venue.name} (${venue.area}) and want to add WedCam's instant QR camera.`,
                          lang
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-[#128C43] dark:text-[#30D158] hover:underline no-underline inline-flex items-center gap-1"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        <span>{isNe ? 'WedCam थप्नुहोस्' : 'Add WedCam QR'}</span>
                      </a>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* All-Nepal Major Districts Directory Grid */}
        <section className="space-y-4">
          <div className="space-y-1">
            <span className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#0071E3] dark:text-[#2997FF]">
              {isNe ? 'नेपालभरि कभरेज' : 'Across Nepal · 14+ Major Wedding Cities'}
            </span>
            <h2 className="text-[22px] sm:text-[26px] font-bold tracking-[-0.02em]">
              {isNe ? 'नेपालका प्रमुख सहरका पार्टी प्यालेस डाइरेक्टरी' : 'Explore Wedding Venues & Party Palaces Across Nepal'}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {NEPAL_DISTRICTS.map((d) => {
              const thumb = findSeoThumbnail(thumbnails, d.thumbnailKeys);
              return (
                <Link
                  key={d.slug}
                  to={`/wedding-venues/${d.slug}`}
                  className="apple-surface-card rounded-[20px] bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.09] overflow-hidden hover:border-[#0071E3]/40 transition no-underline text-inherit flex flex-col"
                >
                  <div className={`h-24 bg-gradient-to-br ${d.gradient} relative overflow-hidden`}>
                    {thumb && (
                      <img src={thumb.image_data} alt={d.name} className="w-full h-full object-cover opacity-85" />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent p-3.5 flex items-end justify-between text-white">
                      <div>
                        <p className="text-[16px] font-bold leading-tight">{isNe ? d.nameNe : d.name}</p>
                        <p className="text-[11px] text-white/75">{d.region}</p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-white/80 shrink-0" />
                    </div>
                  </div>
                  <div className="p-3.5 space-y-1.5">
                    <p className="text-[12px] text-[#6E6E73] dark:text-[#98989D] leading-relaxed">
                      {isNe ? d.taglineNe : d.tagline}
                    </p>
                    <p className="text-[11px] font-semibold text-[#0071E3] dark:text-[#2997FF]">
                      {d.keyAreas.slice(0, 3).join(' · ')}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Hall Booking Checklist + Photographer Companion Card */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <GlassCard className="lg:col-span-7 p-6 space-y-4">
            <span className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#34C759]">
              {isNe ? 'बुकिङ चेकलिस्ट' : 'Nepal Party Palace Booking Checklist'}
            </span>
            <h2 className="text-[20px] font-bold tracking-[-0.02em]">
              {isNe ? 'पार्टी प्यालेस फाइनल गर्नुअघि यी ५ कुरा जाँच्नुहोस्' : '5 Essentials to Verify Before Locking In Your Hall'}
            </h2>
            <ul className="space-y-2.5">
              {NEPAL_HALL_CHECKLIST.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-[13px] leading-relaxed">
                  <CheckCircle2 className="w-4 h-4 text-[#34C759] shrink-0 mt-0.5" />
                  <span>{isNe ? item.ne : item.en}</span>
                </li>
              ))}
            </ul>
          </GlassCard>

          <GlassCard className="lg:col-span-5 p-6 flex flex-col justify-between space-y-4">
            <div className="space-y-2.5">
              <div className="w-10 h-10 rounded-2xl bg-[#0071E3]/10 dark:bg-[#0071E3]/20 text-[#0071E3] dark:text-[#2997FF] flex items-center justify-center">
                <Sparkles className="w-5 h-5" />
              </div>
              <h2 className="text-[20px] font-bold tracking-[-0.02em]">
                {isNe ? 'वेडिङ फोटोग्राफर पनि खोज्दै हुनुहुन्छ?' : 'Also Comparing Wedding Photographers?'}
              </h2>
              <p className="text-[13px] text-[#6E6E73] dark:text-[#98989D] leading-relaxed">
                {isNe
                  ? 'चितवन, भरतपुर र नेपालभरिको फोटोग्राफर प्याकेज तुलना गर्नुहोस् र WedCam QR क्यामेराले कसरी हरेक टेबलका पाहुनाको फोटो तुरुन्तै सँगाल्छ हेर्नुहोस्।'
                  : 'See Chitwan, Bharatpur & Nepal wedding photographer pricing tiers and how pairing your pro crew with WedCam delivers 1,000+ candid guest photos the same night.'}
              </p>
            </div>

            <div className="space-y-2">
              <Link
                to="/wedding-photographers/chitwan"
                className="min-h-[42px] w-full px-4 rounded-xl bg-[#1D1D1F] dark:bg-white text-white dark:text-[#1D1D1F] text-[13px] font-semibold flex items-center justify-center gap-1.5 no-underline transition hover:opacity-90"
              >
                <Camera className="w-4 h-4" />
                <span>{isNe ? 'चितवन र नेपाल वेडिङ फोटोग्राफर गाइड' : 'Chitwan & Nepal Photographers Guide'}</span>
              </Link>
              <a
                href={getWhatsAppUrl(undefined, lang)}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[42px] w-full px-4 rounded-xl bg-[#25D366] hover:bg-[#1FB858] text-white text-[13px] font-semibold flex items-center justify-center gap-1.5 no-underline transition"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp WedCam · {WHATSAPP_NUMBER}</span>
              </a>
            </div>
          </GlassCard>
        </section>

        {/* Local Wedding Hall FAQ Accordion */}
        <section className="space-y-3" data-testid="party-palace-faq">
          <h2 className="text-[22px] font-bold tracking-[-0.02em]">
            {isNe ? 'पार्टी प्यालेस बुकिङ सम्बन्धी बारम्बार सोधिने प्रश्नहरू' : 'Nepal & Chitwan Party Palace Booking FAQs'}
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
