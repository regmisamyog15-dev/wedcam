(() => {
  'use strict';

  const LANG_KEY = 'wedcam_lang';
  const THEME_KEY = 'wedcam_theme';
  const ALBUM_KEY = 'wedcam_demo_album_v1';
  const MAX_ALBUM_PHOTOS = 30;

  const I18N = {
    en: {
      nav_why: 'Why GuestCam',
      nav_how: 'How it works',
      nav_features: 'Features',
      nav_gallery: 'Moments',
      nav_pricing: 'Pricing',
      nav_faq: 'FAQ',
      nav_home: 'Home',
      nav_try: 'Try the camera',
      lang_btn: 'नेपाली',
      theme_auto: 'Theme',

      hero_eyebrow: 'For weddings, birthdays & celebrations in Nepal',
      hero_title: 'Collect every photo & video your guests take.',
      hero_subtitle:
        'Put one QR code on your tables. Guests scan it, shoot original-quality photos & videos right in their phone browser — even offline — and every candid lands in one private live album you control.',
      hero_cta_demo: 'Try the live camera',
      hero_cta_contact: 'Book on Instagram',
      hero_bullet_1: 'No app or login',
      hero_bullet_2: 'HD photos & videos',
      hero_bullet_3: 'Works offline',
      hero_card_label: 'Live Event Wall',
      hero_card_title: 'Uploaded by Sita · just now',
      hero_card_badge: 'Live',
      occ_label: 'Works for',
      occ_1: 'Weddings',
      occ_2: 'Engagements',
      occ_3: 'Birthdays',
      occ_4: 'Anniversaries',
      occ_5: 'Graduations',
      occ_6: 'Corporate Parties',

      why_kicker: 'Why Choose Us',
      why_title: 'Made for real weddings, from the first ritual to the last dance',
      why_lead:
        'Traditional disposable cameras run out and shared drive folders stay empty. GuestCam makes capturing memories effortless for every relative and friend.',
      why_1_t: 'No app required',
      why_1_d: 'Guests simply point their phone camera at your wedding QR code and start shooting in seconds.',
      why_2_t: 'Nepali & English voice guide',
      why_2_d: 'One-tap guest badges and spoken Nepali instructions mean elders and family never struggle with typing or logins.',
      why_3_t: 'Works offline when banquet hall Wi-Fi drops',
      why_3_d: 'No signal inside the party palace? Original-quality photos and videos save safely on the guest’s phone and upload automatically the moment internet returns.',
      why_4_t: 'Private Host Studio & custom owner tags',
      why_4_d: 'A bright, clean dashboard where you set your own event tags, review uploads, organize albums, hide unwanted shots, and export everything as a ZIP.',
      why_5_t: 'TikTok-style Reel, Blessings & Party Letters',
      why_5_d: 'Guests swipe photos and videos vertically, double-tap to like, and leave heartfelt Blessings for weddings or Messages & Letters for parties and birthdays.',
      why_6_t: 'Live Reception Projector Wall',
      why_6_d: 'Open one link on any venue laptop or TV to stream approved guest photos live during dinner and speeches.',
      why_7_t: 'TikTok-style reel',
      why_7_d: 'Browse the celebration as a smooth vertical story reel built for sharing with family and friends.',
      why_8_t: 'Works on every phone',
      why_8_d: 'Runs smoothly in Safari and Chrome on iPhone and Android without filling up anyone’s storage.',

      how_kicker: 'How it works',
      how_title: 'Zero setup for guests. Complete control for you.',
      how_lead: 'We print or send your custom QR cards. Put them on tables, the entrance, or the stage screen.',
      step_1_t: 'Guests scan the QR code',
      step_1_d: 'Point any iPhone or Android camera at the table card. The browser camera opens in two seconds — no app store, no sign-up.',
      step_2_t: 'Shoot in the browser — even offline',
      step_2_d: 'Snap candid photos, 4-strip booth shots, or film filters even when venue Wi-Fi drops — shots save safely and upload automatically.',
      step_3_t: 'Watch live & download everything',
      step_3_d: 'Every photo streams to your live reception wall and private Host Studio. Approve favorites, hide blurry shots, and download a full ZIP in one click.',
      studio_kicker: 'Couple Studio',
      studio_title: 'Curate every shot from your own dashboard',
      studio_desc: 'You always stay in charge of your wedding memories. Review incoming guest shots anytime and decide what shines.',
      studio_pill_1: 'Publish favorites',
      studio_pill_2: 'Hide off-moments',
      studio_pill_3: 'Download full ZIP',

      feat_kicker: 'Built for real Nepali events',
      feat_title: 'Designed so guests of every generation succeed on the first tap.',
      feat_lead: 'From mehendi and swayambar to late-night dance floors, every feature feels natural on the big day.',
      feat_1_t: '4-Strip Photo Booth, Flash Drag & film filters',
      feat_1_d: 'Built-in 3-2-1 countdown photo booth with flash, Flash Drag party glow, vintage film looks, and crisp HD video right in the browser.',
      feat_2_t: 'Blessings & Notes',
      feat_2_d: 'Pair candid portraits with warm English or Nepali wishes from elders, cousins, and college friends.',
      feat_3_t: 'Live Reception Wall',
      feat_3_d: 'Connect any laptop or TV to display a fresh, moderated slideshow of guest photos during dinner.',
      feat_4_t: 'Vertical Story Reel',
      feat_4_d: 'Swipe through highlights in a full-screen TikTok-style vertical reel the morning after the wedding.',
      feat_5_t: 'Venue-Ready Resilience',
      feat_5_d: 'Designed for crowded banquet halls and outdoor gardens where mobile networks slow down.',
      feat_6_t: 'One-Click Keepsake ZIP',
      feat_6_d: 'Download every original high-resolution guest photo and blessing neatly bundled in a single ZIP file.',

      cmp_kicker: 'Why couples switch to GuestCam',
      cmp_title: 'Stop chasing 200 friends for blurry forwarded photos.',
      cmp_lead: 'Your photographer captures the stage. GuestCam captures the table laughs, baraat energy, and late-night hugs — without the post-wedding headache.',
      cmp_old_badge: 'The usual headache',
      cmp_old_title: 'WhatsApp groups & Drive links',
      cmp_old_1: 'Chasing 200 friends for weeks — and still missing half the photos',
      cmp_old_2: 'WhatsApp & Messenger crush your photos and videos into blurry, compressed copies',
      cmp_old_3: 'Drive folders force Google logins, so elders and busy relatives simply give up',
      cmp_old_4: 'Weak banquet hall Wi-Fi fails uploads mid-party and moments stay trapped on phones',
      cmp_old_5: 'Waiting 4–8 weeks just to relive a single candid from your own reception',
      cmp_new_badge: 'With GuestCam Nepal',
      cmp_new_title: 'Every photo & video, ready tonight',
      cmp_new_1: 'Original-quality HD photos & crisp videos saved straight into one private album',
      cmp_new_2: 'Works offline inside crowded party palaces — auto-uploads the moment signal returns',
      cmp_new_3: 'Scan once, tap once — zero app download, zero login, friendly for every generation',
      cmp_new_4: 'Watch candids glow on the reception screen tonight & wake up to 1,000+ memories tomorrow',
      cmp_new_5: 'Keep a lifelong personal site with 10 GB private cloud storage — save your phone storage with zero need to download heavy files every time',
      cmp_cta_book: 'Reserve on @guestcam_nepal',
      cmp_cta_demo: 'Try live camera',

      price_kicker: 'Honest Nepal Pricing · Pair & Save',
      price_title: 'Less than the cost of one flower garland. Every guest’s memories forever.',
      price_lead: 'One flat fee, unlimited guests, HD photos & videos, and offline-proof capture. Bundle two wedding days together and save instantly.',
      p1_kicker: '1 Event · 7-Day Album',
      p1_name: 'Single Event (Party / Birthday)',
      p1_desc: 'Birthdays, engagements, baby showers, house parties & single-day celebrations.',
      p1_unit: '7-day online album · Download ZIP before expiry',
      p1_f1: 'Unlimited guests — zero per-guest fees',
      p1_f2: 'Original-quality HD photos & videos',
      p1_f3: 'Works offline when venue Wi-Fi drops',
      p1_f4: 'Live shared album, TikTok reel & Messages / Letters book',
      p1_f5: '7-day online gallery access + 1-click full ZIP download',
      p1_cta: 'Book Single Event',
      p2_badge: 'Most Popular · Lifelong Site + 2 Days',
      p2_kicker: 'Mehendi + Wedding or Wedding + Reception',
      p2_name: 'Wedding Pair Pack',
      p2_desc: '2 celebration days together + your own lifelong personal photo & video site with 10 GB private cloud storage.',
      p2_save: 'Save NPR 999',
      p2_unit: 'Lifelong Personal Site · 10 GB Private Cloud Included',
      p2_f1: 'Lifelong personal photo & video site — store every memory for life',
      p2_f2: 'Private Vault Album (3rd couple-only album) + 10 GB private cloud included — save your phone storage instead of paying monthly for iCloud or Google Drive',
      p2_f3: 'Unlimited guests, HD photos & videos — works offline in any hall',
      p2_f4: '4-Strip Photo Booth, Flash Drag, film filters & custom owner tags (up to 3)',
      p2_f5: 'Wedding Blessings & Party Letters book, Host Studio, Live Projector Wall + printable QR pack',
      p2_cta: 'Book Wedding Pair Pack',
      p3_kicker: 'Multi-Day Full Coverage',
      p3_name: 'Grand Celebration VIP',
      p3_desc: 'Complete multi-day weddings (Mehendi, Haldi, Swayamvar & Reception) with white-glove support.',
      p3_unit: 'Full multi-day coverage · Unlimited guests',
      p3_f1: 'Everything in Wedding Pair Pack across all event days',
      p3_f2: 'Custom branding, couple colors & custom cover art',
      p3_f3: 'Printed tabletop QR standees ready for your venue',
      p3_f4: 'Dedicated event-day live support & screen setup',
      p3_f5: 'Extended backup archive & full HD delivery',
      p3_cta: 'Book Grand VIP',
      price_note: 'Test the live camera free on your own phone before booking. DM @guestcam_nepal with your wedding dates to lock your private link in minutes.',
      price_demo_btn: 'Try free camera demo',
      price_ig_btn: 'DM @guestcam_nepal',

      gal_kicker: 'Real moments',
      gal_title: 'The candid shots your photographer can’t be everywhere for.',
      gal_try_btn: 'Test the camera yourself',
      gal_cap_1: 'Sparkler exit · captured from the crowd',
      gal_cap_2: 'Close-ups from family at the mandap',
      gal_cap_3: 'Dance floor energy',
      gal_cap_4: 'Table toasts & behind-the-scenes clips',
      cta_sub: 'Open the live browser camera right now, or message us on Instagram to reserve your date.',
      footer_tag: 'Private QR event camera & live shared album.',
      gal_lead: 'The unscripted laughter, floral garlands, toasts, and dance-floor energy your guests see up close.',
      gal_tag_photo: 'Guest Shot',
      gal_tag_clip: 'Live Reel Clip',
      gal_c1: 'Swayambar garlands & courtyard walk',
      gal_c2: 'Close-up ring ceremony blessing',
      gal_c3: 'Quiet smiles between rituals',
      gal_c4: 'Warm outdoor embrace after vows',
      gal_c5: 'Evening reception toast with friends',
      gal_c6: 'Sparklers & midnight cheer',
      gal_c7: 'Aisle cheers from family & bridesmaids',
      gal_c8: 'First dance floor spin under fairy lights',
      gal_c9: 'Champagne toast at the family table',
      gal_c10: 'Pure laughter during cocktail hour',

      callout_title: 'See how effortless it feels for your guests',
      callout_desc: 'Open our interactive browser camera right now — test the countdown, film filters, and local demo album on your own phone.',
      callout_btn: 'Open live camera demo',

      faq_kicker: 'FAQ',
      faq_title: 'Quick answers before your big day',
      faq_1_q: 'Do our guests have to download an app or create an account?',
      faq_1_a: 'Never. Guests scan one QR code and the GuestCam camera opens straight in Safari or Chrome — no app store download, no password, and no login.',
      faq_2_q: 'What happens if the banquet hall or garden venue has weak Wi-Fi?',
      faq_2_a: 'GuestCam is offline-friendly. If signal drops while a guest takes photos, those shots stay safe on their phone and upload automatically as soon as connection returns.',
      faq_3_q: 'Can we hide photos we don’t want shown publicly?',
      faq_3_a: 'Yes. With Couple Studio, you can publish your favorite photos, hide anything blurry or private, and download the full collection as a ZIP archive.',
      faq_4_q: 'Does it work on older iPhones and Android phones?',
      faq_4_a: 'Yes. GuestCam runs in standard mobile web browsers and works smoothly across iOS and Android devices.',
      faq_5_q: 'How do we book GuestCam for our wedding?',
      faq_5_a: 'Send us a message on Instagram at @guestcam_nepal with your wedding date and venue, and we will help set up your custom QR album.',

      cta_kicker: 'Get In Touch',
      cta_title: 'Ready to see your wedding through every guest’s eyes?',
      cta_lead: 'Message us on Instagram to bring GuestCam to your celebration, or try the interactive camera demo right now.',
      cta_insta: 'Message us on Instagram (@guestcam_nepal)',
      cta_demo: 'Try the camera',

      footer_copy: 'GuestCam — Every guest becomes your photographer.',
      footer_insta: 'Instagram @guestcam_nepal',
      footer_demo: 'Live Camera Demo',
      footer_credits: 'Media Credits',

      /* Demo page */
      demo_kicker: 'Interactive Browser Camera',
      demo_title: 'Try the camera',
      demo_notice: 'Demo mode — photos stay on your phone, nothing is uploaded. At a real wedding they appear in the live shared album instantly.',
      cam_flip: 'Flip camera',
      cam_timer_off: 'Timer: Off',
      cam_timer_on: 'Timer: 3s',
      cam_status_live: 'Camera ready',
      cam_status_starting: 'Starting camera…',
      cam_status_fallback: 'Upload mode',
      cam_fallback_msg: 'Camera permission is blocked or unavailable on this device. You can still test filters and the demo album by choosing or snapping a photo below.',
      cam_fallback_btn: 'Take or choose a photo',
      cam_upload_short: 'Pick photo',
      cam_shutter_aria: 'Take photo',
      filter_original: 'Original',
      filter_vintage: 'Vintage',
      filter_bw: 'B&W',
      filter_vivid: 'Vivid',
      album_title: 'Your demo album',
      album_clear: 'Clear all',
      album_empty: 'No demo photos yet. Tap the shutter above to snap your first shot!',
      album_delete: 'Delete',
      album_save: 'Save',
      album_count_one: '1 photo',
      album_count_many: '{n} photos',
      album_count_zero: '0 photos'
    },
    ne: {
      nav_why: 'किन GuestCam?',
      nav_how: 'कसरी चल्छ',
      nav_features: 'विशेषताहरू',
      nav_gallery: 'उत्सवका झलक',
      nav_pricing: 'मूल्य',
      nav_faq: 'प्रश्नोत्तर',
      nav_home: 'गृहपृष्ठ',
      nav_try: 'क्यामेरा चलाउनुहोस्',
      lang_btn: 'English',
      theme_auto: 'थिम',

      hero_eyebrow: 'नेपालका विवाह, जन्मदिन र उत्सवहरूका लागि',
      hero_title: 'पाहुनाले खिचेका हरेक फोटो र भिडियो एकै ठाउँमा।',
      hero_subtitle:
        'टेबलमा एउटा QR कोड राख्नुहोस्। पाहुनाले स्क्यान गरेर फोनकै ब्राउजरबाट सक्कली गुणस्तरका फोटो र भिडियो खिच्छन् — अफलाइनमा पनि — अनि सबै पल तपाईंको निजी लाइभ एल्बममा जम्मा हुन्छन्।',
      hero_cta_demo: 'लाइभ क्यामेरा चलाउनुहोस्',
      hero_cta_contact: 'Instagram मा बुक गर्नुहोस्',
      hero_bullet_1: 'एप र लगइन नचाहिने',
      hero_bullet_2: 'HD फोटो र भिडियो',
      hero_bullet_3: 'अफलाइनमा पनि चल्ने',
      hero_card_label: 'लाइभ साझा एल्बम',
      hero_card_title: 'सीताले भर्खरै पठाएको',
      hero_card_badge: 'लाइभ',
      occ_label: 'उपयुक्त उत्सव',
      occ_1: 'विवाह',
      occ_2: 'इन्गेजमेन्ट',
      occ_3: 'जन्मदिन',
      occ_4: 'वार्षिकोत्सव',
      occ_5: 'दीक्षान्त',
      occ_6: 'कर्पोरेट पार्टी',

      why_kicker: 'किन हामीलाई रोज्ने',
      why_title: 'मण्डपदेखि रिसेप्सनको नाचसम्म, हरेक विवाहका लागि बनाइएको',
      why_lead:
        'डिस्पोजेबल क्यामेरा सकिन्छन् र साझा फोल्डर खाली नै रहन्छन्। GuestCam ले हरेक आफन्त र साथीका लागि फोटो खिच्न सजिलो बनाउँछ।',
      why_1_t: 'कुनै एप चाहिँदैन',
      why_1_d: 'पाहुनाले फोनको क्यामेराले विवाहको QR कोड स्क्यान गरेर तुरुन्तै फोटो खिच्न सक्छन्।',
      why_2_t: 'नेपाली र अंग्रेजी आवाज निर्देशन',
      why_2_d: 'एकै ट्यापमा पाहुना ब्याच र नेपाली आवाज गाइडले गर्दा परिवार र ज्येष्ठ नागरिकलाई टाइप वा लगइनको झन्झट हुँदैन।',
      why_3_t: 'पार्टी प्यालेसको वाइफाइ नचले पनि अफलाइन काम गर्छ',
      why_3_d: 'हलभित्र नेटवर्क कमजोर भए पनि सक्कली HD फोटो र भिडियो फोनमै सुरक्षित रहन्छन् र सिग्नल आउनासाथ आफैँ अपलोड हुन्छन्।',
      why_4_t: 'निजी Host Studio र आफ्नै ट्याग',
      why_4_d: 'सफा ड्यासबोर्डबाट आफ्नै कार्यक्रम ट्याग राख्नुहोस्, फोटो छान्नुहोस्, नचाहिने लुकाउनुहोस् र एक क्लिकमा पूरा ZIP डाउनलोड गर्नुहोस्।',
      why_5_t: 'टिकटक-शैलीको रिल, विवाह आशीर्वाद र पार्टी सन्देश',
      why_5_d: 'पाहुनाले फोटो र भिडियो ठाडो स्वाइप गरेर हेर्न, डबल-ट्यापमा लाइक गर्न र विवाहका लागि आशीर्वाद तथा पार्टी/जन्मदिनका लागि सन्देश र चिठी छोड्न सक्छन्।',
      why_6_t: 'लाइभ रिसेप्सन प्रोजेक्टर वाल',
      why_6_d: 'हलको जुनसुकै ल्यापटप वा टिभीमा एउटा लिंक खोलेर स्वीकृत फोटोहरू भोजकै बेला लाइभ देखाउनुहोस्।',
      why_7_t: 'टिकटक-शैलीको रिल',
      why_7_d: 'पूरा विवाहको सम्झनालाई परिवार र साथीहरूसँग रमाउँदै ठाडो स्टोरी रिलका रूपमा हेर्नुहोस्।',
      why_8_t: 'हरेक फोनमा चल्छ',
      why_8_d: 'iPhone र Android दुवैको Safari र Chrome मा कसैको फोन स्टोरेज नभरिएरै सहज चल्छ।',

      how_kicker: 'कसरी चल्छ',
      how_title: 'पाहुनाका लागि शून्य झन्झट। तपाईंको पूर्ण नियन्त्रण।',
      how_lead: 'हामी कस्टम QR कार्ड तयार गर्छौं। टेबल, प्रवेशद्वार वा स्टेज स्क्रिनमा राख्नुहोस्।',
      step_1_t: 'पाहुनाले QR कोड स्क्यान गर्छन्',
      step_1_d: 'जुनसुकै iPhone वा Android क्यामेराले कार्ड स्क्यान गर्नासाथ २ सेकेन्डमा ब्राउजर क्यामेरा खुल्छ — न एप, न लगइन।',
      step_2_t: 'ब्राउजरमै खिच्नुहोस् — अफलाइनमा पनि',
      step_2_d: 'हलको वाइफाइ नचले पनि क्यान्डिड फोटो, ४-स्ट्रिप फोटो बुथ र फिल्म फिल्टर सुरक्षित सेभ भई आफैँ अपलोड हुन्छन्।',
      step_3_t: 'लाइभ हेर्नुहोस् र सबै डाउनलोड गर्नुहोस्',
      step_3_d: 'हरेक फोटो लाइभ रिसेप्सन वाल र निजी Host Studio मा पुग्छ। मनपरेका छान्नुहोस् र एक क्लिकमा ZIP डाउनलोड गर्नुहोस्।',
      studio_kicker: 'Couple Studio',
      studio_title: 'आफ्नै ड्यासबोर्डबाट हरेक फोटो छान्नुहोस्',
      studio_desc: 'विवाहका सम्झनाको नियन्त्रण सधैँ तपाईंको हातमा रहन्छ। पाहुनाका फोटो हेर्नुहोस् र कुन देखाउने आफैँ तय गर्नुहोस्।',
      studio_pill_1: 'मनपरेका प्रकाशित गर्नुहोस्',
      studio_pill_2: 'नचाहिने लुकाउनुहोस्',
      studio_pill_3: 'पूरा ZIP डाउनलोड गर्नुहोस्',

      feat_kicker: 'वास्तविक नेपाली कार्यक्रमका लागि निर्मित',
      feat_title: 'हरेक उमेरका पाहुनाले पहिलो ट्यापमै सजिलै चलाउन सक्ने।',
      feat_lead: 'मेहेन्दी, स्वयंवरदेखि रातिको डान्स फ्लोरसम्म हरेक क्षण स्वाभाविक रूपमा कैद हुन्छ।',
      feat_1_t: '४-स्ट्रिप फोटो बुथ, Flash Drag र फिल्म फिल्टर',
      feat_1_d: '३-२-१ काउन्टडाउन फोटो बुथ, फ्ल्यास, Flash Drag पार्टी इफेक्ट, भिन्टेज फिल्म र HD भिडियो सीधै ब्राउजरमै।',
      feat_2_t: 'आशीर्वाद र सन्देश',
      feat_2_d: 'प्राकृतिक फोटोहरूसँगै मान्यजन र साथीहरूका नेपाली वा अंग्रेजी शुभकामना सँगाल्नुहोस्।',
      feat_3_t: 'लाइभ रिसेप्सन वाल',
      feat_3_d: 'जुनसुकै ल्यापटप वा टिभी जोडेर भोजकै बेला पाहुनाका ताजा फोटो स्क्रिनमा देखाउनुहोस्।',
      feat_4_t: 'ठाडो स्टोरी रिल',
      feat_4_d: 'विवाहको भोलिपल्टै पूरै उत्सवका उत्कृष्ट पलहरू रमाइलो रिल जस्तै स्वाइप गरेर हेर्नुहोस्।',
      feat_5_t: 'भीडभाडमा पनि स्थिर',
      feat_5_d: 'मोबाइल नेटवर्क सुस्त हुने ठूलो ब्याङ्क्वेट वा बगैँचामा पनि बिना अवरोध काम गर्ने।',
      feat_6_t: 'एक क्लिकमै ZIP संग्रह',
      feat_6_d: 'सबै उच्च-गुणस्तरका फोटो र आशीर्वाद सन्देशहरू एउटै ZIP फाइलमा डाउनलोड गर्नुहोस्।',

      cmp_kicker: 'किन जोडीहरूले GuestCam रोज्छन्',
      cmp_title: 'धमिलो फोटोको लागि २०० साथीलाई पछ्याउन छाड्नुहोस्।',
      cmp_lead: 'फोटोग्राफरले स्टेज खिच्नुहुन्छ। GuestCam ले हरेक टेबलको हाँसो, जन्तीको रौनक र आत्मीय पल त्यही रात तपाईंको हातमा पुर्‍याउँछ।',
      cmp_old_badge: 'पुरानो झन्झट',
      cmp_old_title: 'WhatsApp ग्रुप र Drive लिंक',
      cmp_old_1: 'हप्तौंसम्म २०० साथीलाई फोटो पठाऊ भन्नुपर्ने — तैपनि आधा फोटो नआउने',
      cmp_old_2: 'WhatsApp र Messenger ले फोटो र भिडियो कम्प्रेस गरेर धमिलो बनाइदिने',
      cmp_old_3: 'Drive मा गुगल लगइन चाहिने भएकाले परिवार र ज्येष्ठ पाहुनाले अपलोड नगर्ने',
      cmp_old_4: 'पार्टी प्यालेसमा वाइफाइ कमजोर हुँदा अपलोड रोकिने र फोटो फोनमै हराउने',
      cmp_old_5: 'आफ्नै रिसेप्सनको रमाइलो पल हेर्न ४–८ हप्ता कुर्नुपर्ने',
      cmp_new_badge: 'GuestCam नेपालसँग',
      cmp_new_title: 'हरेक फोटो र भिडियो, आजै राति तयार',
      cmp_new_1: 'सक्कली उच्च-गुणस्तरका HD फोटो र भिडियो एउटै निजी एल्बममा सुरक्षित',
      cmp_new_2: 'भीडभाड पार्टी प्यालेसमा अफलाइनमै चल्ने — सिग्नल आउनासाथ आफैँ अपलोड हुने',
      cmp_new_3: 'एक स्क्यान, एक ट्याप — न एप, न लगइन, हरेक उमेरका पाहुनामैत्री',
      cmp_new_4: 'त्यही रात हलको स्क्रिनमा लाइभ देखिने र भोलिपल्टै १,०००+ सम्झना तयार हुने',
      cmp_new_5: '१० GB निजी क्लाउड स्टोरेजसहितको आजीवन व्यक्तिगत साइट — हरेक पटक भारी फाइल डाउनलोड नगरी फोन स्टोरेज जोगाउनुहोस्',
      cmp_cta_book: '@guestcam_nepal मा बुक गर्नुहोस्',
      cmp_cta_demo: 'लाइभ क्यामेरा चलाउनुहोस्',

      price_kicker: 'स्पष्ट नेपाली मूल्य · जोडी प्याक बचत',
      price_title: 'एउटा मालाको खर्चभन्दा कममा — हरेक पाहुनाका अमूल्य सम्झना सधैँका लागि।',
      price_lead: 'एउटै स्पष्ट शुल्क, असीमित पाहुना, HD फोटो र भिडियो, र अफलाइन सुरक्षा। दुई दिनको विवाह प्याक सँगै बुक गरी तुरुन्त बचत गर्नुहोस्।',
      p1_kicker: '१ कार्यक्रम · ७ दिने एल्बम',
      p1_name: 'सिंगल इभेन्ट (पार्टी / जन्मदिन)',
      p1_desc: 'जन्मदिन, इन्गेजमेन्ट, बेबी सावर, हाउस पार्टी र एकदिने उत्सवका लागि।',
      p1_unit: '७ दिन अनलाइन एल्बम · म्याद सकिनुअघि ZIP डाउनलोड',
      p1_f1: 'असीमित पाहुना — प्रति पाहुना कुनै अतिरिक्त शुल्क छैन',
      p1_f2: 'सक्कली HD गुणस्तरका फोटो र भिडियो',
      p1_f3: 'हलको वाइफाइ नचले पनि अफलाइन काम गर्ने',
      p1_f4: 'लाइभ साझा एल्बम, टिकटक रिल र सन्देश / चिठी पुस्तक',
      p1_f5: '७ दिन अनलाइन ग्यालेरी + एक क्लिकमै पूरा ZIP डाउनलोड',
      p1_cta: 'सिंगल इभेन्ट बुक गर्नुहोस्',
      p2_badge: 'सबैभन्दा लोकप्रिय · आजीवन साइट + २ दिन',
      p2_kicker: 'मेहेन्दी + विवाह वा विवाह + रिसेप्सन',
      p2_name: 'वेडिङ पेयर प्याक',
      p2_desc: '२ दिनको उत्सव सँगै + १० GB निजी क्लाउड स्टोरेजसहितको तपाईंको आजीवन व्यक्तिगत फोटो र भिडियो साइट।',
      p2_save: 'रु ९९९ बचत',
      p2_unit: 'आजीवन व्यक्तिगत साइट · १० GB निजी क्लाउड समावेश',
      p2_f1: 'आजीवन व्यक्तिगत फोटो र भिडियो साइट — हरेक सम्झना सधैँ सुरक्षित',
      p2_f2: 'निजी भल्ट एल्बम (दम्पती मात्रका लागि तेस्रो एल्बम) + १० GB निजी क्लाउड समावेश — आइक्लाउड वा गुगल ड्राइभको मासिक शुल्क बचाउनुहोस्',
      p2_f3: 'असीमित पाहुना, HD फोटो र भिडियो — जुनसुकै हलमा अफलाइन चल्ने',
      p2_f4: '४-स्ट्रिप फोटो बुथ, Flash Drag, फिल्म फिल्टर र कस्टम अनर ट्याग (अधिकतम ३)',
      p2_f5: 'विवाह आशीर्वाद र पार्टी सन्देश पुस्तक, Host Studio, लाइभ प्रोजेक्टर वाल + प्रिन्टेबल QR प्याक',
      p2_cta: 'वेडिङ पेयर प्याक बुक गर्नुहोस्',
      p3_kicker: 'बहु-दिवसीय पूर्ण कभरेज',
      p3_name: 'ग्रान्ड सेलिब्रेसन VIP',
      p3_desc: 'मेहेन्दी, हल्दी, स्वयंवर र रिसेप्सन सबै दिनको लागि विशेष समर्थनसहित।',
      p3_unit: 'पूर्ण बहु-दिवसीय कभरेज · असीमित पाहुना',
      p3_f1: 'वेडिङ पेयर प्याकका सबै सुविधा सबै कार्यक्रम दिनभरि',
      p3_f2: 'कस्टम ब्रान्डिङ, जोडीको रङ थिम र कभर डिजाइन',
      p3_f3: 'कार्यक्रमका लागि तयार प्रिन्टेड टेबलटप QR स्ट्यान्डी',
      p3_f4: 'कार्यक्रमको दिन लाइभ सहायता र स्क्रिन सेटअप',
      p3_f5: 'विस्तारित ब्याकअप र पूर्ण HD डेलिभरी',
      p3_cta: 'ग्रान्ड VIP बुक गर्नुहोस्',
      price_note: 'बुक गर्नुअघि आफ्नै फोनमा लाइभ क्यामेरा निःशुल्क चलाएर हेर्नुहोस्। विवाहको मितिसहित @guestcam_nepal मा म्यासेज गरी केही मिनेटमै मिति सुरक्षित गर्नुहोस्।',
      price_demo_btn: 'निःशुल्क क्यामेरा डेमो चलाउनुहोस्',
      price_ig_btn: '@guestcam_nepal मा म्यासेज गर्नुहोस्',

      gal_kicker: 'उत्सवका झलक',
      gal_title: 'तपाईंको फोटोग्राफर पुग्न नभ्याउने हरेक रमाइला पल।',
      gal_try_btn: 'आफैँ क्यामेरा परीक्षण गर्नुहोस्',
      gal_cap_1: 'स्पार्कलर बिदाइ · पाहुनाको बीचबाट कैद',
      gal_cap_2: 'मण्डपमा परिवारका नजिकका पल',
      gal_cap_3: 'डान्स फ्लोरको उमङ्ग',
      gal_cap_4: 'टेबल टोस्ट र पर्दापछाडिका भिडियो क्लिप',
      cta_sub: 'अहिले नै लाइभ ब्राउजर क्यामेरा चलाउनुहोस्, वा मिति सुरक्षित गर्न Instagram मा सन्देश पठाउनुहोस्।',
      footer_tag: 'निजी QR इभेन्ट क्यामेरा र लाइभ साझा एल्बम।',
      gal_lead: 'मञ्च बाहिरको हाँसो, वरमाला, चियर्स र नाचगानका जीवन्त सम्झनाहरू।',
      gal_tag_photo: 'पाहुनाको क्लिक',
      gal_tag_clip: 'लाइभ रिल क्लिप',
      gal_c1: 'वरमाला र मण्डपको खुसी',
      gal_c2: 'औँठी साटासाटको न्यानो पल',
      gal_c3: 'परम्पराबीचको मुस्कान',
      gal_c4: 'फेरालगत्तैको आत्मीय अँगालो',
      gal_c5: 'साथीहरूसँग साँझको चियर्स',
      gal_c6: 'स्पार्कलर र मध्यरातको उमङ्ग',
      gal_c7: 'परिवार र साथीहरूको ताली र उत्साह',
      gal_c8: 'झिलिमिली बत्तीमुनि पहिलो नाच',
      gal_c9: 'परिवारको टेबलमा उत्सवको टोस्ट',
      gal_c10: 'रिसेप्सनमा खुलेको हाँसो',

      callout_title: 'तपाईंका पाहुनाका लागि कति सजिलो छ आफैँ हेर्नुहोस्',
      callout_desc: 'अहिले नै ब्राउजर क्यामेरा खोल्नुहोस् — काउन्टडाउन, फिल्टर र स्थानीय डेमो एल्बम आफ्नै फोनमा परीक्षण गर्नुहोस्।',
      callout_btn: 'लाइभ क्यामेरा डेमो खोल्नुहोस्',

      faq_kicker: 'बारम्बार सोधिने प्रश्न',
      faq_title: 'विवाहअघि जान्नुपर्ने कुराहरू',
      faq_1_q: 'के पाहुनाले कुनै एप डाउनलोड गर्न वा खाता खोल्नुपर्छ?',
      faq_1_a: 'पर्दैन। पाहुनाले एउटा QR कोड स्क्यान गर्नासाथ Safari वा Chrome मै GuestCam क्यामेरा खुल्छ — न एप स्टोर, न पासवर्ड, न लगइन।',
      faq_2_q: 'ब्याङ्क्वेट हलमा वाइफाइ वा सिग्नल कमजोर भयो भने के हुन्छ?',
      faq_2_a: 'GuestCam अफलाइन-मैत्री छ। नेटवर्क टुट्दा खिचिएका फोटो पाहुनाको फोनमै सुरक्षित रहन्छन् र सिग्नल आउनासाथ स्वतः एल्बममा थपिन्छन्।',
      faq_3_q: 'के हामीले नचाहिने वा धमिलो फोटो लुकाउन सक्छौँ?',
      faq_3_a: 'सक्नुहुन्छ। Couple Studio बाट मनपरेका फोटो प्रकाशित गर्न, नचाहिने लुकाउन र सबै फोटो ZIP मा डाउनलोड गर्न मिल्छ।',
      faq_4_q: 'के यो पुराना iPhone र Android फोनमा पनि चल्छ?',
      faq_4_a: 'हो, सामान्य मोबाइल वेब ब्राउजरमै चल्ने भएकाले सबैजसो iOS र Android फोनमा सहज चल्छ।',
      faq_5_q: 'हाम्रो विवाहका लागि GuestCam कसरी बुक गर्ने?',
      faq_5_a: 'तपाईंको विवाहको मिति र स्थानसहित Instagram मा @guestcam_nepal लाई सन्देश पठाउनुहोस्, हामी तपाईंको कस्टम QR एल्बम तयार गरिदिन्छौँ।',

      cta_kicker: 'सम्पर्क गर्नुहोस्',
      cta_title: 'हरेक पाहुनाको आँखाबाट आफ्नो विवाह हेर्न तयार हुनुहुन्छ?',
      cta_lead: 'आफ्नो उत्सवमा GuestCam जोड्न Instagram मा सन्देश पठाउनुहोस्, वा अहिले नै लाइभ क्यामेरा डेमो चलाएर हेर्नुहोस्।',
      cta_insta: 'Instagram मा सन्देश पठाउनुहोस् (@guestcam_nepal)',
      cta_demo: 'क्यामेरा चलाउनुहोस्',

      footer_copy: 'GuestCam — हरेक पाहुना बन्छन् तपाईंको फोटोग्राफर।',
      footer_insta: 'Instagram @guestcam_nepal',
      footer_demo: 'लाइभ क्यामेरा डेमो',
      footer_credits: 'मिडिया क्रेडिट',

      /* Demo page */
      demo_kicker: 'अन्तर्क्रियात्मक ब्राउजर क्यामेरा',
      demo_title: 'क्यामेरा चलाएर हेर्नुहोस्',
      demo_notice: 'डेमो मोड — फोटोहरू तपाईंको फोनमै रहन्छन्, केही पनि अपलोड हुँदैन। वास्तविक विवाहमा भने यी तुरुन्तै लाइभ साझा एल्बममा देखिन्छन्।',
      cam_flip: 'क्यामेरा बदल्नुहोस्',
      cam_timer_off: 'टाइमर: बन्द',
      cam_timer_on: 'टाइमर: ३ से.',
      cam_status_live: 'क्यामेरा तयार छ',
      cam_status_starting: 'क्यामेरा खुल्दैछ…',
      cam_status_fallback: 'अपलोड मोड',
      cam_fallback_msg: 'यस डिभाइसमा क्यामेरा अनुमति बन्द छ वा उपलब्ध छैन। तलबाट फोटो छानेर वा खिचेर पनि फिल्टर र डेमो एल्बम परीक्षण गर्न सक्नुहुन्छ।',
      cam_fallback_btn: 'फोटो खिच्नुहोस् वा छान्नुहोस्',
      cam_upload_short: 'फोटो छान्नुहोस्',
      cam_shutter_aria: 'फोटो खिच्नुहोस्',
      filter_original: 'सामान्य',
      filter_vintage: 'विन्टेज',
      filter_bw: 'श्यामश्वेत',
      filter_vivid: 'रंगीन',
      album_title: 'तपाईंको डेमो एल्बम',
      album_clear: 'सबै हटाउनुहोस्',
      album_empty: 'अहिलेसम्म डेमो फोटो छैनन्। पहिलो फोटो खिच्न माथिको सटर थिच्नुहोस्!',
      album_delete: 'हटाउनुहोस्',
      album_save: 'सेभ',
      album_count_one: '१ फोटो',
      album_count_many: '{n} फोटोहरू',
      album_count_zero: '० फोटो'
    }
  };

  let currentLang = localStorage.getItem(LANG_KEY) === 'ne' ? 'ne' : 'en';

  function t(key) {
    return (I18N[currentLang] && I18N[currentLang][key]) || I18N.en[key] || key;
  }

  function applyTranslations() {
    document.documentElement.lang = currentLang;
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (key && I18N[currentLang][key] !== undefined) {
        el.textContent = I18N[currentLang][key];
      }
    });
    document.querySelectorAll('[data-i18n-aria]').forEach((el) => {
      const key = el.getAttribute('data-i18n-aria');
      if (key && I18N[currentLang][key] !== undefined) {
        el.setAttribute('aria-label', I18N[currentLang][key]);
      }
    });
    const timerBtn = document.getElementById('timer-toggle-btn');
    if (timerBtn) {
      const isOn = timerBtn.getAttribute('aria-pressed') === 'true';
      timerBtn.textContent = t(isOn ? 'cam_timer_on' : 'cam_timer_off');
    }
    const statusEl = document.getElementById('cam-status-pill');
    if (statusEl && statusEl.dataset.state) {
      statusEl.textContent = t(statusEl.dataset.state);
    }
    if (typeof window.__wedcamRenderAlbum === 'function') {
      window.__wedcamRenderAlbum();
    }
  }

  function initLanguageToggle() {
    const langBtns = document.querySelectorAll('[data-lang-toggle]');
    langBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        currentLang = currentLang === 'en' ? 'ne' : 'en';
        localStorage.setItem(LANG_KEY, currentLang);
        applyTranslations();
      });
    });
    applyTranslations();
  }

  function initThemeToggle() {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') {
      document.documentElement.setAttribute('data-theme', saved);
    }
    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        const current = document.documentElement.getAttribute('data-theme') || (prefersDark ? 'dark' : 'light');
        const next = current === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        localStorage.setItem(THEME_KEY, next);
      });
    });
  }

  /* ================= DEMO CAMERA ================= */
  const FILTER_CSS = {
    original: 'none',
    flash_drag: 'contrast(1.22) saturate(1.18) brightness(1.06)',
    vintage: 'sepia(0.38) contrast(1.06) saturate(0.88) brightness(1.03)',
    bw: 'grayscale(1) contrast(1.14)',
    vivid: 'saturate(1.42) contrast(1.08) brightness(1.02)'
  };

  function applyPixelFilter(ctx, width, height, filterName) {
    if (filterName === 'original') return;
    const imgData = ctx.getImageData(0, 0, width, height);
    const d = imgData.data;
    const len = d.length;

    if (filterName === 'bw') {
      for (let i = 0; i < len; i += 4) {
        const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
        const c = Math.max(0, Math.min(255, (lum - 128) * 1.14 + 128));
        d[i] = d[i + 1] = d[i + 2] = c;
      }
    } else if (filterName === 'vintage') {
      for (let i = 0; i < len; i += 4) {
        const r = d[i], g = d[i + 1], b = d[i + 2];
        const sr = 0.393 * r + 0.769 * g + 0.189 * b;
        const sg = 0.349 * r + 0.686 * g + 0.168 * b;
        const sb = 0.272 * r + 0.534 * g + 0.131 * b;
        const mr = r * 0.62 + sr * 0.38;
        const mg = g * 0.62 + sg * 0.38;
        const mb = b * 0.62 + sb * 0.38;
        d[i] = Math.max(0, Math.min(255, (mr - 128) * 1.06 + 132));
        d[i + 1] = Math.max(0, Math.min(255, (mg - 128) * 1.06 + 131));
        d[i + 2] = Math.max(0, Math.min(255, (mb - 128) * 1.06 + 128));
      }
    } else if (filterName === 'flash_drag') {
      // Crisp direct-flash contrast + subtle warm party-light trails
      for (let i = 0; i < len; i += 4) {
        d[i] = Math.max(0, Math.min(255, (d[i] - 128) * 1.22 + 134));
        d[i + 1] = Math.max(0, Math.min(255, (d[i + 1] - 128) * 1.20 + 130));
        d[i + 2] = Math.max(0, Math.min(255, (d[i + 2] - 128) * 1.16 + 126));
      }
      ctx.putImageData(imgData, 0, 0);
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = 0.22;
      ctx.drawImage(ctx.canvas, -width * 0.02, -height * 0.01, width * 1.04, height * 1.02);
      ctx.globalAlpha = 0.14;
      ctx.drawImage(ctx.canvas, width * 0.02, height * 0.01, width * 1.03, height * 1.02);
      ctx.restore();
      return;
    } else if (filterName === 'vivid') {
      for (let i = 0; i < len; i += 4) {
        const r = d[i], g = d[i + 1], b = d[i + 2];
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        const sat = 1.4;
        const sr = lum + (r - lum) * sat;
        const sg = lum + (g - lum) * sat;
        const sb = lum + (b - lum) * sat;
        d[i] = Math.max(0, Math.min(255, (sr - 128) * 1.08 + 130));
        d[i + 1] = Math.max(0, Math.min(255, (sg - 128) * 1.08 + 130));
        d[i + 2] = Math.max(0, Math.min(255, (sb - 128) * 1.08 + 130));
      }
    }

    ctx.putImageData(imgData, 0, 0);
  }

  function loadAlbum() {
    try {
      const raw = localStorage.getItem(ALBUM_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveAlbum(items) {
    try {
      localStorage.setItem(ALBUM_KEY, JSON.stringify(items));
      return true;
    } catch {
      return false;
    }
  }

  function initDemoCamera() {
    const section = document.getElementById('demo-camera-section');
    if (!section) return;

    const video = document.getElementById('camera-video');
    const canvas = document.getElementById('capture-canvas');
    const shutterBtn = document.getElementById('shutter-btn');
    const flipBtn = document.getElementById('flip-camera-btn');
    const timerBtn = document.getElementById('timer-toggle-btn');
    const statusPill = document.getElementById('cam-status-pill');
    const flashEl = document.getElementById('flash-overlay');
    const countdownEl = document.getElementById('countdown-overlay');
    const countdownNum = document.getElementById('countdown-num');
    const fallbackBox = document.getElementById('camera-fallback');
    const fileInput = document.getElementById('photo-file-input');
    const filterBtns = document.querySelectorAll('[data-filter]');
    const albumGrid = document.getElementById('demo-album-grid');
    const albumEmpty = document.getElementById('demo-album-empty');
    const albumCount = document.getElementById('demo-album-count');
    const clearAllBtn = document.getElementById('clear-album-btn');

    let stream = null;
    let facingMode = 'environment';
    let activeFilter = 'original';
    let timerSeconds = 0;
    let isCountingDown = false;
    let cameraReady = false;

    function setStatus(stateKey) {
      statusPill.dataset.state = stateKey;
      statusPill.textContent = t(stateKey);
    }

    function triggerFlash() {
      flashEl.classList.add('active');
      requestAnimationFrame(() => {
        setTimeout(() => {
          flashEl.classList.remove('active');
        }, 60);
      });
    }

    function renderAlbum() {
      const items = loadAlbum();
      const count = items.length;
      if (count === 0) {
        albumCount.textContent = t('album_count_zero');
      } else if (count === 1) {
        albumCount.textContent = t('album_count_one');
      } else {
        albumCount.textContent = t('album_count_many').replace('{n}', String(count));
      }

      clearAllBtn.hidden = count === 0;
      albumEmpty.hidden = count > 0;
      albumGrid.innerHTML = '';

      items.forEach((item) => {
        const card = document.createElement('article');
        card.className = 'album-item';
        card.dataset.photoId = item.id;

        const img = document.createElement('img');
        img.className = 'album-thumb';
        img.src = item.dataUrl;
        img.alt = `${t('filter_' + (item.filter || 'original'))} — ${item.time || ''}`;
        img.loading = 'lazy';

        const meta = document.createElement('div');
        meta.className = 'album-meta';

        const info = document.createElement('span');
        info.textContent = `${t('filter_' + (item.filter || 'original'))}`;

        const actions = document.createElement('div');
        actions.className = 'album-actions';

        const dlLink = document.createElement('a');
        dlLink.className = 'icon-btn';
        dlLink.href = item.dataUrl;
        dlLink.download = `guestcam-demo-${item.id}.jpg`;
        dlLink.textContent = t('album_save');

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'icon-btn danger';
        delBtn.textContent = t('album_delete');
        delBtn.addEventListener('click', () => {
          const updated = loadAlbum().filter((p) => p.id !== item.id);
          saveAlbum(updated);
          renderAlbum();
        });

        actions.appendChild(dlLink);
        actions.appendChild(delBtn);
        meta.appendChild(info);
        meta.appendChild(actions);
        card.appendChild(img);
        card.appendChild(meta);
        albumGrid.appendChild(card);
      });
    }

    window.__wedcamRenderAlbum = renderAlbum;

    function addCapturedDataUrl(dataUrl) {
      let items = loadAlbum();
      const entry = {
        id: String(Date.now()) + '-' + Math.random().toString(36).slice(2, 6),
        dataUrl,
        filter: activeFilter,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      items.unshift(entry);
      if (items.length > MAX_ALBUM_PHOTOS) {
        items = items.slice(0, MAX_ALBUM_PHOTOS);
      }
      while (!saveAlbum(items) && items.length > 1) {
        items.pop();
      }
      renderAlbum();
    }

    function drawAndSaveFromSource(sourceEl, srcW, srcH, mirrorHorizontal) {
      const maxDim = 960;
      const scale = Math.min(1, maxDim / Math.max(srcW, srcH));
      const w = Math.max(1, Math.round(srcW * scale));
      const h = Math.max(1, Math.round(srcH * scale));

      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.save();
      if (mirrorHorizontal) {
        ctx.translate(w, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(sourceEl, 0, 0, w, h);
      ctx.restore();

      applyPixelFilter(ctx, w, h, activeFilter);
      triggerFlash();
      const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
      addCapturedDataUrl(dataUrl);
    }

    function captureFromVideo() {
      if (!cameraReady || !video.videoWidth || !video.videoHeight) {
        fileInput.click();
        return;
      }
      drawAndSaveFromSource(
        video,
        video.videoWidth,
        video.videoHeight,
        facingMode === 'user'
      );
    }

    async function startCamera() {
      setStatus('cam_status_starting');
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
        stream = null;
      }

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        cameraReady = false;
        fallbackBox.hidden = false;
        setStatus('cam_status_fallback');
        return;
      }

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1280 },
            height: { ideal: 960 }
          },
          audio: false
        });
        video.srcObject = stream;
        video.classList.toggle('mirrored', facingMode === 'user');
        await video.play();
        cameraReady = true;
        fallbackBox.hidden = true;
        shutterBtn.disabled = false;
        setStatus('cam_status_live');
      } catch {
        cameraReady = false;
        fallbackBox.hidden = false;
        setStatus('cam_status_fallback');
      }
    }

    filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        activeFilter = btn.dataset.filter || 'original';
        filterBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        video.style.filter = FILTER_CSS[activeFilter] || 'none';
      });
    });

    flipBtn.addEventListener('click', () => {
      facingMode = facingMode === 'environment' ? 'user' : 'environment';
      startCamera();
    });

    timerBtn.addEventListener('click', () => {
      timerSeconds = timerSeconds === 0 ? 3 : 0;
      timerBtn.setAttribute('aria-pressed', String(timerSeconds > 0));
      timerBtn.textContent = t(timerSeconds > 0 ? 'cam_timer_on' : 'cam_timer_off');
    });

    shutterBtn.addEventListener('click', () => {
      if (isCountingDown) return;
      if (timerSeconds === 0) {
        captureFromVideo();
        return;
      }

      isCountingDown = true;
      shutterBtn.disabled = true;
      let remaining = timerSeconds;
      countdownNum.textContent = String(remaining);
      countdownEl.hidden = false;

      const tick = setInterval(() => {
        remaining -= 1;
        if (remaining > 0) {
          countdownNum.textContent = String(remaining);
        } else {
          clearInterval(tick);
          countdownEl.hidden = true;
          isCountingDown = false;
          shutterBtn.disabled = false;
          captureFromVideo();
        }
      }, 1000);
    });

    fileInput.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        drawAndSaveFromSource(img, img.naturalWidth, img.naturalHeight, false);
        URL.revokeObjectURL(url);
        fileInput.value = '';
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        fileInput.value = '';
      };
      img.src = url;
    });

    clearAllBtn.addEventListener('click', () => {
      saveAlbum([]);
      renderAlbum();
    });

    window.addEventListener('beforeunload', () => {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    });

    renderAlbum();
    startCamera();
  }

  document.addEventListener('DOMContentLoaded', () => {
    initThemeToggle();
    initLanguageToggle();
    initDemoCamera();
  });
})();
