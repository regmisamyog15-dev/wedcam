export interface VenueHighlight {
  id: string;
  name: string;
  area: string;
  capacity: string;
  vibe: string;
  thumbnailKeys: string[];
  gradient: string;
}

export interface NepalDistrictSeo {
  slug: string;
  name: string;
  nameNe: string;
  region: string;
  priority?: boolean;
  tagline: string;
  taglineNe: string;
  introLine1: string;
  introLine2: string;
  introLine1Ne: string;
  introLine2Ne: string;
  keyAreas: string[];
  thumbnailKeys: string[];
  gradient: string;
  venues: VenueHighlight[];
  photographerNote: string;
}

export interface LocalWeddingFaq {
  qEn: string;
  aEn: string;
  qNe: string;
  aNe: string;
}

export const CHITWAN_BHARATPUR_VENUES: VenueHighlight[] = [
  {
    id: 'chitwan-midtown-resort',
    name: 'Chitwan Midtown Resort (CMT)',
    area: 'Hakim Chowk, Bharatpur',
    capacity: 'Up to 2,500 guests',
    vibe: 'Grand town hall & multi-hall convention resort with spacious parking for royal receptions',
    thumbnailKeys: ['chitwan-venues', 'bharatpur-halls', 'party-palaces'],
    gradient: 'from-[#3D241E] via-[#7A4434] to-[#1D1D1F]'
  },
  {
    id: 'hotel-siraichuli',
    name: 'Hotel Siraichuli',
    area: 'Bharatpur Height, Chitwan',
    capacity: 'Up to 800 guests',
    vibe: 'Upscale luxury hotel banquet halls with ambient lighting, bridal suites & guest stay rooms',
    thumbnailKeys: ['bharatpur-halls', 'chitwan-venues', 'party-palaces'],
    gradient: 'from-[#1F2A3C] via-[#3A5373] to-[#141923]'
  },
  {
    id: 'rose-garden-party-palace',
    name: 'Rose Garden Party Palace',
    area: 'Mitra Marga, Bharatpur',
    capacity: '200–1,000 guests',
    vibe: 'Flexible indoor banquet halls, complete floral wedding decor & custom per-plate catering',
    thumbnailKeys: ['party-palaces', 'bharatpur-halls', 'chitwan-venues'],
    gradient: 'from-[#4A1F2D] via-[#8E3B52] to-[#1D161A]'
  },
  {
    id: 'smart-garden-bharatpur',
    name: 'Smart Garden',
    area: 'Basanta Chowk, Bharatpur',
    capacity: '40–1,000 guests',
    vibe: 'Modern multi-hall complex (Elephant, Rhino & Tiger Halls) right in central Bharatpur',
    thumbnailKeys: ['bharatpur-halls', 'party-palaces'],
    gradient: 'from-[#1D352B] via-[#336652] to-[#121D19]'
  },
  {
    id: 'parba-banquet',
    name: 'Parba Banquet & Events',
    area: 'Bharatpur-3 (Nazarman Marga)',
    capacity: '100–500 guests',
    vibe: 'Dual indoor halls (Hall A & B), garden lawn, dedicated 150-car & 200-bike parking',
    thumbnailKeys: ['bharatpur-halls', 'chitwan-venues'],
    gradient: 'from-[#33273D] via-[#674C7D] to-[#19151E]'
  },
  {
    id: 'atithi-party-palace',
    name: 'Atithi Party Palace',
    area: 'Bharatpur, Chitwan',
    capacity: '250–600 guests',
    vibe: 'Established indoor banquet hall paired with a landscaped outdoor evening reception garden',
    thumbnailKeys: ['party-palaces', 'bharatpur-halls'],
    gradient: 'from-[#422D1C] via-[#875C38] to-[#1E1712]'
  },
  {
    id: 'bar-peepal-party-palace',
    name: 'Bar Peepal Party Palace',
    area: 'Gaurigunj, Bharatpur',
    capacity: 'Up to 500 guests',
    vibe: 'Beloved family wedding, Swayamvar & reception banquet hall near core Bharatpur',
    thumbnailKeys: ['bharatpur-halls', 'party-palaces'],
    gradient: 'from-[#2A3323] via-[#536943] to-[#151A13]'
  },
  {
    id: 'chitrawati-banquet',
    name: 'Chitrawati Banquet & Leisure Centre',
    area: 'Kshetrapur, Narayangadh',
    capacity: '700–800 guests',
    vibe: 'Spacious AC banquet halls near the Narayani belt with generous guest parking',
    thumbnailKeys: ['chitwan-venues', 'party-palaces'],
    gradient: 'from-[#1D2D3A] via-[#2F5B78] to-[#101820]'
  },
  {
    id: 'hotel-star-chitwan',
    name: 'Hotel Star Chitwan & Star Banquet',
    area: 'Ratnanagar-1 (Tandi / Nippani)',
    capacity: '300–1,200 guests',
    vibe: '7 banquet halls, open glass garden hall, illuminated fountain & 45 AC guest rooms',
    thumbnailKeys: ['chitwan-venues', 'party-palaces'],
    gradient: 'from-[#3A2233] via-[#7A3F68] to-[#1B1219]'
  },
  {
    id: 'soaltee-westend-patihani',
    name: 'Soaltee Westend Resort',
    area: 'Patihani, Bharatpur',
    capacity: 'Up to 400 guests',
    vibe: 'Mangalam Hall & serene destination wedding resort surrounded by greenery',
    thumbnailKeys: ['chitwan-venues', 'bharatpur-halls'],
    gradient: 'from-[#23322D] via-[#3F6357] to-[#121A18]'
  },
  {
    id: 'sauraha-resorts',
    name: 'Hotel Jungle Crown & Park Safari Resort',
    area: 'Sauraha, Chitwan',
    capacity: '50–800 guests',
    vibe: 'Rapti riverfront luxury destination wedding lawns, cultural evenings & multi-day stays',
    thumbnailKeys: ['chitwan-venues', 'party-palaces'],
    gradient: 'from-[#2F2B1D] via-[#6B6138] to-[#191711]'
  },
  {
    id: 'gaindakot-banquets',
    name: 'Gaindakot Dolphin & Gaire Party Palace',
    area: 'Gaindakot (Narayani Bridge Corridor)',
    capacity: '200–600 guests',
    vibe: 'Accessible riverside & highway banquet halls serving greater Narayangadh & Gaindakot',
    thumbnailKeys: ['chitwan-venues', 'party-palaces'],
    gradient: 'from-[#212D38] via-[#3B5970] to-[#12181E]'
  }
];

