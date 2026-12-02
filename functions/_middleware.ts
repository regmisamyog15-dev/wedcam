import { SECURITY_HEADERS, errorResponse, escapeText } from './lib/security';
import { Env } from './lib/types';

interface RouteSeoMeta {
  title: string;
  description: string;
  canonicalPath: string;
  jsonLd: Record<string, unknown> | Array<Record<string, unknown>>;
}

const DISTRICT_DISPLAY: Record<string, { name: string; areas: string }> = {
  chitwan: { name: 'Chitwan', areas: 'Bharatpur, Hakim Chowk, Narayangadh, Sauraha & Ratnanagar (Tandi)' },
  bharatpur: { name: 'Bharatpur', areas: 'Hakim Chowk, Bharatpur Height, Basanta Chowk, Mitra Marga & Gaurigunj' },
  narayangadh: { name: 'Narayangadh & Gaindakot', areas: 'Kshetrapur, Pulchowk, Narayani Bridge & Gaindakot' },
  sauraha: { name: 'Sauraha & Ratnanagar', areas: 'Rapti Riverside, Sauraha, Tandi & Nippani' },
  kathmandu: { name: 'Kathmandu', areas: 'Gairidhara, Baluwatar, Golfutar, Lazimpat, Maharajgunj & Naxal' },
  lalitpur: { name: 'Lalitpur', areas: 'Jawalakhel, Kupondole, Sanepa, Satdobato & Patan' },
  bhaktapur: { name: 'Bhaktapur', areas: 'Radhe Radhe, Suryabinayak, Thimi & Durbar Belt' },
  pokhara: { name: 'Pokhara', areas: 'Lakeside, Pokhara-14, Sarangkot & New Road' },
  butwal: { name: 'Butwal & Tilottama', areas: 'Sukhanagar, Manigram & Tilottama (Rupandehi)' },
  biratnagar: { name: 'Biratnagar', areas: 'Kanchanbari, Tintoliya & Main Road (Morang)' },
  dharan: { name: 'Dharan', areas: 'Ratna Road, Punya Marg & Bhanu Chowk (Sunsari)' },
  itahari: { name: 'Itahari', areas: 'Itahari Chowk & East-West Highway Corridor' },
  hetauda: { name: 'Hetauda', areas: 'Ward 4 Jana Marg & Buddha Chowk (Makwanpur)' },
  birgunj: { name: 'Birgunj', areas: 'Adarshnagar & Ranighat (Parsa)' },
  nepalgunj: { name: 'Nepalgunj', areas: 'DSP Marg, Surkhet Road & Dhamboji (Banke)' },
  janakpur: { name: 'Janakpur', areas: 'Janaki Mandir Corridor & Ramananda Chowk (Dhanusha)' },
  dhangadhi: { name: 'Dhangadhi', areas: 'Satya Marg & Chauraha (Kailali)' },
  damak: { name: 'Damak & Jhapa', areas: 'Bus Park Belt & Damak-8 (Jhapa)' }
};

