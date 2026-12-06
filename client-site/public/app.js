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
      hero_title: 'Collect every photo your guests take.',
      hero_subtitle:
        'Guests scan one QR code and shoot right in their phone browser — no app to install, no login, and every candid moment lands in one live shared album you control.',
      hero_cta_demo: 'Try the live camera',
      hero_cta_contact: 'Book on Instagram',
      hero_bullet_1: 'No app download',
      hero_bullet_2: 'No login or OTP',
      hero_bullet_3: 'Unlimited guests',
      hero_card_label: 'Live Event Wall',
      hero_card_title: 'Uploaded by Sita · just now',
      hero_card_badge: 'Live',

      why_kicker: 'Why Choose Us',
      why_title: 'Made for real weddings, from the first ritual to the last dance',
      why_lead:
        'Traditional disposable cameras run out and shared drive folders stay empty. GuestCam makes capturing memories effortless for every relative and friend.',
      why_1_t: 'No app required',
      why_1_d: 'Guests simply point their phone camera at your wedding QR code and start shooting in seconds.',
      why_2_t: 'No login or sign-up',
      why_2_d: 'Zero passwords, zero OTPs, zero friction — even grandparents can snap a photo on the first try.',
      why_3_t: 'Offline-friendly capture',
      why_3_d: 'Spotty venue signal? Photos queue safely on the guest’s phone and sync automatically once signal returns.',
      why_4_t: 'Private album you control',
      why_4_d: 'Invite-only access with Couple Studio moderation so only the moments you approve go public.',
      why_5_t: 'Blessings guestbook',
      why_5_d: 'Guests leave heartfelt wishes and short blessings alongside their photos for you to treasure forever.',
      why_6_t: 'Live slideshow wall',
      why_6_d: 'Stream incoming guest photos onto your reception projector or venue screen in real time.',
      why_7_t: 'TikTok-style reel',
      why_7_d: 'Browse the celebration as a smooth vertical story reel built for sharing with family and friends.',
      why_8_t: 'Works on every phone',
      why_8_d: 'Runs smoothly in Safari and Chrome on iPhone and Android without filling up anyone’s storage.',

      how_kicker: 'How It Works',
      how_title: 'Three simple steps for guests. Full control for you.',
      how_lead: 'Place a single QR card at the entrance, dining tables, or mandap and let the celebration unfold.',
      step_1_t: 'Scan the QR code',
      step_1_d: 'Guests scan your custom wedding QR code with their normal phone camera — it opens directly in their browser.',
      step_2_t: 'Shoot in the browser — even offline',
      step_2_d: 'Snap candid photos, 4-strip booth shots, or film filters even when venue Wi-Fi drops — shots save safely and upload automatically.',
      step_3_t: 'Land in the live album',
      step_3_d: 'Photos appear in one shared wedding album and on your live venue slideshow wall moments later.',
      studio_kicker: 'Couple Studio',
      studio_title: 'Curate every shot from your own dashboard',
      studio_desc: 'You always stay in charge of your wedding memories. Review incoming guest shots anytime and decide what shines.',
      studio_pill_1: 'Publish favorites',
      studio_pill_2: 'Hide off-moments',
      studio_pill_3: 'Download full ZIP',

      feat_kicker: 'Features',
      feat_title: 'Thoughtful details built around South Asian & modern weddings',
      feat_lead: 'From mehendi and swayambar to late-night dance floors, every feature feels natural on the big day.',
      feat_1_t: 'Instant QR Camera',
      feat_1_d: 'Opens directly in the browser with front/back camera flip, 3-2-1 countdown, flash, and wedding film filters.',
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

      gal_kicker: 'Celebrations',
      gal_title: 'Captured from the guest perspective',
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
      nav_faq: 'प्रश्नोत्तर',
      nav_home: 'गृहपृष्ठ',
      nav_try: 'क्यामेरा चलाउनुहोस्',
      lang_btn: 'English',
      theme_auto: 'थिम',

      hero_eyebrow: 'विवाह क्यामेरा अनुभव',
      hero_title: 'हरेक पाहुना बन्छन् तपाईंको फोटोग्राफर',
      hero_subtitle:
        'पाहुनाले एउटा QR कोड स्क्यान गर्छन् र फोनकै ब्राउजरबाट फोटो खिच्छन् — न कुनै एप, न लगइन; सबै रमाइला पल जोडीको नियन्त्रणमा रहेको एउटै लाइभ एल्बममा जम्मा हुन्छन्।',
      hero_cta_demo: 'लाइभ क्यामेरा चलाउनुहोस्',
      hero_cta_contact: 'Book on Instagram',
      hero_bullet_1: 'एप डाउनलोड गर्न नपर्ने',
      hero_bullet_2: 'हरेक फोनमा चल्ने',
      hero_bullet_3: 'जोडीको पूर्ण नियन्त्रण',
      hero_card_label: 'लाइभ साझा एल्बम',
      hero_card_title: '१४०+ पाहुनाले प्रत्यक्ष खिचेका पलहरू',
      hero_card_badge: 'लाइभ',

      why_kicker: 'किन हामीलाई रोज्ने',
      why_title: 'मण्डपदेखि रिसेप्सनको नाचसम्म, हरेक विवाहका लागि बनाइएको',
      why_lead:
        'डिस्पोजेबल क्यामेरा सकिन्छन् र साझा फोल्डर खाली नै रहन्छन्। GuestCam ले हरेक आफन्त र साथीका लागि फोटो खिच्न सजिलो बनाउँछ।',
      why_1_t: 'कुनै एप चाहिँदैन',
      why_1_d: 'पाहुनाले फोनको क्यामेराले विवाहको QR कोड स्क्यान गरेर तुरुन्तै फोटो खिच्न सक्छन्।',
      why_2_t: 'लगइन वा साइन-अप नचाहिने',
      why_2_d: 'पासवर्ड वा OTP को झन्झट छैन — हजुरबुबा-हजुरआमाले पनि सजिलै फोटो खिच्न सक्नुहुन्छ।',
      why_3_t: 'अफलाइनमा पनि भरपर्दो',
      why_3_d: 'पार्टी प्यालेसमा नेटवर्क कमजोर भए पनि फोटो फोनमै सुरक्षित रहन्छ र सिग्नल आउनासाथ एल्बममा पुग्छ।',
      why_4_t: 'तपाईंको नियन्त्रणमा निजी एल्बम',
      why_4_d: 'निमन्त्रित पाहुनाका लागि मात्र पहुँच र Couple Studio बाट तपाईंले चाहेको फोटो मात्र सार्वजनिक गर्ने सुविधा।',
      why_5_t: 'आशीर्वाद गेस्टबुक',
      why_5_d: 'पाहुनाले फोटोसँगै हृदयदेखिका शुभकामना र आशीर्वाद शब्दहरू लेखेर छोड्न सक्छन्।',
      why_6_t: 'लाइभ स्लाइडशो वाल',
      why_6_d: 'पाहुनाले खिचेका ताजा फोटोहरू रिसेप्सनको प्रोजेक्टर वा स्क्रिनमा तुरुन्तै देखाउनुहोस्।',
      why_7_t: 'टिकटक-शैलीको रिल',
      why_7_d: 'पूरा विवाहको सम्झनालाई परिवार र साथीहरूसँग रमाउँदै ठाडो स्टोरी रिलका रूपमा हेर्नुहोस्।',
      why_8_t: 'हरेक फोनमा चल्छ',
      why_8_d: 'iPhone र Android दुवैको Safari र Chrome मा कसैको फोन स्टोरेज नभरिएरै सहज चल्छ।',

      how_kicker: 'कसरी चल्छ',
      how_title: 'पाहुनाका लागि ३ सजिला चरण। जोडीका लागि पूर्ण नियन्त्रण।',
      how_lead: 'प्रवेशद्वार, टेबल वा मण्डपमा एउटा QR कार्ड राख्नुहोस् र रमाइलो सुरु हुन दिनुहोस्।',
      step_1_t: 'QR कोड स्क्यान गर्नुहोस्',
      step_1_d: 'पाहुनाले सामान्य फोन क्यामेराले विवाहको QR कोड स्क्यान गर्छन् — सिधै ब्राउजरमा खुल्छ।',
      step_2_t: 'ब्राउजरमै फोटो खिच्नुहोस्',
      step_2_d: 'सटर थिच्नुहोस्, विन्टेज फिल्टर लगाउनुहोस्, ३-सेकेन्ड टाइमर चलाउनुहोस् वा आशीर्वाद लेख्नुहोस्।',
      step_3_t: 'लाइभ एल्बममा जम्मा हुन्छ',
      step_3_d: 'सबै फोटो एउटै साझा विवाह एल्बम र कार्यक्रमको लाइभ स्लाइडशो वालमा क्षणभरमै देखिन्छन्।',
      studio_kicker: 'Couple Studio',
      studio_title: 'आफ्नै ड्यासबोर्डबाट हरेक फोटो छान्नुहोस्',
      studio_desc: 'विवाहका सम्झनाको नियन्त्रण सधैँ तपाईंको हातमा रहन्छ। पाहुनाका फोटो हेर्नुहोस् र कुन देखाउने आफैँ तय गर्नुहोस्।',
      studio_pill_1: 'मनपरेका प्रकाशित गर्नुहोस्',
      studio_pill_2: 'नचाहिने लुकाउनुहोस्',
      studio_pill_3: 'पूरा ZIP डाउनलोड गर्नुहोस्',

      feat_kicker: 'विशेषताहरू',
      feat_title: 'नेपाली र आधुनिक विवाहका पलहरूका लागि सोचेर बनाइएको',
      feat_lead: 'मेहेन्दी, स्वयंवरदेखि रातिको डान्स फ्लोरसम्म हरेक क्षण स्वाभाविक रूपमा कैद हुन्छ।',
      feat_1_t: 'तत्काल QR क्यामेरा',
      feat_1_d: 'फ्रन्ट/ब्याक क्यामेरा, ३-२-१ काउन्टडाउन, फ्ल्यास र फिल्म फिल्टरसहित ब्राउजरमै खुल्छ।',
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

      gal_kicker: 'उत्सवका झलक',
      gal_title: 'पाहुनाको नजरबाट कैद भएका पलहरू',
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
