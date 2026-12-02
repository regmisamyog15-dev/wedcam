export const WHATSAPP_NUMBER = '9768530353';
export const WHATSAPP_E164 = '9779768530353';

export function getWhatsAppUrl(customText?: string, lang: 'en' | 'ne' = 'en'): string {
  const defaultMsg =
    lang === 'ne'
      ? 'नमस्ते WedCam! म मेरो विवाहको लागि निजी QR वेडिङ क्यामेरा र डिजिटल एल्बम बुक गर्न चाहन्छु। कृपया प्याकेज र उपलब्धताको जानकारी दिनुहोस्।'
      : "Namaste WedCam! I'd love to book WedCam for our upcoming wedding. Could you share package details and availability?";
  return `https://wa.me/${WHATSAPP_E164}?text=${encodeURIComponent(customText || defaultMsg)}`;
}

export type ConciergeTopicId = 'all' | 'how' | 'elders' | 'offline' | 'privacy' | 'booking';

export interface ConciergeTopic {
  id: ConciergeTopicId;
  emoji: string;
  labelEn: string;
  labelNe: string;
}

export const CONCIERGE_TOPICS: ConciergeTopic[] = [
  { id: 'all', emoji: '✨', labelEn: 'All Topics', labelNe: 'सबै विषय' },
  { id: 'how', emoji: '📸', labelEn: 'How It Works', labelNe: 'कसरी चल्छ' },
  { id: 'elders', emoji: '🙏', labelEn: 'Guests of All Ages', labelNe: 'सबै उमेरका पाहुना' },
  { id: 'offline', emoji: '📶', labelEn: 'Offline Banquet Halls', labelNe: 'अफलाइन पार्टी प्यालेस' },
  { id: 'privacy', emoji: '🔒', labelEn: 'Privacy & Security', labelNe: 'गोपनीयता र सुरक्षा' },
  { id: 'booking', emoji: '💍', labelEn: 'Booking & Pricing', labelNe: 'बुकिङ र प्याकेज' }
];

export interface ConciergeAction {
  labelEn: string;
  labelNe: string;
  route?: string;
  whatsapp?: boolean;
  waTextEn?: string;
  waTextNe?: string;
}

export interface ConciergeQA {
  id: string;
  topic: Exclude<ConciergeTopicId, 'all'>;
  emoji: string;
  featured?: boolean;
  qEn: string;
  qNe: string;
  aEn: string;
  aNe: string;
  keywords: string[];
  cta?: ConciergeAction;
}