function resolveSeoMeta(pathname: string): RouteSeoMeta | null {
  const clean = pathname.length > 1 ? pathname.replace(/\/+$/, '') : '/';

  if (clean === '/') {
    return {
      title: 'WedCam Nepal — Private QR Wedding Camera & Digital Keepsake Studio',
      description:
        'Every guest is a photographer. Create a private QR wedding camera in seconds — zero app download, offline banquet hall sync, Nepali & English voice help, and private AI face search. WhatsApp 9768530353.',
      canonicalPath: '/',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'LocalBusiness',
        name: 'WedCam Nepal',
        description:
          'Private QR wedding photography & digital keepsake studio serving Chitwan, Bharatpur, Kathmandu, Pokhara, and all of Nepal.',
        url: 'https://wedcam.pages.dev/',
        telephone: '+977-9768530353',
        areaServed: ['Chitwan', 'Bharatpur', 'Kathmandu', 'Pokhara', 'Nepal']
      }
    };
  }

  if (clean === '/why') {
    return {
      title: 'Why WedCam? | 40s Visual Tour & Private QR Wedding Camera Studio Nepal',
      description:
        'Watch the interactive English & Nepali guided tour of WedCam: 1-tap camera for every generation, 35mm vintage film, offline banquet hall sync, private AI face search, Eternal Blessings & live projector wall.',
      canonicalPath: '/why',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'Service',
        name: 'WedCam Instant QR Wedding Camera Studio',
        provider: { '@type': 'LocalBusiness', name: 'WedCam Nepal', telephone: '+977-9768530353' },
        areaServed: 'Nepal',
        description: 'Instant QR wedding camera with offline banquet sync, private AI face search, and live projector wall.'
      }
    };
  }

  if (clean === '/ask') {
    return {
      title: 'Ask WedCam AI Concierge | Wedding QR Camera Answers & WhatsApp 9768530353',
      description:
        'Instant answers to every wedding question: offline banquet halls, guests of all ages, privacy control, multi-day Nepali weddings, and booking on WhatsApp 9768530353.',
      canonicalPath: '/ask',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: 'WedCam AI Wedding Concierge',
        url: 'https://wedcam.pages.dev/ask'
      }
    };
  }

  if (clean === '/party-palace-near-me' || clean === '/party-palaces') {
    return {
      title: 'Party Palace Near Me in Chitwan, Bharatpur & Nepal | Top Marriage Halls & WedCam',
      description:
        'Find top party palaces and banquet halls in Chitwan, Bharatpur (Hakim Chowk, Bharatpur Height), Narayangadh, Sauraha, Kathmandu, Pokhara & 14+ Nepal districts. Pair your venue with WedCam QR camera: 9768530353.',
      canonicalPath: clean,
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@type': 'LocalBusiness',
          name: 'WedCam Nepal — Party Palace & Wedding QR Camera Partner',
          telephone: '+977-9768530353',
          url: `https://wedcam.pages.dev${clean}`,
          areaServed: ['Chitwan', 'Bharatpur', 'Narayangadh', 'Sauraha', 'Kathmandu', 'Pokhara', 'Nepal']
        },
        {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: [
            {
              '@type': 'Question',
              name: 'When should we book a party palace in Chitwan or Bharatpur?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'Peak wedding months (Mangsir, Magh, Falgun, and Baisakh-Jestha) sell out 3-6 months ahead across Chitwan, Bharatpur, and Nepal.'
              }
            },
            {
              '@type': 'Question',
              name: 'How can guests share candid wedding photos inside low-signal banquet halls?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'Place WedCam QR table cards on every table. Guests scan with zero app download, snap offline even when hall Wi-Fi drops, and photos auto-sync into your private album.'
              }
            }
          ]
        }
      ]
    };
  }

  if (clean === '/wedding-venues' || clean.startsWith('/wedding-venues/')) {
    const slug = clean === '/wedding-venues' ? '' : clean.slice('/wedding-venues/'.length).toLowerCase();
    const info = slug ? DISTRICT_DISPLAY[slug] : undefined;
    const loc = info ? info.name : 'Nepal';
    const areas = info ? info.areas : 'Chitwan, Bharatpur, Kathmandu, Pokhara, Butwal, Biratnagar & 14+ Nepal districts';
    return {
      title: info
        ? `Top Party Palaces & Wedding Venues in ${info.name}, Nepal | WedCam`
        : 'Wedding Venues & Party Palaces Across Nepal | Chitwan, Bharatpur, Kathmandu & Pokhara',
      description: `Compare verified party palaces, AC banquet halls, and marriage venues in ${loc} (${areas}). Capture 1,000+ candid guest photos with WedCam instant QR camera — WhatsApp 9768530353.`,
      canonicalPath: clean,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: `Top Party Palaces & Wedding Venues in ${loc}, Nepal`,
        url: `https://wedcam.pages.dev${clean}`
      }
    };
  }

  if (clean === '/wedding-photographers' || clean.startsWith('/wedding-photographers/')) {
    const slug = clean === '/wedding-photographers' ? '' : clean.slice('/wedding-photographers/'.length).toLowerCase();
    const info = slug ? DISTRICT_DISPLAY[slug] : undefined;
    const loc = info ? info.name : 'Nepal';
    return {
      title: info
        ? `Wedding Photographer in ${info.name}, Nepal | Pricing Guide & WedCam QR Camera`
        : 'Wedding Photographers in Nepal, Chitwan & Bharatpur | Pricing Guide & WedCam QR Studio',
      description: `Compare wedding photographer pricing in ${loc} and discover how pairing your pro crew with WedCam QR table cards captures 1,000+ candid guest table photos the same night. WhatsApp 9768530353.`,
      canonicalPath: clean,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'Service',
        name: `Wedding Photography Companion & Instant QR Camera in ${loc}`,
        provider: { '@type': 'LocalBusiness', name: 'WedCam Nepal', telephone: '+977-9768530353' },
        areaServed: loc
      }
    };
  }

  return null;
}

