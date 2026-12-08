(() => {
  'use strict';

  const LANG_KEY = 'wedcam_lang';
  const THEME_KEY = 'wedcam_theme';
  const ALBUM_KEY = 'wedcam_demo_album_v1';
  const MAX_ALBUM_PHOTOS = 30;

  const I18N = {
    en: {
      /* Shared Navigation & Footer */
      nav_home: 'Home',
      nav_why: 'Why Us',
      nav_features: 'Features',
      nav_gallery: 'Moments',
      nav_pricing: 'Pricing',
      nav_faq: 'FAQ',
      nav_try: 'Try Camera',
      lang_btn: 'नेपाली',
      footer_tag: 'Private QR event camera & live shared album for weddings and celebrations across Nepal.',
      footer_col_explore: 'Explore',
      footer_col_plan: 'Plan',
      footer_col_connect: 'Connect',
      footer_credits: 'Media Credits',
      footer_copy: '© GuestCam Nepal — Every guest becomes your photographer.',

      /* Home Page */
      hero_laurel: '#1 QR Event Camera in Nepal',
      hero_title_prefix: 'Easily Collect Photos From Every Guest At Your',
      hero_subtitle: 'Gather every photo & 60s video from your guests into one private live album — no apps, no logins, even offline. So simple even grandma can use it.',
      hero_cta_demo: 'Try Live Camera',
      hero_cta_watch: 'Watch How It Works',
      hero_cta_pricing: 'See Pricing',
      hero_cta_contact: 'Book on Instagram',
      hero_micro_note: 'Test free right now. Setup in under 2 minutes.',
      hero_phone_btn: 'Upload Photos',

      occ_label: 'Made for',
      occ_1: 'Weddings',
      occ_2: 'Engagements',
      occ_3: 'Birthdays',
      occ_4: 'Anniversaries',
      occ_5: 'Graduations',
      occ_6: 'Corporate',

      how_kicker: 'How it works',
      how_title: 'Scan, shoot, relive.',
      step_1_t: 'Scan the table QR',
      step_1_d: 'Opens in Safari or Chrome. Zero apps or logins.',
      step_2_t: 'Shoot — even offline',
      step_2_d: 'Original HD photos, 60s video & 4-strip booth.',
      step_3_t: 'Watch live & keep',
      step_3_d: 'Stream on the hall screen or 1-click ZIP.',

      home_vid_kicker: 'See GuestCam in action',
      home_vid_title: 'Interactive guide & walkthrough.',
      home_vid_more: 'Moments gallery →',
      home_vid_1_badge: 'Visual Guide · Slot 1',
      anim_step_1: '1. Scan QR',
      anim_step_2: '2. Click Photo',
      anim_step_3: '3. Live Album',
      home_vid_1_title: 'Scan-to-Share Animation Guide',
      home_vid_1_cap: 'Reserved space for our looping guest guide video.',
      home_vid_2_badge: 'YouTube Video · Slot 2',
      home_vid_2_pill: '60s Walkthrough · Embed Ready',
      home_vid_2_title: 'GuestCam Nepal Walkthrough',
      home_vid_2_cap: 'Reserved YouTube video slot showing a real wedding live.',

      hub_kicker: 'Explore GuestCam',
      hub_title: 'Jump straight to what you need.',
      tile_why_t: 'Why couples switch',
      tile_why_d: 'WhatsApp vs GuestCam →',
      tile_feat_t: 'Booth, Wall & Vault',
      tile_feat_d: '60s video & 10 GB cloud →',
      tile_gal_t: 'Real gallery',
      tile_gal_d: 'Photos & live clips →',
      tile_faq_t: 'Quick answers',
      tile_faq_d: 'Offline Wi-Fi & booking →',
      tile_price_t: 'From NPR 2,499',
      tile_price_d: 'Wedding Pair Pack NPR 4,999 (Save NPR 999) →',

      cta_title: 'Try it on your phone right now.',
      cta_sub: 'Free browser demo, or DM @guestcam_nepal to book.',

      /* Why Us Page */
      why_page_eyebrow: 'Why GuestCam Nepal',
      why_page_title: 'Why couples & families across Nepal switch to GuestCam.',
      why_page_lead: 'Your photographer captures the stage. GuestCam captures the table laughs, baraat energy, and late-night hugs — without chasing 200 phones.',
      cmp_old_badge: 'The usual headache',
      cmp_old_title: 'WhatsApp & Drive Links',
      cmp_old_1: 'Chasing 200 friends for weeks — and still missing half the photos',
      cmp_old_2: 'WhatsApp & Messenger crush photos and videos into blurry copies',
      cmp_old_3: 'Drive links force Google logins, so elders and relatives give up',
      cmp_old_4: 'Weak banquet Wi-Fi fails uploads mid-party and shots stay trapped',
      cmp_old_5: 'Waiting 4–8 weeks just to relive a single candid from reception',
      cmp_new_badge: 'With GuestCam Nepal',
      cmp_new_title: 'Every photo & video, ready tonight',
      cmp_new_1: 'Original-quality HD photos & 60s videos straight into one private album',
      cmp_new_2: 'Works offline inside crowded party palaces — auto-syncs when signal returns',
      cmp_new_3: 'Scan once, tap once — zero app download, zero login, friendly for all ages',
      cmp_new_4: 'Stream candids live on the reception projector & wake up to 1,000+ memories',
      cmp_new_5: 'Lifelong personal site + 10 GB private cloud — keep memories off your phone storage',

      why_pillars_kicker: 'Built for real Nepali venues',
      why_pillars_title: 'Four things generic photo apps get wrong.',
      why_3_t: '100% Offline Banquet Sync',
      why_3_d: 'No hall Wi-Fi? Shots save safely on the guest’s phone and auto-upload the second signal returns.',
      why_2_t: 'Elders-Friendly Nepali & English Voice Guide',
      why_2_d: 'One-tap guest badges and natural Nepali voice prompts make it effortless for parents and grandparents.',
      why_hd_t: 'Original-Quality HD Photos & 60s Video',
      why_hd_d: 'Zero messaging compression. Every photo and 60-second video arrives crisp and ready to print or share.',
      why_4_t: 'Private Host Studio & 3rd Couple Vault',
      why_4_d: 'Moderate shots, export 1-click ZIPs, and keep private couple memories in your 3rd Vault with 10 GB cloud.',

      why_ed_kicker: 'Designed for every generation',
      why_ed_title: 'From grandparents at the mandap to college friends on the dance floor.',
      why_ed_body: 'When there is no app to install and no password to remember, everyone actually participates. You get hundreds of real angles you would never see otherwise.',
      stat_open: 'To open camera',
      stat_apps: 'Apps or logins',
      stat_offline: 'Offline-ready',

      /* Features Page */
      feat_kicker: 'Product Features',
      feat_page_title: 'Every tool to capture, stream & keep your celebration.',
      feat_page_lead: 'Designed so guests of every generation succeed on the first tap — from Mehendi to the final reception dance.',
      f1_label: 'Instant QR Access',
      f1_title: 'One QR card on every table. Zero apps to install.',
      f1_desc: 'Guests scan with their normal iPhone or Android camera — opens in Safari or Chrome in 2 seconds.',
      f1_c1: 'Printable table cards, entrance signs & WhatsApp invite link',
      f1_c2: 'Zero app downloads, zero sign-ups, zero passwords',
      f1_c3: 'Nepali & English voice guide for elders',
      f2_label: 'Live Shared Album',
      f2_title: 'Every candid shot in one private album — live tonight.',
      f2_desc: 'Organize memories by ceremony tags (Mehendi, Swayamvar, Reception) and download everything in 1 click.',
      f2_c1: 'Offline-proof queue syncs automatically when venue signal returns',
      f2_c2: 'Custom ceremony tags & guest badges',
      f2_c3: '1-click full original-resolution ZIP download',
      f3_label: 'Creative Camera Modes',
      feat_1_t: '60s HD Video, 4-Strip Photo Booth & Filters',
      feat_1_d: '4-strip countdown booth, Flash Drag party glow, vintage film & crisp 60s video right inside the browser.',
      f3_c1: '3-2-1 automatic 4-frame photo booth strips',
      f3_c2: 'Flash Drag, Vintage Film, B&W & Vivid filters',
      f3_c3: 'Crisp 60-second HD videos with sound',
      f3_cta: 'Test filters in Live Demo',
      f4_label: 'Live Hall Screen',
      why_6_t: 'Live Reception Projector Wall',
      why_6_d: 'Open one link on any venue laptop, TV, or LED wall to stream approved guest photos live during dinner.',
      f4_c1: 'Auto-refreshes as guests shoot from their tables',
      f4_c2: 'Displays your QR code on screen so more guests join in',
      f4_c3: 'Full Host Studio moderation before anything appears',
      f5_label: 'Total Privacy & Control',
      f5_c1: 'Approve, hide, or favorite any guest upload in 1 tap',
      f5_c2: 'Dedicated 3rd Couple-Only Private Vault album',
      f5_c3: '10 GB private cloud included — save your phone storage',
      f6_label: 'Relive & Read Forever',
      why_5_t: 'TikTok-Style Vertical Reel & Blessings Book',
      why_5_d: 'Swipe through your celebration in a vertical reel with double-tap likes, paired with a digital Wedding Blessings & Party Messages book.',
      f6_c1: 'Smooth vertical story reel for photos & 60s clips',
      f6_c2: 'Warm English & Nepali wishes saved right beside portraits',
      f6_c3: 'Share one lifelong personal link with family abroad',
      feat_cta_title: 'Ready to try the camera yourself?',
      feat_cta_sub: 'Test filters and shutter speed on your phone, or compare our transparent Nepal plans.',

      /* Pricing Page */
      price_kicker: 'Honest Nepal Pricing · Pair & Save',
      price_title: 'Less than one flower garland. Every guest’s memories forever.',
      price_lead: 'One flat fee, unlimited guests, original HD photos & videos, and offline-proof capture.',
      p1_kicker: '1 Event · 7-Day Album',
      p1_name: 'Single Event',
      p1_desc: 'Birthdays, engagements, baby showers, house parties & single-day celebrations.',
      p1_unit: '7-day online album · 1-click ZIP download',
      p1_f1: 'Unlimited guests — zero per-guest fees',
      p1_f2: 'Original-quality HD photos & videos',
      p1_f3: 'Offline-proof capture for weak venue Wi-Fi',
      p1_f4: 'Live shared album, vertical reel & Messages book',
      p1_f5: '7-day online gallery + 1-click full ZIP download',
      p1_cta: 'Book Single Event',
      p2_badge: 'Most Popular · Lifelong Site + 2 Days',
      p2_kicker: 'Mehendi + Wedding or Wedding + Reception',
      p2_name: 'Wedding Pair Pack',
      p2_desc: '2 celebration days + lifelong personal site + 10 GB private cloud & 3rd Couple Vault.',
      p2_save: 'Save NPR 999',
      p2_unit: 'Lifelong Personal Site · 10 GB Private Cloud',
      p2_f1: '2 celebration days + lifelong personal photo & video site',
      p2_f2: '3rd Couple-Only Private Vault Album + 10 GB private cloud',
      p2_f3: 'Unlimited guests, original HD photos & 60s videos (offline-proof)',
      p2_f4: '4-Strip Photo Booth, Flash Drag, filters & custom tags',
      p2_f5: 'Blessings book, Host Studio, Live Wall + printable QR pack',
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
      inc_1_t: 'Unlimited Guests',
      inc_1_d: '50 or 500 guests — zero extra fees.',
      inc_2_t: 'No App or Login',
      inc_2_d: 'Works in Safari & Chrome in 2 seconds.',
      inc_3_t: 'Offline Banquet Sync',
      inc_3_d: 'Never lose a shot when hall Wi-Fi drops.',
      inc_4_t: '1-Click Original ZIP',
      inc_4_d: 'Download every full-res memory at once.',
      price_note: 'Test the live camera on your own phone before booking. DM @guestcam_nepal on Instagram with your event date to lock your private link in minutes.',
      price_demo_btn: 'Try Camera Demo',
      price_ig_btn: 'DM @guestcam_nepal',

      /* Gallery / Moments Page */
      gal_kicker: 'Real moments',
      gal_home_title: 'Candid shots from every table.',
      gal_see_all: 'See all moments →',
      gal_title: 'The candid shots your photographer can’t be everywhere for.',
      gal_lead: 'Unscripted laughter, marigold garlands, table toasts, and live reception walls captured straight from guest phones.',
      gal_f_all: 'All',
      gal_f_weddings: 'Weddings',
      gal_f_candids: 'Candids',
      gal_f_booth: 'Booth & Wall',
      gal_tag_clip: 'Live Clip',
      gal_tag_booth: '4-Strip Booth',
      gal_tag_wall: 'Live Wall',
      gal_cap_1: 'Sparkler exit · captured from the crowd',
      gal_cap_couple: 'Golden-hour marigold candids',
      gal_cap_2: 'Close-ups from family at the mandap',
      gal_cap_3: 'Dance floor energy',
      gal_cap_4: 'Table toasts & behind-the-scenes clips',
      gal_c_qr: 'Scanning the tabletop QR card',
      gal_c_booth: '4-strip in-browser photo booth',
      gal_c_wall: 'Live reception projector wall',
      gal_c4: 'Warm outdoor embrace after vows',
      gal_c5: 'Evening reception toast with friends',
      gal_c8: 'First dance under fairy lights',
      gal_c9: 'Cheers from the family table',
      gal_cta_title: 'Want your celebration album to look like this?',
      gal_cta_sub: 'Try our interactive browser camera right now or check our flat Nepal pricing.',

      /* FAQ Page */
      faq_kicker: 'FAQ',
      faq_title: 'Quick answers before your big day.',
      faq_lead: 'Everything you need to know about QR scanning, weak banquet Wi-Fi, privacy, and booking.',
      faq_1_q: 'Do guests need to install an app or create an account?',
      faq_1_a: 'No. Guests scan your QR code with their normal phone camera and start shooting in Safari or Chrome immediately — zero app downloads, zero passwords, zero logins.',
      faq_2_q: 'What if the banquet hall or venue has weak Wi-Fi?',
      faq_2_a: 'GuestCam is built for crowded Nepali party palaces. Photos and videos save safely on the guest’s phone first and auto-upload in the background the moment signal returns.',
      faq_3_q: 'Are our photos private, and what is the 3rd Couple Vault?',
      faq_3_a: 'Yes. Only guests with your private QR code or link can enter, and you can hide any photo from Host Studio. Wedding Pair Pack & VIP also include a locked 3rd Couple-Only Private Vault album with 10 GB private cloud storage.',
      faq_4_q: 'How do we download all photos and videos after the event?',
      faq_4_a: 'Open your Host Studio and tap Download ZIP to save every original-resolution photo and video to your laptop or phone in one click.',
      faq_5_q: 'How does the local demo camera on this website work?',
      faq_5_a: 'The demo page runs completely on your own phone so you can test the shutter, timer, and film filters. Nothing is uploaded until you book your own private event site.',
      faq_6_q: 'How do we book and get our printable QR cards?',
      faq_6_a: 'Send a DM to @guestcam_nepal on Instagram with your event dates and couple names. We set up your private album and send print-ready QR cards (or deliver printed standees on VIP) within minutes.',
      faq_book_kicker: 'Fast Booking',
      faq_book_title: 'Book in 2 Minutes on Instagram @guestcam_nepal',
      faq_book_desc: 'Send us your wedding or celebration dates on Instagram DM. We’ll reply quickly with your custom preview and QR card pack.',

      /* Demo Camera Page */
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
      filter_flash_drag: 'Flash Drag',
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
      /* Shared Navigation & Footer */
      nav_home: 'गृहपृष्ठ',
      nav_why: 'किन हामी?',
      nav_features: 'विशेषताहरू',
      nav_gallery: 'झलकहरू',
      nav_pricing: 'मूल्य',
      nav_faq: 'प्रश्नोत्तर',
      nav_try: 'क्यामेरा चलाउनुहोस्',
      lang_btn: 'English',
      footer_tag: 'नेपालका विवाह र उत्सवहरूका लागि निजी QR इभेन्ट क्यामेरा र लाइभ साझा एल्बम।',
      footer_col_explore: 'अन्वेषण',
      footer_col_plan: 'योजना',
      footer_col_connect: 'सम्पर्क',
      footer_credits: 'मिडिया क्रेडिट',
      footer_copy: '© GuestCam Nepal — हरेक पाहुना बन्छन् तपाईंको फोटोग्राफर।',

      /* Home Page */
      hero_laurel: 'नेपालको #१ QR इभेन्ट क्यामेरा',
      hero_title_prefix: 'हरेक पाहुनाका फोटो सहजै सँगाल्नुहोस् तपाईंको',
      hero_subtitle: 'पाहुनाले खिचेका हरेक फोटो र ६० से. भिडियो एउटै निजी लाइभ एल्बममा — न एप, न लगइन, अफलाइनमा पनि। हजुरआमा-हजुरबुबाले समेत सजिलै चलाउन सक्ने।',
      hero_cta_demo: 'लाइभ क्यामेरा चलाउनुहोस्',
      hero_cta_watch: 'कसरी चल्छ हेर्नुहोस्',
      hero_cta_pricing: 'मूल्य हेर्नुहोस्',
      hero_cta_contact: 'Instagram मा बुक',
      hero_micro_note: 'अहिले नै निःशुल्क परीक्षण गर्नुहोस्। २ मिनेटमै तयार।',
      hero_phone_btn: 'फोटो अपलोड गर्नुहोस्',

      occ_label: 'उपयुक्त उत्सव',
      occ_1: 'विवाह',
      occ_2: 'इन्गेजमेन्ट',
      occ_3: 'जन्मदिन',
      occ_4: 'वार्षिकोत्सव',
      occ_5: 'दीक्षान्त',
      occ_6: 'कर्पोरेट',

      how_kicker: 'कसरी चल्छ',
      how_title: 'स्क्यान, क्लिक, सम्झना।',
      step_1_t: 'टेबलको QR स्क्यान गर्नुहोस्',
      step_1_d: 'Safari वा Chrome मै खुल्छ — न एप, न लगइन।',
      step_2_t: 'खिच्नुहोस् — अफलाइनमा पनि',
      step_2_d: 'सक्कली HD फोटो, ६० से. भिडियो र ४-स्ट्रिप बुथ।',
      step_3_t: 'लाइभ हेर्नुहोस् र राख्नुहोस्',
      step_3_d: 'हलको स्क्रिनमा देखाउनुहोस् वा १-क्लिक ZIP।',

      home_vid_kicker: 'GuestCam कसरी चल्छ हेर्नुहोस्',
      home_vid_title: 'अन्तर्क्रियात्मक गाइड र भिडियो।',
      home_vid_more: 'झलक ग्यालेरी →',
      home_vid_1_badge: 'भिजुअल गाइड · स्लट १',
      anim_step_1: '१. QR स्क्यान',
      anim_step_2: '२. फोटो क्लिक',
      anim_step_3: '३. लाइभ एल्बम',
      home_vid_1_title: 'स्क्यान-टु-सेयर एनिमेसन गाइड',
      home_vid_1_cap: 'हाम्रो लुपिङ पाहुना गाइड भिडियोका लागि आरक्षित स्थान।',
      home_vid_2_badge: 'YouTube भिडियो · स्लट २',
      home_vid_2_pill: '६० से. वाकथ्रु · चाँडै आउँदै',
      home_vid_2_title: 'GuestCam Nepal वाकथ्रु',
      home_vid_2_cap: 'वास्तविक विवाहको लाइभ दृश्य देखाउने YouTube भिडियो स्लट।',

      hub_kicker: 'GuestCam अन्वेषण',
      hub_title: 'चाहेको खण्डमा सीधै जानुहोस्।',
      tile_why_t: 'किन नेपाली जोडीले रोज्छन्',
      tile_why_d: 'WhatsApp बनाम GuestCam →',
      tile_feat_t: 'बुथ, वाल र निजी भल्ट',
      tile_feat_d: '६० से. भिडियो र १० GB क्लाउड →',
      tile_gal_t: 'वास्तविक ग्यालेरी',
      tile_gal_d: 'फोटो र लाइभ क्लिप →',
      tile_faq_t: 'छिटो उत्तरहरू',
      tile_faq_d: 'अफलाइन वाइफाइ र बुकिङ →',
      tile_price_t: 'रु २,४९९ बाट सुरु',
      tile_price_d: 'वेडिङ पेयर प्याक रु ४,९९९ (रु ९९९ बचत) →',

      cta_title: 'अहिले नै आफ्नै फोनमा परीक्षण गर्नुहोस्।',
      cta_sub: 'निःशुल्क डेमो चलाउनुहोस् वा @guestcam_nepal मा बुक गर्नुहोस्।',

      /* Why Us Page */
      why_page_eyebrow: 'किन GuestCam Nepal',
      why_page_title: 'नेपालभरका जोडी र परिवारहरूले किन GuestCam रोज्छन्।',
      why_page_lead: 'फोटोग्राफरले स्टेज खिच्नुहुन्छ। GuestCam ले हरेक टेबलको हाँसो, जन्तीको रौनक र आत्मीय पल त्यही रात तपाईंको हातमा पुर्‍याउँछ।',
      cmp_old_badge: 'पुरानो झन्झट',
      cmp_old_title: 'WhatsApp र Drive लिंक',
      cmp_old_1: 'हप्तौंसम्म २०० साथीलाई फोटो पठाऊ भन्नुपर्ने — तैपनि आधा फोटो नआउने',
      cmp_old_2: 'WhatsApp र Messenger ले फोटो र भिडियो कम्प्रेस गरेर धमिलो बनाइदिने',
      cmp_old_3: 'Drive मा गुगल लगइन चाहिने भएकाले ज्येष्ठ पाहुनाले अपलोड नगर्ने',
      cmp_old_4: 'पार्टी प्यालेसमा वाइफाइ कमजोर हुँदा अपलोड रोकिने र फोटो फोनमै हराउने',
      cmp_old_5: 'आफ्नै रिसेप्सनको रमाइलो पल हेर्न ४–८ हप्ता कुर्नुपर्ने',
      cmp_new_badge: 'GuestCam नेपालसँग',
      cmp_new_title: 'हरेक फोटो र भिडियो, आजै राति तयार',
      cmp_new_1: 'सक्कली HD फोटो र ६० से. भिडियो एउटै निजी एल्बममा सुरक्षित',
      cmp_new_2: 'भीडभाड पार्टी प्यालेसमा अफलाइनमै चल्ने — सिग्नल आउनासाथ आफैँ अपलोड',
      cmp_new_3: 'एक स्क्यान, एक ट्याप — न एप, न लगइन, हरेक उमेरका पाहुनामैत्री',
      cmp_new_4: 'त्यही रात हलको प्रोजेक्टरमा लाइभ देखिने र भोलिपल्टै १,०००+ सम्झना तयार',
      cmp_new_5: 'आजीवन व्यक्तिगत साइट + १० GB निजी क्लाउड — फोन स्टोरेज जोगाउनुहोस्',

      why_pillars_kicker: 'नेपाली ब्याङ्क्वेटका लागि निर्मित',
      why_pillars_title: 'सामान्य फोटो एपहरूले नसक्ने चार कुरा।',
      why_3_t: '१००% अफलाइन ब्याङ्क्वेट सिङ्क',
      why_3_d: 'हलको वाइफाइ नचले पनि फोटो पाहुनाको फोनमै सुरक्षित रहन्छ र सिग्नल आउनासाथ अपलोड हुन्छ।',
      why_2_t: 'ज्येष्ठ पाहुनामैत्री नेपाली र अंग्रेजी आवाज गाइड',
      why_2_d: 'एकै ट्यापको पाहुना ब्याज र सरल नेपाली आवाज निर्देशनले आमाबुवा र हजुरबुवा-हजुरआमालाई सजिलो बनाउँछ।',
      why_hd_t: 'सक्कली गुणस्तरको HD फोटो र ६० से. भिडियो',
      why_hd_d: 'कुनै कम्प्रेसन छैन। हरेक फोटो र भिडियो प्रिन्ट वा सेयर गर्न तयार सफा गुणस्तरमा आउँछ।',
      why_4_t: 'निजी Host Studio र तेस्रो दम्पती भल्ट',
      why_4_d: 'फोटो छान्नुहोस्, १-क्लिक ZIP डाउनलोड गर्नुहोस् र १० GB क्लाउडसहितको तेस्रो निजी भल्टमा दम्पतीका सम्झना राख्नुहोस्।',

      why_ed_kicker: 'हरेक पुस्ताका लागि बनाइएको',
      why_ed_title: 'मण्डपमा बसेका मान्यजनदेखि डान्स फ्लोरका साथीहरूसम्म।',
      why_ed_body: 'एप डाउनलोड र पासवर्डको झन्झट नहुँदा सबै पाहुनाले रमाउँदै फोटो खिच्छन्। तपाईंले नदेखेका सयौँ आत्मीय कोणहरू सँगालिन्छन्।',
      stat_open: 'क्यामेरा खुल्ने समय',
      stat_apps: 'एप वा लगइन',
      stat_offline: 'अफलाइन क्षमता',

      /* Features Page */
      feat_kicker: 'मुख्य विशेषताहरू',
      feat_page_title: 'उत्सव कैद गर्न, लाइभ देखाउन र सधैँ सुरक्षित राख्न चाहिने सबै कुरा।',
      feat_page_lead: 'मेहेन्दीदेखि रिसेप्सनको अन्तिम नाचसम्म हरेक उमेरका पाहुनाले पहिलो ट्यापमै चलाउन सक्ने।',
      f1_label: 'तुरुन्त QR पहुँच',
      f1_title: 'हरेक टेबलमा एउटा QR कार्ड। कुनै एप डाउनलोड गर्नु पर्दैन।',
      f1_desc: 'सामान्य iPhone वा Android क्यामेराले स्क्यान गर्नासाथ २ सेकेन्डमा Safari वा Chrome मा खुल्छ।',
      f1_c1: 'प्रिन्टेबल टेबल कार्ड, स्वागत बोर्ड र WhatsApp निमन्त्रणा लिंक',
      f1_c2: 'न एप डाउनलोड, न साइन-अप, न पासवर्ड',
      f1_c3: 'ज्येष्ठ पाहुनाका लागि नेपाली र अंग्रेजी आवाज गाइड',
      f2_label: 'लाइभ साझा एल्बम',
      f2_title: 'हरेक क्यान्डिड पल एउटै निजी एल्बममा — आजै राति।',
      f2_desc: 'मेहेन्दी, स्वयंवर र रिसेप्सन ट्यागअनुसार सम्झना मिलाउनुहोस् र १ क्लिकमा डाउनलोड गर्नुहोस्।',
      f2_c1: 'सिग्नल फर्किनासाथ आफैँ अपलोड हुने अफलाइन क्यु',
      f2_c2: 'कस्टम कार्यक्रम ट्याग र पाहुना ब्याज',
      f2_c3: '१-क्लिकमा सक्कली गुणस्तरको पूरा ZIP डाउनलोड',
      f3_label: 'रचनात्मक क्यामेरा मोडहरू',
      feat_1_t: '६० से. HD भिडियो, ४-स्ट्रिप फोटो बुथ र फिल्टर',
      feat_1_d: '४-स्ट्रिप काउन्टडाउन बुथ, Flash Drag पार्टी ग्लो, भिन्टेज फिल्म र सफा ६० से. भिडियो सीधै ब्राउजरमै।',
      f3_c1: '३-२-१ स्वचालित ४-फ्रेम फोटो बुथ स्ट्रिप',
      f3_c2: 'Flash Drag, भिन्टेज फिल्म, B&W र Vivid फिल्टर',
      f3_c3: 'आवाजसहितको सफा ६० सेकेन्डको HD भिडियो',
      f3_cta: 'लाइभ डेमोमा फिल्टर परीक्षण गर्नुहोस्',
      f4_label: 'हलको लाइभ स्क्रिन',
      why_6_t: 'लाइभ रिसेप्सन प्रोजेक्टर वाल',
      why_6_d: 'हलको जुनसुकै ल्यापटप, टिभी वा LED स्क्रिनमा एउटा लिंक खोलेर स्वीकृत फोटोहरू लाइभ देखाउनुहोस्।',
      f4_c1: 'पाहुनाले फोटो खिच्दै जाँदा आफैँ अपडेट हुने',
      f4_c2: 'थप पाहुना जोडिन स्क्रिनमै QR कोड देखिने',
      f4_c3: 'कुनै पनि फोटो देखिनुअघि Host Studio बाट पूर्ण नियन्त्रण',
      f5_label: 'पूर्ण गोपनीयता र नियन्त्रण',
      f5_c1: 'एकै ट्यापमा फोटो स्वीकृत गर्न, लुकाउन वा मनपराउन मिल्ने',
      f5_c2: 'दम्पती मात्रका लागि तेस्रो निजी भल्ट एल्बम',
      f5_c3: '१० GB निजी क्लाउड समावेश — फोन स्टोरेज जोगाउनुहोस्',
      f6_label: 'सधैँ हेर्नुहोस् र पढ्नुहोस्',
      why_5_t: 'टिकटक-शैलीको ठाडो रिल र आशीर्वाद पुस्तक',
      why_5_d: 'डबल-ट्याप लाइकसहित ठाडो रिलमा उत्सव हेर्नुहोस् र विवाह आशीर्वाद तथा पार्टी सन्देश पुस्तक सँगाल्नुहोस्।',
      f6_c1: 'फोटो र ६० से. क्लिपका लागि सहज ठाडो स्टोरी रिल',
      f6_c2: 'फोटोसँगै नेपाली र अंग्रेजी शुभकामना सन्देश सुरक्षित',
      f6_c3: 'विदेशमा रहेका आफन्तसँग एउटै आजीवन लिंक सेयर गर्नुहोस्',
      feat_cta_title: 'आफैँ क्यामेरा चलाएर हेर्न तयार हुनुहुन्छ?',
      feat_cta_sub: 'आफ्नै फोनमा फिल्टर र सटर परीक्षण गर्नुहोस् वा स्पष्ट नेपाली मूल्य हेर्नुहोस्।',

      /* Pricing Page */
      price_kicker: 'स्पष्ट नेपाली मूल्य · जोडी प्याक बचत',
      price_title: 'एउटा मालाको खर्चभन्दा कममा — हरेक पाहुनाका सम्झना सधैँका लागि।',
      price_lead: 'एउटै स्पष्ट शुल्क, असीमित पाहुना, सक्कली HD फोटो र भिडियो, र अफलाइन सुरक्षा।',
      p1_kicker: '१ कार्यक्रम · ७ दिने एल्बम',
      p1_name: 'सिंगल इभेन्ट',
      p1_desc: 'जन्मदिन, इन्गेजमेन्ट, बेबी सावर, हाउस पार्टी र एकदिने उत्सवका लागि।',
      p1_unit: '७ दिन अनलाइन एल्बम · १-क्लिक ZIP डाउनलोड',
      p1_f1: 'असीमित पाहुना — प्रति पाहुना कुनै अतिरिक्त शुल्क छैन',
      p1_f2: 'सक्कली HD गुणस्तरका फोटो र भिडियो',
      p1_f3: 'हलको वाइफाइ कमजोर हुँदा पनि अफलाइन चल्ने',
      p1_f4: 'लाइभ साझा एल्बम, ठाडो रिल र सन्देश पुस्तक',
      p1_f5: '७ दिन अनलाइन ग्यालेरी + १-क्लिक पूरा ZIP डाउनलोड',
      p1_cta: 'सिंगल इभेन्ट बुक गर्नुहोस्',
      p2_badge: 'सबैभन्दा लोकप्रिय · आजीवन साइट + २ दिन',
      p2_kicker: 'मेहेन्दी + विवाह वा विवाह + रिसेप्सन',
      p2_name: 'वेडिङ पेयर प्याक',
      p2_desc: '२ दिनको उत्सव + आजीवन व्यक्तिगत साइट + १० GB निजी क्लाउड र तेस्रो दम्पती भल्ट।',
      p2_save: 'रु ९९९ बचत',
      p2_unit: 'आजीवन व्यक्तिगत साइट · १० GB निजी क्लाउड',
      p2_f1: '२ दिनको उत्सव + आजीवन व्यक्तिगत फोटो र भिडियो साइट',
      p2_f2: 'तेस्रो दम्पती-मात्र निजी भल्ट एल्बम + १० GB निजी क्लाउड',
      p2_f3: 'असीमित पाहुना, सक्कली HD फोटो र ६० से. भिडियो (अफलाइन-मैत्री)',
      p2_f4: '४-स्ट्रिप फोटो बुथ, Flash Drag, फिल्टर र कस्टम ट्याग',
      p2_f5: 'आशीर्वाद पुस्तक, Host Studio, लाइभ वाल + प्रिन्टेबल QR प्याक',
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
      inc_1_t: 'असीमित पाहुना',
      inc_1_d: '५० वा ५०० पाहुना — कुनै अतिरिक्त शुल्क छैन।',
      inc_2_t: 'न एप, न लगइन',
      inc_2_d: 'Safari र Chrome मा २ सेकेन्डमै खुल्छ।',
      inc_3_t: 'अफलाइन ब्याङ्क्वेट सिङ्क',
      inc_3_d: 'हलको वाइफाइ जाँदा पनि एउटा फोटो हराउँदैन।',
      inc_4_t: '१-क्लिक सक्कली ZIP',
      inc_4_d: 'सबै उच्च-गुणस्तरका सम्झना एकैपटक डाउनलोड।',
      price_note: 'बुक गर्नुअघि आफ्नै फोनमा लाइभ क्यामेरा परीक्षण गर्नुहोस्। कार्यक्रमको मितिसहित @guestcam_nepal मा Instagram DM पठाई केही मिनेटमै बुक गर्नुहोस्।',
      price_demo_btn: 'क्यामेरा डेमो चलाउनुहोस्',
      price_ig_btn: '@guestcam_nepal मा DM गर्नुहोस्',

      /* Gallery / Moments Page */
      gal_kicker: 'वास्तविक पलहरू',
      gal_home_title: 'हरेक टेबलका जीवन्त सम्झना।',
      gal_see_all: 'सबै झलक हेर्नुहोस् →',
      gal_title: 'तपाईंको फोटोग्राफर पुग्न नभ्याउने हरेक रमाइला पल।',
      gal_lead: 'मञ्च बाहिरको हाँसो, वरमाला, टेबल टोस्ट र लाइभ रिसेप्सन वाल पाहुनाकै फोनबाट कैद।',
      gal_f_all: 'सबै',
      gal_f_weddings: 'विवाह',
      gal_f_candids: 'क्यान्डिड',
      gal_f_booth: 'बुथ र वाल',
      gal_tag_clip: 'लाइभ क्लिप',
      gal_tag_booth: '४-स्ट्रिप बुथ',
      gal_tag_wall: 'लाइभ वाल',
      gal_cap_1: 'स्पार्कलर बिदाइ · पाहुनाको बीचबाट कैद',
      gal_cap_couple: 'सयपत्री मालासहितको सुनौलो पल',
      gal_cap_2: 'मण्डपमा परिवारका नजिकका पल',
      gal_cap_3: 'डान्स फ्लोरको उमङ्ग',
      gal_cap_4: 'टेबल टोस्ट र पर्दापछाडिका भिडियो क्लिप',
      gal_c_qr: 'टेबलटप QR कार्ड स्क्यान गर्दै',
      gal_c_booth: 'ब्राउजरमै ४-स्ट्रिप फोटो बुथ',
      gal_c_wall: 'लाइभ रिसेप्सन प्रोजेक्टर वाल',
      gal_c4: 'फेरालगत्तैको आत्मीय अँगालो',
      gal_c5: 'साथीहरूसँग साँझको चियर्स',
      gal_c8: 'झिलिमिली बत्तीमुनि पहिलो नाच',
      gal_c9: 'परिवारको टेबलमा उत्सवको टोस्ट',
      gal_cta_title: 'आफ्नो उत्सवको एल्बम पनि यस्तै बनाउन चाहनुहुन्छ?',
      gal_cta_sub: 'अहिले नै लाइभ ब्राउजर क्यामेरा चलाएर हेर्नुहोस् वा स्पष्ट नेपाली मूल्य हेर्नुहोस्।',

      /* FAQ Page */
      faq_kicker: 'प्रश्नोत्तर',
      faq_title: 'विवाहअघि जान्नुपर्ने छिटो उत्तरहरू।',
      faq_lead: 'QR स्क्यान, कमजोर ब्याङ्क्वेट वाइफाइ, गोपनीयता र बुकिङबारे सबै जानकारी।',
      faq_1_q: 'के पाहुनाले कुनै एप डाउनलोड गर्न वा खाता खोल्नुपर्छ?',
      faq_1_a: 'पर्दैन। पाहुनाले सामान्य फोन क्यामेराले QR कोड स्क्यान गर्नासाथ Safari वा Chrome मै तुरुन्तै फोटो खिच्न सक्छन् — न एप, न पासवर्ड, न लगइन।',
      faq_2_q: 'ब्याङ्क्वेट हलमा वाइफाइ कमजोर भयो भने के हुन्छ?',
      faq_2_a: 'GuestCam भीडभाड नेपाली पार्टी प्यालेसका लागि बनाइएको हो। फोटो र भिडियो पहिले पाहुनाको फोनमै सुरक्षित रहन्छन् र सिग्नल आउनासाथ आफैँ अपलोड हुन्छन्।',
      faq_3_q: 'के हाम्रा फोटो निजी रहन्छन्, र तेस्रो दम्पती भल्ट के हो?',
      faq_3_a: 'हो। तपाईंको निजी QR कोड वा लिंक भएका पाहुनाले मात्र प्रवेश पाउँछन् र Host Studio बाट नचाहिने फोटो लुकाउन मिल्छ। Wedding Pair Pack र VIP मा १० GB क्लाउडसहितको लक गरिएको तेस्रो दम्पती-मात्र निजी भल्ट पनि समावेश छ।',
      faq_4_q: 'कार्यक्रमपछि सबै फोटो र भिडियो कसरी डाउनलोड गर्ने?',
      faq_4_a: 'आफ्नो Host Studio खोलेर Download ZIP थिच्नासाथ सबै सक्कली उच्च-गुणस्तरका फोटो र भिडियो एकै क्लिकमा ल्यापटप वा फोनमा सेभ हुन्छन्।',
      faq_5_q: 'यो वेबसाइटको डेमो क्यामेरा कसरी काम गर्छ?',
      faq_5_a: 'डेमो पृष्ठ पूर्ण रूपमा तपाईंको आफ्नै फोनमै चल्छ जसबाट सटर, टाइमर र फिल्टर परीक्षण गर्न सकिन्छ। तपाईंले निजी इभेन्ट साइट बुक नगरेसम्म केही पनि अपलोड हुँदैन।',
      faq_6_q: 'कसरी बुक गर्ने र प्रिन्टेबल QR कार्ड कसरी पाउने?',
      faq_6_a: 'तपाईंको कार्यक्रमको मिति र जोडीको नामसहित Instagram मा @guestcam_nepal लाई DM पठाउनुहोस्। हामी केही मिनेटमै निजी एल्बम र प्रिन्ट-रेडी QR कार्ड तयार गरिदिन्छौँ।',
      faq_book_kicker: 'छिटो बुकिङ',
      faq_book_title: 'Instagram @guestcam_nepal मा २ मिनेटमै बुक गर्नुहोस्',
      faq_book_desc: 'विवाह वा उत्सवको मिति Instagram DM मा पठाउनुहोस्। हामी तुरुन्तै कस्टम प्रिभ्यू र QR कार्ड प्याकसहित जवाफ दिनेछौँ।',

      /* Demo Camera Page */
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
      filter_flash_drag: 'Flash Drag',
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
    if (typeof window.__wedcamRestartTypewriter === 'function') {
      window.__wedcamRestartTypewriter();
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

  function initActiveNav() {
    const path = window.location.pathname;
    let file = path.split('/').pop() || 'index.html';
    if (!file.includes('.')) {
      file = 'index.html';
    }
    document.querySelectorAll('[data-nav]').forEach((link) => {
      const target = link.getAttribute('data-nav');
      if (target === file) {
        link.classList.add('is-active');
        link.setAttribute('aria-current', 'page');
      } else {
        link.classList.remove('is-active');
        link.removeAttribute('aria-current');
      }
    });
  }

  function initMobileDrawer() {
    const toggleBtn = document.querySelector('[data-menu-toggle]');
    const drawer = document.getElementById('mobile-drawer');
    if (!toggleBtn || !drawer) return;

    function openDrawer() {
      drawer.hidden = false;
      requestAnimationFrame(() => {
        drawer.classList.add('is-open');
      });
      toggleBtn.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden';
    }

    function closeDrawer() {
      drawer.classList.remove('is-open');
      toggleBtn.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
      setTimeout(() => {
        if (!drawer.classList.contains('is-open')) {
          drawer.hidden = true;
        }
      }, 200);
    }

    toggleBtn.addEventListener('click', () => {
      const expanded = toggleBtn.getAttribute('aria-expanded') === 'true';
      if (expanded) {
        closeDrawer();
      } else {
        openDrawer();
      }
    });

    drawer.addEventListener('click', (e) => {
      if (e.target === drawer) {
        closeDrawer();
      }
    });

    drawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeDrawer);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && toggleBtn.getAttribute('aria-expanded') === 'true') {
        closeDrawer();
      }
    });
  }

  function initGalleryFilters() {
    const filterBtns = document.querySelectorAll('[data-gallery-filter]');
    const grid = document.querySelector('[data-gallery-grid]');
    if (!filterBtns.length || !grid) return;

    const items = grid.querySelectorAll('.gallery-item');

    filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const filter = btn.getAttribute('data-gallery-filter') || 'all';
        filterBtns.forEach((b) => {
          const isCurrent = b === btn;
          b.classList.toggle('is-active', isCurrent);
          b.setAttribute('aria-pressed', String(isCurrent));
        });
        items.forEach((item) => {
          const cat = item.getAttribute('data-category') || '';
          item.hidden = filter !== 'all' && cat !== filter;
        });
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

  function initTypewriter() {
    const el = document.querySelector('[data-typewriter]');
    if (!el) return;

    const WORDS = {
      en: ['Wedding', 'Event', 'Birthday', 'Conference', 'Party'],
      ne: ['विवाहमा', 'उत्सवमा', 'जन्मदिनमा', 'कन्फरेन्समा', 'पार्टीमा']
    };

    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let timerId = null;
    let wordIndex = 0;
    let charIndex = 0;
    let isDeleting = false;

    function getList() {
      return WORDS[currentLang] || WORDS.en;
    }

    function tick() {
      const words = getList();
      const word = words[wordIndex % words.length];

      if (!isDeleting) {
        charIndex += 1;
        el.textContent = word.slice(0, charIndex);
        if (charIndex >= word.length) {
          isDeleting = true;
          timerId = window.setTimeout(tick, 1500);
          return;
        }
        timerId = window.setTimeout(tick, 85);
      } else {
        charIndex -= 1;
        el.textContent = word.slice(0, Math.max(0, charIndex));
        if (charIndex <= 0) {
          isDeleting = false;
          wordIndex = (wordIndex + 1) % words.length;
          timerId = window.setTimeout(tick, 260);
          return;
        }
        timerId = window.setTimeout(tick, 48);
      }
    }

    function restart() {
      if (timerId) {
        window.clearTimeout(timerId);
        timerId = null;
      }
      const words = getList();
      wordIndex = 0;
      if (reducedMotion) {
        el.textContent = words[0];
        return;
      }
      charIndex = words[0].length;
      el.textContent = words[0];
      isDeleting = true;
      timerId = window.setTimeout(tick, 1400);
    }

    window.__wedcamRestartTypewriter = restart;
    restart();
  }

  function initReactBitsEffects() {
    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // 1. SpotlightCard pointer-tracking CSS vars
    const spotTargets = document.querySelectorAll('.explore-tile, .video-slot-card, .price-card, .pillar-card, .compare-card');
    spotTargets.forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--spot-x', (e.clientX - rect.left) + 'px');
        card.style.setProperty('--spot-y', (e.clientY - rect.top) + 'px');
      });
    });

    if (reducedMotion) return;

    // 2. AnimatedContent progressive scroll reveal
    const revealEls = document.querySelectorAll('.video-slot-card, .explore-tile, .home-step-row, .price-card, .pillar-card, .showcase-row');
    if (revealEls.length > 0 && 'IntersectionObserver' in window) {
      document.documentElement.classList.add('rb-ready');
      const vh = window.innerHeight || 800;
      const io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      }, { threshold: 0.08, rootMargin: '0px 0px -24px 0px' });

      revealEls.forEach((el, idx) => {
        el.classList.add('rb-reveal');
        el.style.setProperty('--rb-delay', ((idx % 4) * 55) + 'ms');
        const rect = el.getBoundingClientRect();
        if (rect.top < vh * 0.92) {
          el.classList.add('is-visible');
        } else {
          io.observe(el);
        }
      });
    }

    // 3. ClickSpark radial burst on primary CTAs & featured tiles
    const sparkColors = ['#FF385C', '#FF8A5B', '#FFB400', '#E00B41'];
    document.addEventListener('click', (e) => {
      const target = e.target.closest('.btn-primary, .explore-tile-accent');
      if (!target) return;
      const cx = e.clientX || (target.getBoundingClientRect().left + target.offsetWidth / 2);
      const cy = e.clientY || (target.getBoundingClientRect().top + target.offsetHeight / 2);
      const count = 8;

      for (let i = 0; i < count; i += 1) {
        const dot = document.createElement('span');
        dot.className = 'rb-spark-dot';
        dot.style.left = cx + 'px';
        dot.style.top = cy + 'px';
        dot.style.background = sparkColors[i % sparkColors.length];
        document.body.appendChild(dot);

        const angle = (Math.PI * 2 * i) / count;
        const dist = 22 + (i % 2) * 10;
        const dx = Math.cos(angle) * dist;
        const dy = Math.sin(angle) * dist;

        requestAnimationFrame(() => {
          dot.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.2)`;
          dot.style.opacity = '0';
        });
        window.setTimeout(() => dot.remove(), 480);
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initThemeToggle();
    initActiveNav();
    initMobileDrawer();
    initGalleryFilters();
    initTypewriter();
    initReactBitsEffects();
    initLanguageToggle();
    initDemoCamera();
  });
})();
