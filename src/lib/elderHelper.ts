// Zero-Friction Elder / Auntie / Non-Tech-Savvy Helper:
// - 1-tap kinship chips so aunties/elders never have to type on a phone keyboard.
// - Web Speech API voice guide (English & Nepali) that reads instructions out loud.
// - 1-tap traditional wedding blessings so anyone can sign the guestbook without typing.

export interface KinshipChip {
  id: string;
  emoji: string;
  en: string;
  ne: string;
  valueEn: string;
  valueNe: string;
}

export const ELDER_KINSHIP_CHIPS: KinshipChip[] = [
  { id: 'bride_side', emoji: '👰‍♀️', en: 'Bride’s Family', ne: 'बेहुली पक्ष (माइती)', valueEn: 'Bride’s Family', valueNe: 'बेहुली पक्ष' },
  { id: 'groom_side', emoji: '🤵‍♂️', en: 'Groom’s Family', ne: 'बेहुला पक्ष (घर)', valueEn: 'Groom’s Family', valueNe: 'बेहुला पक्ष' },
  { id: 'auntie_uncle', emoji: '🙏', en: 'Auntie / Uncle', ne: 'आन्टी / अंकल', valueEn: 'Auntie & Family', valueNe: 'आन्टी र परिवार' },
  { id: 'grandparents', emoji: '🌺', en: 'Grandparents', ne: 'हजुरबुबा / हजुरआमा', valueEn: 'Grandparents', valueNe: 'हजुरबुबा हजुरआमा' },
  { id: 'friends', emoji: '🎉', en: 'Couple’s Friends', ne: 'साथीभाइ', valueEn: 'Wedding Friend', valueNe: 'साथीभाइ' }
];

export const ONE_TAP_BLESSINGS: Array<{ emoji: string; en: string; ne: string }> = [
  {
    emoji: '🙏✨',
    en: 'May Lord Pashupatinath bless your married life with eternal love and happiness! Aashirwad!',
    ne: 'भगवान पशुपतिनाथको कृपाले हजुरहरूको दाम्पत्य जीवन सुखमय र सफल रहोस्! हार्दिक आशीर्वाद!'
  },
  {
    emoji: '💐❤️',
    en: 'Heartiest congratulations to the beautiful couple! Wishing you a lifetime of togetherness.',
    ne: 'नवविवाहित जोडीलाई हार्दिक बधाई तथा सुखी दाम्पत्य जीवनको मुरीमुरी शुभकामना!'
  },
  {
    emoji: '🎉🥳',
    en: 'So happy to celebrate your special day with you both! Best wedding ever!',
    ne: 'हजुरहरूको यो विशेष दिनमा सहभागी हुन पाउँदा निकै खुसी लाग्यो! धेरै धेरै माया र शुभकामना!'
  },
  {
    emoji: '🌺🪔',
    en: 'Lots of love and blessings from the whole family!',
    ne: 'सम्पूर्ण परिवारको तर्फबाट धेरै धेरै माया र शुभ आशीर्वाद!'
  }
];

export function speakVoiceGuide(lang: 'en' | 'ne', customText?: string): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const text =
      customText ||
      (lang === 'ne'
        ? 'नमस्ते! विवाह क्यामेरामा स्वागत छ। नाम लेख्न गाह्रो भए तलको बटनमा एक पटक थिच्नुहोस् र सिधै क्यामेरा वा फोटो छान्ने हरियो बटन थिच्नुहोस्।'
        : 'Welcome to the wedding camera! You do not need to type anything. Just tap one of the family buttons below, then tap the big button to take photos or share photos from your phone.');
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = lang === 'ne' ? 'ne-NP' : 'en-US';
    utter.rate = 0.95;
    window.speechSynthesis.speak(utter);
  } catch {
    // Fallback silent if speechSynthesis blocked
  }
}