export const CONCIERGE_QA: ConciergeQA[] = [
  {
    id: 'how-it-works',
    topic: 'how',
    emoji: '📱',
    featured: true,
    qEn: 'How does WedCam work at a wedding?',
    qNe: 'विवाहमा WedCam कसरी चल्छ?',
    aEn: 'Guests simply point their phone camera at your custom table QR card — no app store download, no sign-up, and no password.\n\nEvery candid photo flows straight into your private wedding album, ready for your review and live reception screen.',
    aNe: 'पाहुनाले टेबलमा राखिएको QR कार्ड स्क्यान गर्नेबित्तिकै सीधै निजी विवाह क्यामेरा खुल्छ — कुनै एप डाउनलोड वा लगइन चाहिँदैन।\n\nहरेक रमाइलो फोटो तपाईंको निजी विवाह एल्बममा जम्मा हुन्छ र हलको स्क्रिनमा लाइभ देखाउन सकिन्छ।',
    keywords: ['how', 'work', 'qr', 'scan', 'app', 'download', 'login', 'install', 'कसरी', 'क्यूआर', 'एप'],
    cta: {
      labelEn: 'Watch 40s Visual Tour',
      labelNe: '४० सेकेन्डको भिजुअल टुर हेर्नुहोस्',
      route: '/why'
    }
  },
  {
    id: 'elders-aunties',
    topic: 'elders',
    emoji: '🙏',
    featured: true,
    qEn: 'Can guests of every generation use it easily?',
    qNe: 'सबै उमेरका पाहुना र परिवारले सजिलै चलाउन सक्नुहुन्छ?',
    aEn: 'Yes — WedCam is built specifically for multi-generational weddings.\n\n• 1-tap family badges (no typing needed)\n• Friendly Nepali & English voice guidance\n• Big familiar shutter button + TikTok-style swipeable photo reel',
    aNe: 'हो! WedCam विशेषगरी सम्पूर्ण परिवारको लागि बनाइएको छ।\n\n• नाम टाइप नगरी एकै ट्यापमा परिवार छान्ने सुविधा\n• नेपाली र अंग्रेजी आवाजको सरल मार्गदर्शन\n• ठूलो क्यामेरा बटन र टिकटक जस्तै स्वाइप गरेर फोटो हेर्ने रील',
    keywords: ['elder', 'family', 'grandparent', 'parents', 'generation', 'easy', 'nepali', 'voice', 'परिवार', 'ज्येष्ठ', 'हजुरबुबा', 'हजुरआमा', 'सजिलो'],
    cta: {
      labelEn: 'See the Family-Friendly Experience',
      labelNe: 'परिवार-मैत्री अनुभव हेर्नुहोस्',
      route: '/why'
    }
  },
  {
    id: 'offline-halls',
    topic: 'offline',
    emoji: '📶',
    featured: true,
    qEn: 'What if banquet hall Wi-Fi drops?',
    qNe: 'पार्टी प्यालेसमा वाइफाइ नचले के हुन्छ?',
    aEn: 'WedCam works smoothly even with zero reception inside crowded banquet halls.\n\nEvery photo saves safely on the guest’s phone the instant they tap shutter, then automatically syncs in full HD as soon as Wi-Fi or mobile data returns.',
    aNe: 'भीडभाड भएको पार्टी प्यालेसमा इन्टरनेट नचले पनि WedCam बिना रोकटोक चल्छ।\n\nखिचिएको हरेक फोटो तुरुन्तै फोनमा सुरक्षित रहन्छ र वाइफाइ वा डाटा जोडिनेबित्तिकै आफैं फुल HD गुणस्तरमा अपलोड हुन्छ।',
    keywords: ['offline', 'wifi', 'wi-fi', 'internet', 'signal', 'banquet', 'hall', 'network', 'hd', 'quality', 'अफलाइन', 'वाइफाइ', 'इन्टरनेट']
  },
  {
    id: 'privacy-control',
    topic: 'privacy',
    emoji: '🔒',
    featured: true,
    qEn: 'Who can see our wedding photos?',
    qNe: 'हाम्रो विवाहका फोटो कसले हेर्न पाउँछन्?',
    aEn: 'Only your invited guests — and only when YOU are ready.\n\nEvery wedding gets a private encrypted link. Photos arrive privately to the couple first so you can curate out blurry or duplicate shots before publishing the shared gallery.',
    aNe: 'तपाईंले निमन्त्रणा गरेका पाहुनाले मात्र — र तपाईंले अनुमति दिएपछि मात्र।\n\nहरेक विवाहको निजी सुरक्षित लिंक हुन्छ। सबै फोटो पहिले जोडीकहाँ पुग्छन्, अनि तपाईंले छानेर प्रकाशित गरेपछि मात्र मुख्य एल्बम खुल्छ।',
    keywords: ['private', 'privacy', 'security', 'safe', 'who', 'public', 'curate', 'approve', 'गोपनीयता', 'निजी', 'सुरक्षित']
  },
  {
    id: 'face-search',
    topic: 'privacy',
    emoji: '🤳',
    featured: false,
    qEn: 'How does Private AI Face Search work?',
    qNe: 'निजी AI फेस सर्च कसरी चल्छ?',
    aEn: 'No more scrolling through 1,500 wedding photos to find yourself.\n\nEach guest takes one quick selfie after the event and privately pulls up every photo they appear in within seconds — with full one-tap delete control anytime.',
    aNe: 'हजारौं फोटोमा आफ्नो फोटो खोजेर हैरान हुनुपर्दैन।\n\nविवाहपछि पाहुनाले एउटा सानो सेल्फी लिनेबित्तिकै आफू देखिएका सबै फोटो केही सेकेन्डमै निजी रूपमा भेटाउँछन्।',
    keywords: ['face', 'selfie', 'ai', 'search', 'find', 'photos', 'अनुहार', 'सेल्फी', 'खोज्ने']
  },
  {
    id: 'filters-vintage',
    topic: 'elders',
    emoji: '🎞️',
    featured: false,
    qEn: 'What filters & fun modes are included?',
    qNe: 'कस्ता फिल्टर र रमाइला मोडहरू छन्?',
    aEn: 'Guests love our signature studio looks:\n\n• Warm 35mm Vintage Film with classic date stamp\n• Playful AR Dog Filter for cousins & friends\n• 4-Shot Photo Booth Strip\n• Direct Full-HD Phone Gallery Upload for Night Mode shots',
    aNe: 'पाहुनाहरूले मन पराउने विशेष स्टुडियो फिल्टरहरू:\n\n• मिति छाप सहितको क्लासिक ३५mm भिन्टेज फिल्म लुक\n• साथीभाइ र भाइबहिनीको लागि रमाइलो AR डग फिल्टर\n• ४-सट फोटो बुथ स्ट्रिप\n• फोन ग्यालरीबाट सिधै HD फोटो पठाउने सुविधा',
    keywords: ['filter', 'vintage', 'dog', 'booth', 'film', 'polaroid', 'night', 'फिल्टर', 'भिन्टेज', 'डग']
  },
  {
    id: 'projector-blessings',
    topic: 'how',
    emoji: '📽️',
    featured: false,
    qEn: 'Tell me about the Live Wall & Eternal Blessings',
    qNe: 'लाइभ प्रोजेक्टर स्क्रिन र अनन्त आशीर्वाद के हो?',
    aEn: 'Connect any banquet hall projector or TV to your private Live Wall link to stream approved candid shots in real time during the reception.\n\nGuests also leave heartfelt bilingual blessings & hearts in your Eternal Blessings keepsake book.',
    aNe: 'पार्टी प्यालेसको प्रोजेक्टर वा टिभीमा निजी लाइभ लिंक जोड्नेबित्तिकै विवाहका रमाइला पलहरू तुरुन्तै ठूलो स्क्रिनमा देखिन्छन्।\n\nसाथै पाहुनाहरूले तपाईंको लागि अनन्त आशीर्वाद र शुभकामना डिजिटल पुस्तकमा लेख्न सक्नुहुन्छ।',
    keywords: ['live', 'projector', 'tv', 'screen', 'wall', 'blessing', 'guestbook', 'heart', 'प्रोजेक्टर', 'स्क्रिन', 'आशीर्वाद']
  },
  {
    id: 'multi-day',
    topic: 'booking',
    emoji: '🪔',
    featured: false,
    qEn: 'Does it work for multi-day Nepali weddings?',
    qNe: 'के यो मेहेन्दी, स्वयंवर र रिसेप्सन सबै दिन चल्छ?',
    aEn: 'Absolutely! One WedCam studio album gracefully organizes Mehendi, Haldi, Swayamvar, Baraat, and Reception moments into clean ceremony chapters — all under one effortless table QR.',
    aNe: 'अवश्य! एउटै WedCam स्टुडियो एल्बमले मेहेन्दी, हल्दी, स्वयंवर, जन्ती र रिसेप्सन सबै दिनका तस्बिरलाई व्यवस्थित अध्यायमा समेट्छ।',
    keywords: ['multi', 'day', 'mehendi', 'haldi', 'swayamvar', 'baraat', 'reception', 'nepali', 'मेहेन्दी', 'स्वयंवर', 'रिसेप्सन', 'दिन']
  },
  {
    id: 'booking-pricing',
    topic: 'booking',
    emoji: '💬',
    featured: true,
    qEn: 'How do we book WedCam & check pricing?',
    qNe: 'WedCam कसरी बुक गर्ने र शुल्क कति लाग्छ?',
    aEn: 'Booking takes under 2 minutes on WhatsApp!\n\nMessage us your wedding dates and approximate guest count on 9768530353. We prepare your custom printable QR cards, private studio album, and live wall link before your big day.',
    aNe: 'ह्वाट्सएपबाट २ मिनेटमै बुकिङ गर्न सकिन्छ!\n\nआफ्नो विवाहको मिति र पाहुनाको अनुमानित संख्या ९७६८५३०३५३ मा पठाउनुहोस्। हामी तपाईंको लागि आकर्षक QR कार्ड, निजी स्टुडियो एल्बम र लाइभ स्क्रिन लिंक तयार गरिदिन्छौं।',
    keywords: ['price', 'pricing', 'cost', 'book', 'booking', 'package', 'rate', 'whatsapp', 'contact', 'phone', 'number', 'बुक', 'शुल्क', 'मूल्य', 'सम्पर्क'],
    cta: {
      labelEn: 'Chat on WhatsApp · 9768530353',
      labelNe: 'ह्वाट्सएपमा कुरा गर्नुहोस् · 9768530353',
      whatsapp: true,
      waTextEn: "Namaste WedCam! I'd like to check package pricing and availability for our wedding.",
      waTextNe: 'नमस्ते WedCam! म विवाहको प्याकेज शुल्क र उपलब्धता बुझ्न चाहन्छु।'
    }
  }
];