export const NEPAL_DISTRICTS: NepalDistrictSeo[] = [
  {
    slug: 'chitwan',
    name: 'Chitwan',
    nameNe: 'चितवन',
    region: 'Bagmati Province · Priority Wedding Hub',
    priority: true,
    tagline: 'Grand multi-hall banquet resorts across Bharatpur, Narayangadh, Sauraha & Tandi',
    taglineNe: 'भरतपुर, नारायणगढ, सौराहा र टाँडीका उत्कृष्ट पार्टी प्यालेस र रिसोर्टहरू',
    introLine1:
      'Discover the top party palaces, luxury banquet halls, and destination wedding resorts across Chitwan — from Hakim Chowk and Bharatpur Height to Narayangadh, Tandi, and Sauraha.',
    introLine2:
      'Compare guest capacities from 150 to 2,500, parking convenience, and multi-day Mehendi-to-Reception options across Chitwan’s most trusted marriage halls.',
    introLine1Ne:
      'हाकिमचोक र भरतपुर हाइटदेखि नारायणगढ, टाँडी र सौराहासम्म चितवनका उत्कृष्ट पार्टी प्यालेस र विवाह हलहरू एकै ठाउँमा हेर्नुहोस्।',
    introLine2Ne:
      '१५० देखि २,५०० पाहुना क्षमता, पार्किङ र मेहेन्दीदेखि रिसेप्सनसम्मको सुविधाअनुसार आफ्नो विवाह स्थल छान्नुहोस्।',
    keyAreas: ['Bharatpur', 'Hakim Chowk', 'Bharatpur Height', 'Narayangadh', 'Ratnanagar / Tandi', 'Sauraha', 'Patihani', 'Gaindakot'],
    thumbnailKeys: ['chitwan-venues', 'party-palaces', 'bharatpur-halls'],
    gradient: 'from-[#5A2D22] via-[#9C5440] to-[#1C1615]',
    venues: CHITWAN_BHARATPUR_VENUES,
    photographerNote:
      'Chitwan couples frequently pair local Bharatpur & Narayangadh cinematic crews with WedCam QR table cards so every Baraat and reception table candid is saved instantly.'
  },
  {
    slug: 'bharatpur',
    name: 'Bharatpur',
    nameNe: 'भरतपुर',
    region: 'Chitwan · Metropolitan Wedding Hub',
    priority: true,
    tagline: 'Central Chitwan’s premier party palaces along Hakim Chowk, Basanta Chowk & Bharatpur Height',
    taglineNe: 'हाकिमचोक, बसन्तचोक र भरतपुर हाइट वरपरका प्रख्यात पार्टी प्यालेसहरू',
    introLine1:
      'Searching for the best party palace in Bharatpur? Explore central Bharatpur’s highest-capacity marriage halls, AC hotel banquets, and landscaped reception gardens.',
    introLine2:
      'Whether you are hosting an intimate 200-guest Swayamvar at Gaurigunj or a 2,500-guest grand reception at Hakim Chowk, Bharatpur offers venues for every wedding style.',
    introLine1Ne:
      'भरतपुरमा उत्कृष्ट पार्टी प्यालेस खोज्दै हुनुहुन्छ? हाकिमचोक, भरतपुर हाइट र बसन्तचोकका प्रमुख विवाह हल र बगैंचा भेन्युहरू यहाँ छन्।',
    introLine2Ne:
      '२०० पाहुनाको स्वयंवर होस् वा २,५०० पाहुनाको भव्य रिसेप्सन, भरतपुरमा हरेक शैलीको विवाहको लागि उपयुक्त हल उपलब्ध छन्।',
    keyAreas: ['Hakim Chowk', 'Bharatpur Height', 'Basanta Chowk', 'Mitra Marga', 'Gaurigunj', 'Jagritti Chowk', 'Yagyapuri', 'Patihani'],
    thumbnailKeys: ['bharatpur-halls', 'chitwan-venues', 'party-palaces'],
    gradient: 'from-[#28364A] via-[#4C688C] to-[#141A22]',
    venues: CHITWAN_BHARATPUR_VENUES.filter((v) =>
      ['chitwan-midtown-resort', 'hotel-siraichuli', 'rose-garden-party-palace', 'smart-garden-bharatpur', 'parba-banquet', 'atithi-party-palace', 'bar-peepal-party-palace', 'soaltee-westend-patihani'].includes(
        v.id
      )
    ),
    photographerNote:
      'Bharatpur wedding photographers book out months in advance during Mangsir and Magh — pairing them with WedCam ensures zero missed family candids across multi-hall venues.'
  },
  {
    slug: 'narayangadh',
    name: 'Narayangadh & Gaindakot',
    nameNe: 'नारायणगढ र गैंडाकोट',
    region: 'Chitwan · Narayani River Corridor',
    priority: true,
    tagline: 'Spacious AC banquets & riverside party palaces across Kshetrapur, Pulchowk & Gaindakot',
    taglineNe: 'क्षेत्रपुर, पुलचोक र गैंडाकोट क्षेत्रका फराकिलो एसी ब्याङ्क्वेट र पार्टी प्यालेसहरू',
    introLine1:
      'Explore popular banquet halls and party palaces in Narayangadh and Gaindakot with effortless access along the Narayani Bridge and East-West Highway corridor.',
    introLine2:
      'Ideal for large family gatherings needing strong air-conditioning, generous parking, and convenient routes for guests traveling from both Chitwan and Nawalpur.',
    introLine1Ne:
      'नारायणगढ र गैंडाकोट क्षेत्रका सहज पहुँच र फराकिलो पार्किङ भएका प्रमुख ब्याङ्क्वेट तथा पार्टी प्यालेसहरू हेर्नुहोस्।',
    introLine2Ne:
      'चितवन र नवलपुर दुवै तर्फबाट आउने पाहुनाहरूको लागि सजिलो र भव्य विवाह आयोजना गर्न यी स्थलहरू उत्तम छन्।',
    keyAreas: ['Kshetrapur', 'Pulchowk', 'Shahid Chowk', 'Gaindakot', 'Narayani Riverfront'],
    thumbnailKeys: ['chitwan-venues', 'party-palaces'],
    gradient: 'from-[#1F3542] via-[#3A657D] to-[#121C22]',
    venues: CHITWAN_BHARATPUR_VENUES.filter((v) =>
      ['chitrawati-banquet', 'gaindakot-banquets', 'parba-banquet', 'smart-garden-bharatpur'].includes(v.id)
    ),
    photographerNote:
      'Narayangadh wedding crews love the Narayani riverside golden hour — while WedCam captures every candid guest table shot inside the banquet hall.'
  },
  {
    slug: 'sauraha',
    name: 'Sauraha & Ratnanagar',
    nameNe: 'सौराहा र रत्ननगर',
    region: 'Chitwan · Destination Resort Belt',
    priority: true,
    tagline: 'Rapti riverside destination resorts & multi-hall garden banquets in Tandi and Sauraha',
    taglineNe: 'राप्ती किनारका डेस्टिनेसन रिसोर्ट र टाँडीका भव्य गार्डेन ब्याङ्क्वेटहरू',
    introLine1:
      'Plan a serene destination wedding in Sauraha or a grand multi-hall celebration in Ratnanagar (Tandi) surrounded by lush lawns, fountains, and resort stays.',
    introLine2:
      'Perfect for multi-day Mehendi, Haldi, pool-side Sangeet, and wedding receptions where guests stay together under one roof.',
    introLine1Ne:
      'सौराहाको शान्त डेस्टिनेसन रिसोर्ट वा रत्ननगर (टाँडी) को फराकिलो गार्डेन ब्याङ्क्वेटमा अविस्मरणीय विवाह आयोजना गर्नुहोस्।',
    introLine2Ne:
      'मेहेन्दी, हल्दी, संगीत र रिसेप्सन एकै रिसोर्टमा मनाउन चाहने परिवारहरूको लागि उत्कृष्ट रोजाइ।',
    keyAreas: ['Sauraha Rapti Riverside', 'Ratnanagar / Tandi', 'Nippani', 'Bachhauli'],
    thumbnailKeys: ['chitwan-venues', 'party-palaces'],
    gradient: 'from-[#2A3321] via-[#53693E] to-[#141911]',
    venues: CHITWAN_BHARATPUR_VENUES.filter((v) =>
      ['hotel-star-chitwan', 'sauraha-resorts', 'soaltee-westend-patihani'].includes(v.id)
    ),
    photographerNote:
      'Resort lawns in Sauraha can have patchy mobile data — WedCam’s offline-first camera saves every shot cleanly on guest phones and auto-syncs on resort Wi-Fi.'
  },
  {
    slug: 'kathmandu',
    name: 'Kathmandu',
    nameNe: 'काठमाडौं',
    region: 'Bagmati Province · Capital Valley',
    tagline: 'Signature banquets & heritage wedding venues across Gairidhara, Baluwatar, Golfutar & Naxal',
    taglineNe: 'गैरीधारा, बालुवाटार, गोल्फुटार र नक्सालका प्रख्यात ब्याङ्क्वेट र हेरिटेज भेन्युहरू',
    introLine1:
      'Find premier wedding venues and party palaces in Kathmandu — from grand chandelier ballrooms in Golfutar and Gairidhara to timeless heritage courtyards in Battisputali.',
    introLine2:
      'Plan smooth valley receptions with ample parking, indoor climate control, and curated multi-cuisine catering for 150 to 2,000+ guests.',
    introLine1Ne:
      'गोल्फुटार र गैरीधाराका भव्य ब्याङ्क्वेटदेखि बत्तीसपुतलीका ऐतिहासिक भेन्युसम्म काठमाडौंका शीर्ष विवाह स्थलहरू।',
    introLine2Ne:
      '१५० देखि २,०००+ पाहुनाको लागि पार्किङ र आधुनिक सुविधासम्पन्न विवाह हल छनोट गर्नुहोस्।',
    keyAreas: ['Gairidhara', 'Baluwatar', 'Golfutar', 'Lazimpat', 'Maharajgunj', 'Naxal', 'Battisputali'],
    thumbnailKeys: ['kathmandu-venues', 'party-palaces'],
    gradient: 'from-[#3B2621] via-[#7A493D] to-[#181312]',
    venues: [
      {
        id: 'taaj-palace-golfutar',
        name: 'Taaj Palace Banquet',
        area: 'Golfutar, Kathmandu',
        capacity: 'Up to 1,500 guests',
        vibe: '10,000 sq ft grand pillarless ballroom with royal stage lighting',
        thumbnailKeys: ['kathmandu-venues', 'party-palaces'],
        gradient: 'from-[#3B2621] via-[#7A493D] to-[#181312]'
      },
      {
        id: 'silver-oak-gairidhara',
        name: 'Silver Oak Banquet & Events Center',
        area: 'Gairidhara, Kathmandu',
        capacity: '400–1,200 guests',
        vibe: 'Iconic central Kathmandu wedding banquet known for curated menus & decor',
        thumbnailKeys: ['kathmandu-venues', 'party-palaces'],
        gradient: 'from-[#283340] via-[#4C647D] to-[#141A21]'
      },
      {
        id: 'dwarikas-hotel',
        name: "Dwarika's Hotel & Maya Manor",
        area: 'Battisputali & Naxal, Kathmandu',
        capacity: '150–350 guests',
        vibe: 'Intimate Newari heritage brick courtyards and boutique luxury celebrations',
        thumbnailKeys: ['kathmandu-venues', 'party-palaces'],
        gradient: 'from-[#4A251B] via-[#8F4A36] to-[#1C120F]'
      },
      {
        id: 'gokarna-forest-resort',
        name: 'Gokarna Forest Resort',
        area: 'Gokarna, Kathmandu',
        capacity: '300–1,000 guests',
        vibe: 'Lush forested destination wedding lawns just outside the city core',
        thumbnailKeys: ['kathmandu-venues', 'party-palaces'],
        gradient: 'from-[#1D3326] via-[#356348] to-[#111C15]'
      }
    ],
    photographerNote:
      'Basement and grand indoor ballrooms in Kathmandu often block cellular reception — WedCam lets guests snap all evening offline and view everything in one private album.'
  },
  {
    slug: 'lalitpur',
    name: 'Lalitpur',
    nameNe: 'ललितपुर',
    region: 'Bagmati Province · Patan Heritage & Modern Banquets',
    tagline: 'Boutique courtyards & grand banquets in Jawalakhel, Kupondole, Sanepa & Satdobato',
    taglineNe: 'जावलाखेल, कुपण्डोल, सानेपा र सातदोबाटोका आधुनिक ब्याङ्क्वेट र हेरिटेज भेन्युहरू',
    introLine1:
      'Browse Lalitpur’s favorite wedding halls and heritage courtyards across Jawalakhel, Kupondole, Sanepa, Satdobato, and Imadol.',
    introLine2:
      'From architectural boutique weddings to spacious family party palaces, Lalitpur blends Patan charm with modern hospitality.',
    introLine1Ne:
      'जावलाखेल, कुपण्डोल, सानेपा र सातदोबाटो वरपरका ललितपुरका लोकप्रिय विवाह हल र हेरिटेज भेन्युहरू।',
    introLine2Ne:
      'पाटनको मौलिक सुन्दरता र आधुनिक ब्याङ्क्वेट सुविधा दुवैको संयोजन।',
    keyAreas: ['Jawalakhel', 'Kupondole', 'Sanepa', 'Satdobato', 'Imadol', 'Patan'],
    thumbnailKeys: ['kathmandu-venues', 'party-palaces'],
    gradient: 'from-[#3D2434] via-[#7A4267] to-[#1A1218]',
    venues: [
      {
        id: 'majestic-grand-lalitpur',
        name: 'Majestic Grand Nepal',
        area: 'Lalitpur',
        capacity: '300–1,000 guests',
        vibe: 'Contemporary chandelier interiors & full-service wedding catering',
        thumbnailKeys: ['party-palaces', 'kathmandu-venues'],
        gradient: 'from-[#3D2434] via-[#7A4267] to-[#1A1218]'
      },
      {
        id: 'baber-mahal-patan',
        name: 'Baber Mahal Vilas & Patan Courtyards',
        area: 'Kupondole / Patan Corridor',
        capacity: '120–400 guests',
        vibe: 'Timeless neo-classical & heritage architectural backdrops for intimate vows',
        thumbnailKeys: ['party-palaces', 'kathmandu-venues'],
        gradient: 'from-[#4A2E1E] via-[#8F5B3D] to-[#1C1410]'
      }
    ],
    photographerNote:
      'Heritage courtyards in Lalitpur look breathtaking in WedCam’s built-in 35mm Vintage Film date-stamp mode.'
  },
  {
    slug: 'bhaktapur',
    name: 'Bhaktapur',
    nameNe: 'भक्तपुर',
    region: 'Bagmati Province · Radhe Radhe & Suryabinayak',
    tagline: 'High-capacity marriage palaces & Newari cultural wedding halls',
    taglineNe: 'राधेराधे र सूर्यविनायकका फराकिलो विवाह हल र नेवारी सांस्कृतिक भेन्युहरू',
    introLine1:
      'Explore Bhaktapur’s top wedding party palaces along the Radhe Radhe and Suryabinayak highway corridor with generous parking.',
    introLine2:
      'Well-suited for large traditional feasts and multi-generational family weddings across Bhaktapur and eastern Kathmandu Valley.',
    introLine1Ne:
      'राधेराधे र सूर्यविनायक कोरिडोरका फराकिलो पार्किङ भएका भक्तपुरका उत्कृष्ट पार्टी प्यालेसहरू।',
    introLine2Ne:
      'परम्परागत भोज र ठूला पारिवारिक उत्सवका लागि सहज र आकर्षक विवाह स्थलहरू।',
    keyAreas: ['Radhe Radhe', 'Suryabinayak', 'Thimi', 'Durbar Square Belt'],
    thumbnailKeys: ['party-palaces', 'kathmandu-venues'],
    gradient: 'from-[#4A241D] via-[#8C4537] to-[#1B1210]',
    venues: [
      {
        id: 'heritage-palace-bhaktapur',
        name: 'Heritage Palace',
        area: 'Radhe Radhe, Bhaktapur',
        capacity: 'Up to 900 guests',
        vibe: 'Grand modern banquet hall with spacious highway parking and stage setup',
        thumbnailKeys: ['party-palaces'],
        gradient: 'from-[#4A241D] via-[#8C4537] to-[#1B1210]'
      },
      {
        id: 'suryabinayak-heritage',
        name: 'Suryabinayak & Durbar Heritage Venues',
        area: 'Suryabinayak, Bhaktapur',
        capacity: '200–600 guests',
        vibe: 'Traditional Newari hospitality & open courtyard feasts',
        thumbnailKeys: ['party-palaces'],
        gradient: 'from-[#36281F] via-[#6E503C] to-[#181310]'
      }
    ],
    photographerNote:
      'Capture every traditional Bhaktapur bhoj moment and elder blessing in one shared bilingual album.'
  },
  {
    slug: 'pokhara',
    name: 'Pokhara',
    nameNe: 'पोखरा',
    region: 'Gandaki Province · Lakeside & Himalayan Views',
    tagline: 'Scenic Lakeside resorts, Sarangkot cliffs & high-capacity Pokhara event centers',
    taglineNe: 'लेकसाइड रिसोर्ट, सराङकोट र पोखराका आधुनिक इभेन्ट सेन्टरहरू',
    introLine1:
      'Discover Pokhara’s most celebrated wedding venues — from 1,500-guest party palaces to serene Lakeside and Sarangkot mountain-view resorts.',
    introLine2:
      'Ideal for both grand Kaski family receptions and picturesque destination weddings with Annapurna backdrops.',
    introLine1Ne:
      '१,५०० पाहुना अटाउने पार्टी प्यालेसदेखि लेकसाइड र सराङकोटका रमणीय रिसोर्टसम्म पोखराका प्रमुख विवाह स्थलहरू।',
    introLine2Ne:
      'अन्नपूर्ण हिमश्रृङ्खलाको दृश्यसहितको डेस्टिनेसन विवाह र भव्य पारिवारिक रिसेप्सनका लागि उत्कृष्ट।',
    keyAreas: ['Lakeside', 'Pokhara-14', 'Sarangkot', 'New Road', 'Prithvi Chowk'],
    thumbnailKeys: ['pokhara-venues', 'party-palaces'],
    gradient: 'from-[#1B3347] via-[#34658C] to-[#0F1A24]',
    venues: [
      {
        id: 'pokhara-event-center',
        name: 'Pokhara Event Center',
        area: 'Pokhara, Kaski',
        capacity: '300–1,200 guests',
        vibe: 'Modern architectural halls with EV-ready parking & grand stage setup',
        thumbnailKeys: ['pokhara-venues', 'party-palaces'],
        gradient: 'from-[#1B3347] via-[#34658C] to-[#0F1A24]'
      },
      {
        id: 'swagatam-party-palace',
        name: 'Swagatam Party Palace',
        area: 'Pokhara-14',
        capacity: 'Up to 1,500 guests',
        vibe: 'Large-scale banquet halls & open lawns built for grand Kaski receptions',
        thumbnailKeys: ['pokhara-venues', 'party-palaces'],
        gradient: 'from-[#2A2B45] via-[#515487] to-[#141521]'
      },
      {
        id: 'barahi-temple-tree',
        name: 'Hotel Barahi & Temple Tree Resort',
        area: 'Lakeside, Pokhara',
        capacity: '100–450 guests',
        vibe: 'Boutique Lakeside lawns & resort stays for intimate destination weddings',
        thumbnailKeys: ['pokhara-venues', 'party-palaces'],
        gradient: 'from-[#1F3A36] via-[#386E66] to-[#111E1C]'
      }
    ],
    photographerNote:
      'Destination guests flying into Pokhara love taking one selfie after the reception to download every photo of themselves immediately.'
  },
  {
    slug: 'butwal',
    name: 'Butwal & Tilottama',
    nameNe: 'बुटवल र तिलोत्तमा',
    region: 'Lumbini Province · Rupandehi',
    tagline: 'Five-star wedding resorts & multi-lawn party palaces across Sukhanagar & Manigram',
    taglineNe: 'सुखानगर र मणिग्राम क्षेत्रका पाँचतारे रिसोर्ट र फराकिलो पार्टी प्यालेसहरू',
    introLine1:
      'Explore top party palaces and luxury wedding resorts in Butwal, Manigram, and Tilottama for grand Lumbini celebrations.',
    introLine2:
      'From 1,000+ guest multi-lawn resorts to modern AC hotel ballrooms, Rupandehi delivers effortless big-wedding scale.',
    introLine1Ne:
      'बुटवल, मणिग्राम र तिलोत्तमाका भव्य पार्टी प्यालेस तथा लक्जरी वेडिङ रिसोर्टहरू।',
    introLine2Ne:
      '१,०००+ पाहुना क्षमताका गार्डेन रिसोर्ट र आधुनिक एसी बलरुमहरू।',
    keyAreas: ['Sukhanagar', 'Manigram', 'Tilottama', 'Traffic Chowk', 'Bhairahawa Corridor'],
    thumbnailKeys: ['party-palaces'],
    gradient: 'from-[#3D2E1D] via-[#7A5B39] to-[#1A1510]',
    venues: [
      {
        id: 'hyatt-place-butwal',
        name: 'Hyatt Place Butwal',
        area: 'Sukhanagar, Butwal',
        capacity: '200–700 guests',
        vibe: 'Upscale international hotel ballroom & modern guest accommodations',
        thumbnailKeys: ['party-palaces'],
        gradient: 'from-[#222F3D] via-[#405975] to-[#11171F]'
      },
      {
        id: 'dreamland-gold-manigram',
        name: 'Dreamland Gold Resort & Tiger Palace',
        area: 'Manigram / Tilottama, Rupandehi',
        capacity: '400–1,500+ guests',
        vibe: 'Expansive multi-lawn destination wedding resorts & luxury banquet suites',
        thumbnailKeys: ['party-palaces'],
        gradient: 'from-[#3D2E1D] via-[#7A5B39] to-[#1A1510]'
      },
      {
        id: 'saino-party-palace',
        name: 'Saino Party Palace & Manigram Bishram Batika',
        area: 'Butwal / Manigram',
        capacity: '250–800 guests',
        vibe: 'Trusted local wedding party palaces with full catering & floral stages',
        thumbnailKeys: ['party-palaces'],
        gradient: 'from-[#2B3626] via-[#536949] to-[#141A12]'
      }
    ],
    photographerNote:
      'Multi-day Rupandehi weddings with large Baraats pair effortlessly with WedCam’s ceremony tabs for Mehendi, Swayamvar, and Reception.'
  },
  {
    slug: 'biratnagar',
    name: 'Biratnagar',
    nameNe: 'विराटनगर',
    region: 'Koshi Province · Morang',
    tagline: 'Luxury AC banquet halls & wedding resorts across Kanchanbari and Tintoliya',
    taglineNe: 'कञ्चनबारी र तिनटोलियाका आधुनिक एसी ब्याङ्क्वेट र वेडिङ रिसोर्टहरू',
    introLine1:
      'Find air-conditioned party palaces and modern wedding resorts in Biratnagar across Kanchanbari, Tintoliya, and Main Road.',
    introLine2:
      'Built for vibrant eastern Nepal receptions with spacious indoor halls, generator backups, and generous guest hospitality.',
    introLine1Ne:
      'कञ्चनबारी, तिनटोलिया र मेनरोड क्षेत्रका विराटनगरका प्रमुख एसी पार्टी प्यालेस र रिसोर्टहरू।',
    introLine2Ne:
      'पूर्वी नेपालका भव्य विवाह र रिसेप्सनका लागि आधुनिक सुविधासम्पन्न विवाह हलहरू।',
    keyAreas: ['Kanchanbari', 'Tintoliya', 'Main Road', 'Bargachhi'],
    thumbnailKeys: ['party-palaces'],
    gradient: 'from-[#3A2229] via-[#784252] to-[#1A1114]',
    venues: [
      {
        id: 'city-palace-biratnagar',
        name: 'City Palace and Resort',
        area: 'Biratnagar, Morang',
        capacity: '300–1,000 guests',
        vibe: 'Luxury AC banquet halls with modern stage lighting & courtyard space',
        thumbnailKeys: ['party-palaces'],
        gradient: 'from-[#3A2229] via-[#784252] to-[#1A1114]'
      },
      {
        id: 'prathmesh-biratnagar',
        name: 'Prathmesh Party Palace',
        area: 'Kanchanbari, Biratnagar',
        capacity: '250–700 guests',
        vibe: 'Popular family wedding hall with flexible catering & parking',
        thumbnailKeys: ['party-palaces'],
        gradient: 'from-[#24323D] via-[#466378] to-[#12181E]'
      }
    ],
    photographerNote:
      'Keep every cousin selfie and family blessing from your Biratnagar reception live on the hall projector wall.'
  },
  {
    slug: 'dharan',
    name: 'Dharan',
    nameNe: 'धरान',
    region: 'Koshi Province · Sunsari',
    tagline: 'Stylish banquet halls along Ratna Road, Punya Marg & Bhanu Chowk',
    taglineNe: 'रत्न रोड, पुण्य मार्ग र भानुचोकका आकर्षक ब्याङ्क्वेट हलहरू',
    introLine1:
      'Explore Dharan’s top wedding venues and party palaces around Ratna Road, Dharan-5, and Bhanu Chowk.',
    introLine2:
      'Celebrate intimate cultural ceremonies or lively hilltop receptions with stylish interiors and warm hospitality.',
    introLine1Ne:
      'रत्न रोड, धरान-५ र भानुचोक वरपरका धरानका उत्कृष्ट पार्टी प्यालेस र ब्याङ्क्वेट हलहरू।',
    introLine2Ne:
      'सांस्कृतिक विवाह र रमाइलो पारिवारिक रिसेप्सनको लागि आकर्षक स्थलहरू।',
    keyAreas: ['Ratna Road', 'Punya Marg (Dharan-5)', 'Bhanu Chowk', 'Putali Line'],
    thumbnailKeys: ['party-palaces'],
    gradient: 'from-[#1F3530] via-[#3A695E] to-[#101C19]',
    venues: [
      {
        id: 'sukunda-banquet-dharan',
        name: 'Sukunda Banquet & White Elegance Palace',
        area: 'Ratna Road & Punya Marg, Dharan',
        capacity: '200–700 guests',
        vibe: 'Elegant wedding halls with crisp decor & convenient central access',
        thumbnailKeys: ['party-palaces'],
        gradient: 'from-[#1F3530] via-[#3A695E] to-[#101C19]'
      },
      {
        id: 'dharan-kitchen-banquet',
        name: 'Hotel Dharan Kitchen',
        area: 'Bhanu Chowk, Dharan',
        capacity: '150–450 guests',
        vibe: 'Beloved culinary venue for family receptions & engagement dinners',
        thumbnailKeys: ['party-palaces'],
        gradient: 'from-[#3B2A1E] via-[#78543B] to-[#1A1410]'
      }
    ],
    photographerNote:
      'Dharan weddings are famous for vibrant music and family dancing — WedCam captures every candid dance-floor angle.'
  },
  {
    slug: 'itahari',
    name: 'Itahari',
    nameNe: 'इटहरी',
    region: 'Koshi Province · Sunsari',
    tagline: 'Upscale hotel ballrooms & East-West Highway banquet palaces',
    taglineNe: 'पूर्व-पश्चिम राजमार्ग र इटहरीका आधुनिक होटल बलरुम तथा पार्टी प्यालेसहरू',
    introLine1:
      'Discover modern wedding venues in Itahari including upscale hotel ballrooms and spacious highway banquet palaces.',
    introLine2:
      'Centrally positioned for guests arriving from Biratnagar, Dharan, Inaruwa, and Jhapa.',
    introLine1Ne:
      'इटहरीका आधुनिक होटल बलरुम र फराकिलो राजमार्ग पार्टी प्यालेसहरू हेर्नुहोस्।',
    introLine2Ne:
      'विराटनगर, धरान र झापाबाट आउने पाहुनाहरूको लागि सबैभन्दा पायक पर्ने विवाह केन्द्र।',
    keyAreas: ['Itahari Chowk', 'East-West Highway Corridor', 'Tarahara Belt'],
    thumbnailKeys: ['party-palaces'],
    gradient: 'from-[#282B42] via-[#4D5380] to-[#141521]',
    venues: [
      {
        id: 'ramada-itahari',
        name: 'Ramada by Wyndham Itahari (Regalia Hall)',
        area: 'Itahari, Sunsari',
        capacity: '250–800 guests',
        vibe: 'Five-star ballroom, luxury suites & seamless banquet hospitality',
        thumbnailKeys: ['party-palaces'],
        gradient: 'from-[#282B42] via-[#4D5380] to-[#141521]'
      }
    ],
    photographerNote:
      'Make your Itahari reception unforgettable by streaming approved guest photos live onto the Regalia Hall screen.'
  },
  {
    slug: 'hetauda',
    name: 'Hetauda',
    nameNe: 'हेटौंडा',
    region: 'Bagmati Province · Makwanpur',
    tagline: 'Trusted wedding party palaces & guest-house halls near Jana Marg and Ward 4',
    taglineNe: 'जनमार्ग र वडा नं ४ वरपरका हेटौंडाका भरपर्दा पार्टी प्यालेसहरू',
    introLine1:
      'Compare Hetauda’s well-known party palaces and guest-house banquet halls across Ward 4, Jana Marg, and central Makwanpur.',
    introLine2:
      'Conveniently located between Chitwan and Kathmandu for families hosting multi-day ceremonies and vegetarian or multi-cuisine feasts.',
    introLine1Ne:
      'हेटौंडा वडा नं ४ र जनमार्ग वरपरका प्रमुख पार्टी प्यालेस तथा अतिथि गृह ब्याङ्क्वेटहरू।',
    introLine2Ne:
      'चितवन र काठमाडौं बीचका परिवारहरूको लागि सहज र व्यवस्थित विवाह स्थलहरू।',
    keyAreas: ['Ward 4 (Jana Marg)', 'Buddha Chowk', 'Hetauda Highway Belt'],
    thumbnailKeys: ['party-palaces', 'chitwan-venues'],
    gradient: 'from-[#2A3828] via-[#4F6B4B] to-[#141A13]',
    venues: [
      {
        id: 'hetauda-party-palace',
        name: 'Hetauda Party Palace & Sagarmatha Banquet',
        area: 'Ward 4 (Jana Marg), Hetauda',
        capacity: '200–700 guests',
        vibe: 'Spacious wedding halls with dedicated catering & overnight family rooms',
        thumbnailKeys: ['party-palaces'],
        gradient: 'from-[#2A3828] via-[#4F6B4B] to-[#141A13]'
      }
    ],
    photographerNote:
      'Guests traveling between Hetauda and Bharatpur can scan one QR card and keep every ceremony memory synced in HD.'
  },
  {
    slug: 'birgunj',
    name: 'Birgunj',
    nameNe: 'वीरगञ्ज',
    region: 'Madhesh Province · Parsa',
    tagline: 'Grand Madhesh wedding halls across Adarshnagar & Ranighat',
    taglineNe: 'आदर्शनगर र रानीघाटका भव्य विवाह हल र पार्टी प्यालेसहरू',
    introLine1:
      'Browse Birgunj’s premier marriage halls and hotel party palaces across Adarshnagar and Ranighat.',
    introLine2:
      'Tailored for festive multi-day celebrations with high-capacity dining halls, vibrant lighting, and comfortable guest rooms.',
    introLine1Ne:
      'आदर्शनगर र रानीघाट क्षेत्रका वीरगञ्जका प्रमुख विवाह हल र होटल पार्टी प्यालेसहरू।',
    introLine2Ne:
      'भव्य पारिवारिक उत्सव र बहु-दिवसीय विवाहको लागि फराकिलो र सुविधासम्पन्न स्थलहरू।',
    keyAreas: ['Adarshnagar', 'Ranighat', 'Ghantaghar Belt'],
    thumbnailKeys: ['party-palaces'],
    gradient: 'from-[#4A291C] via-[#8C4D35] to-[#1C120E]',
    venues: [
      {
        id: 'birgunj-town-hall',
        name: 'Town Hall Party Palace, Peace Garden & Bindwasini',
        area: 'Adarshnagar & Ranighat, Birgunj',
        capacity: '300–1,000 guests',
        vibe: 'Established marriage halls & hotel lawns built for lively large-scale weddings',
        thumbnailKeys: ['party-palaces'],
        gradient: 'from-[#4A291C] via-[#8C4D35] to-[#1C120E]'
      }
    ],
    photographerNote:
      'From Tilak and Sangeet to the main wedding night, organize all Birgunj celebrations under one private WedCam QR.'
  },
  {
    slug: 'nepalgunj',
    name: 'Nepalgunj',
    nameNe: 'नेपालगञ्ज',
    region: 'Lumbini Province · Banke',
    tagline: 'Grand hotel ballrooms & AC marriage palaces along DSP Marg and Surkhet Road',
    taglineNe: 'डिएसपी मार्ग र सुर्खेत रोडका भव्य होटल बलरुम र एसी विवाह हलहरू',
    introLine1:
      'Explore Nepalgunj’s finest luxury hotel ballrooms and air-conditioned party palaces for royal Banke weddings.',
    introLine2:
      'Featuring generous indoor AC capacity, poolside lawns, and premium guest hospitality across western Nepal.',
    introLine1Ne:
      'नेपालगञ्जका लक्जरी होटल बलरुम र एसी पार्टी प्यालेसहरू एकै ठाउँमा हेर्नुहोस्।',
    introLine2Ne:
      'पश्चिम नेपालका भव्य विवाह र रिसेप्सनको लागि उत्कृष्ट आतिथ्यता।',
    keyAreas: ['DSP Marg', 'Surkhet Road', 'Dhamboji', 'Karkando'],
    thumbnailKeys: ['party-palaces'],
    gradient: 'from-[#3B2330] via-[#75445E] to-[#1A1116]',
    venues: [
      {
        id: 'sneha-soaltee-nepalgunj',
        name: 'Hotel Sneha Royal Taaj & Soaltee Westend Premier',
        area: 'Nepalgunj, Banke',
        capacity: '280–900 guests',
        vibe: 'Bheri Grand Ballroom, luxury resort lawns & five-star wedding catering',
        thumbnailKeys: ['party-palaces'],
        gradient: 'from-[#3B2330] via-[#75445E] to-[#1A1116]'
      },
      {
        id: 'diamond-majestic-nepalgunj',
        name: 'Diamond Palace Lords Plaza & Majestic Party Palace',
        area: 'DSP Marg, Nepalgunj',
        capacity: '250–700 guests',
        vibe: 'Modern AC halls & dependable event spaces for multi-day weddings',
        thumbnailKeys: ['party-palaces'],
        gradient: 'from-[#22303C] via-[#415C73] to-[#11171D]'
      }
    ],
    photographerNote:
      'Ensure zero lost memories across grand Nepalgunj banquet halls with instant offline QR photo sharing.'
  },
  {
    slug: 'janakpur',
    name: 'Janakpur',
    nameNe: 'जनकपुर',
    region: 'Madhesh Province · Dhanusha',
    tagline: 'Mithila heritage hospitality & modern luxury wedding banquets',
    taglineNe: 'मिथिला संस्कृति र आधुनिक सुविधासम्पन्न जनकपुरका विवाह ब्याङ्क्वेटहरू',
    introLine1:
      'Discover Janakpur’s top wedding banquets and luxury hotels blending timeless Mithila wedding heritage with modern comfort.',
    introLine2:
      'Perfect for vibrant multi-day Mithila rituals, large family feasts, and out-of-town guest stays.',
    introLine1Ne:
      'मिथिलाको सांस्कृतिक गरिमा र आधुनिक सुविधा भएका जनकपुरका प्रमुख विवाह ब्याङ्क्वेट र होटलहरू।',
    introLine2Ne:
      'परम्परागत मिथिला विवाह र भव्य पारिवारिक भोजका लागि आदर्श स्थल।',
    keyAreas: ['Janaki Mandir Corridor', 'Ramananda Chowk', 'Station Road'],
    thumbnailKeys: ['party-palaces'],
    gradient: 'from-[#4D2A19] via-[#945130] to-[#1E120C]',
    venues: [
      {
        id: 'mithila-banquet-janakpur',
        name: 'Mithila Banquet, Hotel Sita Sharan & Janakpur Inn',
        area: 'Janakpurdham, Dhanusha',
        capacity: '250–900 guests',
        vibe: 'Regal Mithila hospitality, spacious mandap setups & overnight guest comfort',
        thumbnailKeys: ['party-palaces'],
        gradient: 'from-[#4D2A19] via-[#945130] to-[#1E120C]'
      }
    ],
    photographerNote:
      'Preserve every vibrant Mithila ritual and family Aashirwad in WedCam’s bilingual keepsake album.'
  },
  {
    slug: 'dhangadhi',
    name: 'Dhangadhi',
    nameNe: 'धनगढी',
    region: 'Sudurpashchim Province · Kailali',
    tagline: 'Spacious marriage palaces & modern reception halls along Satya Marg',
    taglineNe: 'सत्य मार्ग र धनगढीका फराकिलो विवाह हल र पार्टी प्यालेसहरू',
    introLine1:
      'Find trusted wedding halls and party palaces in Dhangadhi serving families across Kailali and Sudurpashchim.',
    introLine2:
      'Equipped with spacious banquet seating, stage decoration options, and convenient city access.',
    introLine1Ne:
      'कैलाली र सुदूरपश्चिमका परिवारहरूको लागि धनगढीका उत्कृष्ट पार्टी प्यालेस र विवाह हलहरू।',
    introLine2Ne:
      'फराकिलो सिटिङ र आकर्षक स्टेज सजावटसहितको आधुनिक विवाह स्थल।',
    keyAreas: ['Satya Marg', 'Chauraha', 'Hasanpur'],
    thumbnailKeys: ['party-palaces'],
    gradient: 'from-[#1F343D] via-[#3A6578] to-[#10191E]',
    venues: [
      {
        id: 'om-riddhi-dhangadhi',
        name: 'Om Palace & Riddhi-Siddhi Party Palace',
        area: 'Satya Marg, Dhangadhi',
        capacity: '250–800 guests',
        vibe: 'Popular Sudurpashchim banquet venues for joyful weddings & receptions',
        thumbnailKeys: ['party-palaces'],
        gradient: 'from-[#1F343D] via-[#3A6578] to-[#10191E]'
      }
    ],
    photographerNote:
      'Give every guest in Dhangadhi one-tap camera access with zero app store downloads.'
  },
  {
    slug: 'damak',
    name: 'Damak & Jhapa',
    nameNe: 'दमक र झापा',
    region: 'Koshi Province · Jhapa',
    tagline: 'Event-ready party palaces near Damak Bus Park & Damak-8',
    taglineNe: 'दमक बसपार्क र दमक-८ वरपरका आधुनिक पार्टी प्यालेसहरू',
    introLine1:
      'Browse popular wedding halls and event-ready party palaces in Damak and Jhapa for joyful eastern Nepal celebrations.',
    introLine2:
      'Featuring full event management, spacious reception halls, and easy highway access for arriving family groups.',
    introLine1Ne:
      'पूर्वी नेपालको दमक र झापा क्षेत्रका लोकप्रिय पार्टी प्यालेस र इभेन्ट म्यानेजमेन्ट हलहरू।',
    introLine2Ne:
      'सहज राजमार्ग पहुँच र भव्य रिसेप्सन सजावटसहितका विवाह स्थलहरू।',
    keyAreas: ['Bus Park Belt', 'Damak-8', 'Birtamode Corridor'],
    thumbnailKeys: ['party-palaces'],
    gradient: 'from-[#283322] via-[#4D6342] to-[#131911]',
    venues: [
      {
        id: 'cosmic-damak',
        name: 'Cosmic Party Palace & New Damak Party Palace',
        area: 'Bus Park & Damak-8, Jhapa',
        capacity: '250–800 guests',
        vibe: 'Full-service party palaces with stage lighting, catering & ample seating',
        thumbnailKeys: ['party-palaces'],
        gradient: 'from-[#283322] via-[#4D6342] to-[#131911]'
      }
    ],
    photographerNote:
      'Pair your Jhapa wedding crew with WedCam so every guest takes home their own HD portraits effortlessly.'
  }
];

