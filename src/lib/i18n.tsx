import React, { createContext, useContext, useState, useEffect } from 'react';

export type Lang = 'en' | 'ne';

const dict = {
  en: {
    appName: 'Wedding Camera',
    installTitle: 'Install Wedding Camera',
    installSubtitle: 'Add this camera to your Home Screen so you can snap photos all night—even when venue Wi-Fi drops.',
    yourNameLabel: 'Your Name (shown on photos you share)',
    yourNamePlaceholder: 'e.g. Aarav Sharma',
    continueToCamera: 'Open Instant Camera',
    installButtonAndroid: 'Add Wedding Camera to Home Screen',
    iosStep1: '1. Tap the Share button in Safari’s bar below',
    iosStep2: '2. Scroll down and tap "Add to Home Screen"',
    iosStep3: '3. Tap "Add" in the top right corner, then open from your Home Screen',
    iosPermNote: 'Note: iPhone may ask for camera permission once inside the Home Screen app.',
    savedOffline: 'Saved offline',
    uploading: 'Uploading',
    allUploaded: 'All uploaded',
    keepOpenNudge: 'Keep this screen open while photos finish uploading',
    chooseFromGallery: 'Add from Photos',
    sendHdTitle: 'Send HD Originals',
    sendHdSubtitle: 'Full-resolution originals stay safely on your phone until you upload on Wi-Fi.',
    wifiOnly: 'Upload HD on Wi-Fi only',
    mainGallery: 'Main Gallery',
    myPhotos: 'My Photos',
    familyFriends: 'Family & Friends',
    collectingNotice: 'The couple is still curating the wedding album. For now, you can see and manage the photos you took!',
    faceConsentTitle: 'Find Your Photos with Face Search',
    faceConsentBody: 'Face matching runs privately inside your browser. No biometric data leaves this wedding album, and you can delete your face data anytime.',
    faceConsentAccept: 'I Agree — Find My Photos',
    faceConsentDecline: 'Not Now',
    takeSelfie: 'Take a Selfie to Find Your Photos',
    addAnotherSelfie: 'Add Another Selfie',
    notMe: 'This isn’t me',
    addPerson: 'Add Family or Friend',
    emptyGallery: 'No photos yet. Tap the camera to take the first shot!',
    offlineBanner: 'Offline — every photo you take is saved safely on your phone',
    lowStorageWarning: 'Phone storage is running low. Please connect to Wi-Fi so queued HD originals can finish uploading.',
    deleteMyData: 'Delete My Uploads & Face Data'
  },
  ne: {
    appName: 'विवाह क्यामेरा',
    installTitle: 'विवाह क्यामेरा इन्स्टल गर्नुहोस्',
    installSubtitle: 'यो क्यामेरालाई होम स्क्रिनमा राख्नुहोस्—इन्टरनेट नहुँदा पनि तुरुन्तै फोटो खिच्न सकिन्छ।',
    yourNameLabel: 'तपाईंको नाम (तपाईंले खिचेको फोटोमा देखिनेछ)',
    yourNamePlaceholder: 'जस्तै: आरव शर्मा',
    continueToCamera: 'तुरुन्त क्यामेरा खोल्नुहोस्',
    installButtonAndroid: 'होम स्क्रिनमा क्यामेरा राख्नुहोस्',
    iosStep1: '१. तलको सफारी बारमा रहेको Share बटन थिच्नुहोस्',
    iosStep2: '२. तल सारेर "Add to Home Screen" थिच्नुहोस्',
    iosStep3: '३. माथि दायाँपट्टि "Add" थिच्नुहोस् र होम स्क्रिनबाट खोल्नुहोस्',
    iosPermNote: 'नोट: होम स्क्रिन एप खोल्दा आइफोनले फेरि क्यामेरा अनुमति माग्न सक्छ।',
    savedOffline: 'अफलाइन सुरक्षित',
    uploading: 'अपलोड हुँदैछ',
    allUploaded: 'सबै अपलोड भयो',
    keepOpenNudge: 'फोटो अपलोड हुँदासम्म यो स्क्रिन खुला राख्नुहोस्',
    chooseFromGallery: 'ग्यालरीबाट फोटो छान्नुहोस्',
    sendHdTitle: 'HD सक्कली फोटो पठाउनुहोस्',
    sendHdSubtitle: 'उच्च गुणस्तरका फोटोहरू तपाईंको फोनमा सुरक्षित छन् र Wi-Fi मा अपलोड हुन्छन्।',
    wifiOnly: 'Wi-Fi मा मात्र HD अपलोड गर्नुहोस्',
    mainGallery: 'मुख्य ग्यालरी',
    myPhotos: 'मेरा फोटोहरू',
    familyFriends: 'परिवार र साथीहरू',
    collectingNotice: 'जोडीले विवाहको एल्बम छान्दै हुनुहुन्छ। अहिले तपाईंले आफूले खिचेका फोटोहरू हेर्न सक्नुहुन्छ!',
    faceConsentTitle: 'अनुहारबाट आफ्नो फोटो खोज्नुहोस्',
    faceConsentBody: 'अनुहार पहिचान तपाईंको फोनको ब्राउजरमै सुरक्षित रूपमा हुन्छ। तपाईंले जुनसुकै बेला आफ्नो डाटा मेटाउन सक्नुहुन्छ।',
    faceConsentAccept: 'म सहमत छु — मेरा फोटो खोज्नुहोस्',
    faceConsentDecline: 'अहिले होइन',
    takeSelfie: 'आफ्नो फोटो खोज्न सेल्फी लिनुहोस्',
    addAnotherSelfie: 'अर्को सेल्फी थप्नुहोस्',
    notMe: 'यो म होइन',
    addPerson: 'परिवार वा साथी थप्नुहोस्',
    emptyGallery: 'अझै कुनै फोटो छैन। पहिलो फोटो खिच्न क्यामेरा थिच्नुहोस्!',
    offlineBanner: 'अफलाइन — तपाईंले खिचेका प्रत्येक फोटो फोनमा सुरक्षित छन्',
    lowStorageWarning: 'फोनको स्टोरेज कम हुँदैछ। कृपया Wi-Fi मा जोडेर बाँकी फोटो अपलोड गर्नुहोस्।',
    deleteMyData: 'मेरा फोटो र अनुहार डाटा मेटाउनुहोस्'
  }
} as const;

export type TranslationKey = keyof typeof dict.en;

interface I18nContextValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (k: TranslationKey) => string;
}

const I18nContext = createContext<I18nContextValue>({
  lang: 'en',
  setLang: () => {},
  t: (k) => dict.en[k]
});

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Lang>(() => {
    const saved = localStorage.getItem('wc_lang');
    return saved === 'ne' ? 'ne' : 'en';
  });

  useEffect(() => {
    localStorage.setItem('wc_lang', lang);
  }, [lang]);

  const t = (k: TranslationKey): string => dict[lang][k] || dict.en[k];

  return (
    <I18nContext.Provider value={{ lang, setLang: setLangState, t }}>
      {children}
    </I18nContext.Provider>
  );
};

export const useI18n = () => useContext(I18nContext);