function injectSeoIntoHtml(html: string, seo: RouteSeoMeta): string {
  const safeTitle = escapeText(seo.title);
  const safeDesc = escapeText(seo.description);
  const canonicalUrl = `https://wedcam.pages.dev${seo.canonicalPath}`;
  const safeCanonical = escapeText(canonicalUrl);
  const safeJsonLd = JSON.stringify(seo.jsonLd).replace(/</g, '\\u003c');

  const metaBlock = [
    `<meta name="description" content="${safeDesc}" />`,
    `<meta property="og:title" content="${safeTitle}" />`,
    `<meta property="og:description" content="${safeDesc}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:url" content="${safeCanonical}" />`,
    `<meta property="og:site_name" content="WedCam Nepal" />`,
    `<link rel="canonical" href="${safeCanonical}" />`,
    `<script id="wedcam-seo-jsonld" type="application/ld+json">${safeJsonLd}</script>`
  ].join('\n    ');

  let updated = html.replace(/<title>[^<]*<\/title>/i, `<title>${safeTitle}</title>`);
  if (updated.includes('</head>')) {
    updated = updated.replace('</head>', `    ${metaBlock}\n  </head>`);
  }
  return updated;
}

export const onRequest: PagesFunction<Env> = async (context) => {
  const { request } = context;
  const url = new URL(request.url);

  // CSRF check on mutating API calls
  if (url.pathname.startsWith('/api/') && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method)) {
    const origin = request.headers.get('Origin');
    if (origin) {
      try {
        const originUrl = new URL(origin);
        if (originUrl.host !== url.host) {
          return errorResponse('CSRF origin mismatch', 403, 'CSRF_FORBIDDEN');
        }
      } catch {
        return errorResponse('Invalid Origin header', 403, 'CSRF_FORBIDDEN');
      }
    }
  }

  try {
    const response = await context.next();
    const newHeaders = new Headers(response.headers);
    for (const [k, v] of Object.entries(SECURITY_HEADERS)) {
      if (!newHeaders.has(k)) {
        newHeaders.set(k, v);
      }
    }

    // Edge SSR SEO meta & JSON-LD injection for public HTML GET routes
    const contentType = newHeaders.get('Content-Type') || '';
    if (request.method === 'GET' && response.status === 200 && contentType.includes('text/html')) {
      const seo = resolveSeoMeta(url.pathname);
      if (seo) {
        const rawHtml = await response.text();
        const enrichedHtml = injectSeoIntoHtml(rawHtml, seo);
        newHeaders.delete('Content-Length');
        return new Response(enrichedHtml, {
          status: response.status,
          statusText: response.statusText,
          headers: newHeaders
        });
      }
    }

    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: newHeaders
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Internal server error';
    return errorResponse(msg, 500, 'INTERNAL_ERROR');
  }
};