export const PHOTOGRAPHER_TIERS = [
  {
    tierEn: 'Local Ceremony Photographer',
    tierNe: 'स्थानीय समारोह फोटोग्राफर',
    priceRange: 'NPR 18,000 – 40,000 / day',
    includesEn: 'Single photographer covering core rituals, stage portraits, and 200–300 edited photos.',
    includesNe: 'मुख्य विवाह संस्कार, स्टेज पोर्ट्रेट र २००–३०० एडिटेड फोटो।',
    gapEn: 'One photographer cannot be at 25 banquet tables at the same time — WedCam fills every candid gap.'
  },
  {
    tierEn: 'Full-Day Studio Crew',
    tierNe: 'पूर्ण-दिवसीय स्टुडियो टोली',
    priceRange: 'NPR 50,000 – 1,00,000',
    includesEn: 'Lead photographer + assistant, 500+ edited photos, printed album & 3–5 min highlight reel.',
    includesNe: 'मुख्य फोटोग्राफर र सहायक, ५००+ फोटो, प्रिन्टेड एल्बम र हाइलाइट भिडियो।',
    gapEn: 'Final studio delivery takes 4–8 weeks — WedCam gives you 1,000+ guest photos live the very same night.'
  },
  {
    tierEn: 'Multi-Day Cinematic Production',
    tierNe: 'बहु-दिवसीय सिनेम्याटिक प्रोडक्सन',
    priceRange: 'NPR 1,00,000 – 3,00,000+',
    includesEn: 'Mehendi, Haldi, Swayamvar & Reception coverage with 2–3 photographers, cinema crew & drone.',
    includesNe: 'मेहेन्दी, हल्दी, स्वयंवर र रिसेप्सनको मल्टि-क्यामेरा र ड्रोन कभरेज।',
    gapEn: 'Even top cinema crews stay focused on the couple — WedCam captures your family, loved ones, friends, and behind-the-scenes joy.'
  }
];