export function matchConciergeQuery(
  rawQuery: string,
  lang: 'en' | 'ne'
): { text: string; cta?: ConciergeAction; matchedId?: string } {
  const q = rawQuery.trim().toLowerCase();
  if (!q) {
    return {
      text:
        lang === 'ne'
          ? 'तलका कुनै पनि प्रश्न थिच्नुहोस् वा आफ्नो जिज्ञासा लेख्नुहोस्!'
          : 'Tap any quick question below or type anything about your wedding!'
    };
  }

  let bestItem: ConciergeQA | null = null;
  let bestScore = 0;

  for (const item of CONCIERGE_QA) {
    let score = 0;
    for (const kw of item.keywords) {
      if (q.includes(kw)) score += kw.length >= 4 ? 3 : 2;
    }
    const qText = (lang === 'ne' ? item.qNe : item.qEn).toLowerCase();
    for (const word of q.split(/\s+/)) {
      if (word.length >= 3 && qText.includes(word)) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      bestItem = item;
    }
  }

  if (bestItem && bestScore >= 2) {
    return {
      text: lang === 'ne' ? bestItem.aNe : bestItem.aEn,
      cta: bestItem.cta,
      matchedId: bestItem.id
    };
  }

  return {
    text:
      lang === 'ne'
        ? 'राम्रो प्रश्न! तपाईंको विवाहको मिति र विशेष आवश्यकताअनुसार तुरुन्तै जानकारी दिन हाम्रो स्टुडियो टोली ह्वाट्सएप (9768530353) मा सधैं तयार छ।'
        : 'Great question! Our wedding studio team can tailor an answer for your exact wedding date and guest count directly on WhatsApp (9768530353).',
    cta: {
      labelEn: 'Ask Our Team on WhatsApp · 9768530353',
      labelNe: 'ह्वाट्सएपमा टोलीलाई सोध्नुहोस् · 9768530353',
      whatsapp: true,
      waTextEn: `Namaste WedCam! I have a question about our wedding: "${rawQuery.trim()}"`,
      waTextNe: `नमस्ते WedCam! विवाहको बारेमा मेरो प्रश्न छ: "${rawQuery.trim()}"`
    }
  };
}