export const NEPAL_HALL_CHECKLIST = [
  {
    en: 'Confirm indoor hall vs. outdoor lawn capacity (300–1,200+ guests typical in Nepal)',
    ne: 'इन्डोर हल र बाहिरी गार्डेन क्षमता यकिन गर्नुहोस् (सामान्यतया ३००–१,२००+ पाहुना)'
  },
  {
    en: 'Verify dedicated car & motorbike parking (especially near Hakim Chowk, Bharatpur Height & Narayangadh)',
    ne: 'गाडी र बाइक पार्किङ सुविधा जाँच गर्नुहोस् (विशेषगरी हाकिमचोक, भरतपुर हाइट र नारायणगढमा)'
  },
  {
    en: 'Check per-plate buffet inclusions vs. separate hall rental, AC/generator & stage decor fees',
    ne: 'पर-प्लेट प्याकेजमा हल भाडा, एसी/जेनेरेटर र स्टेज सजावट समावेश छ कि छैन स्पष्ट गर्नुहोस्'
  },
  {
    en: 'Book peak Lagan dates (Mangsir, Magh, Falgun, Baisakh–Jestha) 3–6 months ahead',
    ne: 'मंसिर, माघ, फागुन र वैशाख–जेठको लगनको लागि ३–६ महिना अगावै बुकिङ गर्नुहोस्'
  },
  {
    en: 'Place WedCam QR table cards on every dining table so guests snap offline even when hall Wi-Fi drops',
    ne: 'हरेक टेबलमा WedCam QR कार्ड राख्नुहोस् ताकि वाइफाइ कमजोर हुँदा पनि सबै पाहुनाका फोटो सुरक्षित रहून्'
  }
];

export const NEPAL_WEDDING_FAQS: LocalWeddingFaq[] = [
  {
    qEn: 'When should we book a party palace in Chitwan, Bharatpur, or across Nepal?',
    aEn: 'Peak wedding lagan months (Mangsir, Magh, Falgun, and Baisakh–Jestha) sell out 3 to 6 months in advance across Chitwan, Bharatpur, Kathmandu, and Pokhara. Once your Saait date is confirmed, lock in your banquet hall early.',
    qNe: 'चितवन, भरतपुर वा नेपालमा पार्टी प्यालेस कहिले बुक गर्नुपर्छ?',
    aNe: 'मंसिर, माघ, फागुन र वैशाख–जेठ जस्ता लगनका महिनामा ३ देखि ६ महिना अगावै पार्टी प्यालेस बुक भइसक्छन्। साइत पक्का हुनेबित्तिकै हल बुक गर्नु उत्तम हुन्छ।'
  },
  {
    qEn: 'How do party palaces in Bharatpur and Nepal price wedding bookings?',
    aEn: 'Most party palaces charge per-plate buffet packages that include standard hall seating and basic lighting, while resorts and luxury hotels may itemize hall rental, floral mandap decor, and generator/AC charges separately.',
    qNe: 'भरतपुर र नेपालका पार्टी प्यालेसको शुल्क कसरी निर्धारण हुन्छ?',
    aNe: 'धेरैजसो पार्टी प्यालेसले पर-प्लेट खाना प्याकेजमा सामान्य हल र सिटिङ समावेश गर्छन्, जबकि होटल र रिसोर्टमा हल भाडा, सजावट र एसी शुल्क छुट्टै हुन सक्छ।'
  },
  {
    qEn: 'What capacity and facilities should we check before finalizing a banquet hall?',
    aEn: 'Always verify indoor vs. lawn guest capacity, dedicated car and motorbike parking (crucial around Hakim Chowk, Bharatpur Height, and Narayangadh), silent generator backup, bridal green room, and projector/screen hookups for live wedding photo walls.',
    qNe: 'ब्याङ्क्वेट हल पक्का गर्नुअघि के-के सुविधा जाँच गर्नुपर्छ?',
    aNe: 'पाहुना क्षमता, कार तथा बाइक पार्किङ, जेनेरेटर ब्याकअप, बेहुला-बेहुली कक्ष, र लाइभ फोटो स्क्रिनको लागि प्रोजेक्टर सुविधा अनिवार्य जाँच गर्नुहोस्।'
  },
  {
    qEn: 'How can guests share wedding photos inside low-signal banquet halls?',
    aEn: 'Place WedCam QR table cards on every reception table. Guests scan with their phone camera (zero app store download, zero login), snap photos offline even when hall Wi-Fi drops, and photos auto-sync into your private album with Private AI Face Search.',
    qNe: 'कमजोर नेटवर्क भएको पार्टी प्यालेसमा पाहुनाले फोटो कसरी सेयर गर्न सक्छन्?',
    aNe: 'हरेक टेबलमा WedCam QR कार्ड राख्नुहोस्। पाहुनाले बिना एप र बिना लगइन अफलाइनमै फोटो खिच्न सक्छन् र पछि स्वचालित रूपमा तपाईंको निजी एल्बममा HD गुणस्तरमा जम्मा हुन्छ।'
  },
  {
    qEn: 'Do we still need a wedding photographer if we book WedCam?',
    aEn: 'Yes! Your professional photographer captures formal portraits, rituals, and cinematic reels, while WedCam turns every guest into a candid photographer so you receive 1,000+ authentic moments from every table the very same night instead of waiting 6 weeks.',
    qNe: 'WedCam लिएपछि पनि वेडिङ फोटोग्राफर चाहिन्छ?',
    aNe: 'हो! व्यावसायिक फोटोग्राफरले औपचारिक पोर्ट्रेट र भिडियो खिच्नुहुन्छ, जबकि WedCam ले हरेक पाहुनाको नजरबाट १,०००+ अनौपचारिक पल त्यही रात एल्बममा जम्मा गरिदिन्छ।'
  }
];

export function findDistrictBySlug(slug?: string): NepalDistrictSeo | undefined {
  if (!slug) return undefined;
  const clean = slug.trim().toLowerCase();
  return NEPAL_DISTRICTS.find((d) => d.slug === clean);
}
