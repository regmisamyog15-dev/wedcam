// Zero-Friction Inclusive Wedding Guest Helper:
// - 1-tap guest group chips so family members, elders, and friends never have to type on a phone keyboard.
// - Studio Nepali & English voice guide (studio-cached / static MP3) with smart fallback.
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
  { id: 'family', emoji: '💛', en: 'Family', ne: 'परिवार', valueEn: 'Family', valueNe: 'परिवार' },
  { id: 'bride_side', emoji: '👰‍♀️', en: 'Bride’s Side', ne: 'बेहुली पक्ष (माइती)', valueEn: 'Bride’s Side', valueNe: 'बेहुली पक्ष' },
  { id: 'groom_side', emoji: '🤵‍♂️', en: 'Groom’s Side', ne: 'बेहुला पक्ष (घर)', valueEn: 'Groom’s Side', valueNe: 'बेहुला पक्ष' },
  { id: 'parents_elders', emoji: '🙏', en: 'Parents & Elders', ne: 'अभिभावक र ज्येष्ठ', valueEn: 'Parents & Elders', valueNe: 'अभिभावक र ज्येष्ठ' },
  { id: 'relatives', emoji: '🌺', en: 'Relatives', ne: 'आफन्तजन', valueEn: 'Relatives', valueNe: 'आफन्तजन' },
  { id: 'friends', emoji: '🎉', en: 'Friends', ne: 'साथीभाइ', valueEn: 'Friends', valueNe: 'साथीभाइ' },
  { id: 'colleagues', emoji: '🤝', en: 'Colleagues', ne: 'सहकर्मी', valueEn: 'Colleagues', valueNe: 'सहकर्मी' }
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

export type VoiceTopic = 'guide' | 'install' | 'gallery' | 'camera' | 'addhome' | 'keepopen';

let activeAudio: HTMLAudioElement | null = null;
const cachedObjectUrls: Record<string, string> = {};

export function stopVoiceGuide(): void {
  if (activeAudio) {
    activeAudio.pause();
    activeAudio.currentTime = 0;
    activeAudio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }
  }
}

async function fetchPlayableAudioUrl(lang: 'en' | 'ne', topic: VoiceTopic): Promise<string | null> {
  const cacheKey = `${topic}:${lang}`;
  if (cachedObjectUrls[cacheKey]) return cachedObjectUrls[cacheKey];
  const candidates =
    topic === 'guide'
      ? [`/audio/${topic}-${lang}.mp3`, `/api/tts?lang=${lang}`]
      : [`/audio/${topic}-${lang}.mp3`];
  for (const candidate of candidates) {
    try {
      const res = await fetch(candidate);
      const ct = res.headers.get('Content-Type') || '';
      if (res.ok && ct.includes('audio')) {
        const blob = await res.blob();
        if (blob.size > 100) {
          const url = URL.createObjectURL(blob);
          cachedObjectUrls[cacheKey] = url;
          return url;
        }
      }
    } catch {
      // Try next source
    }
  }
  return null;
}

export async function speakVoiceGuide(
  lang: 'en' | 'ne',
  onEnd?: () => void,
  topic: VoiceTopic = 'guide'
): Promise<'elevenlabs' | 'fallback' | 'unavailable'> {
  stopVoiceGuide();
  if (typeof window === 'undefined') {
    onEnd?.();
    return 'unavailable';
  }

  // 1. Prefer pre-generated native Nepali / English static MP3 (offline-cached & instant)
  const audioUrl = await fetchPlayableAudioUrl(lang, topic);
  if (audioUrl) {
    return new Promise((resolve) => {
      const audio = new Audio(audioUrl);
      activeAudio = audio;
      audio.onended = () => {
        activeAudio = null;
        onEnd?.();
      };
      audio.onerror = () => {
        activeAudio = null;
        onEnd?.();
      };
      audio
        .play()
        .then(() => resolve('elevenlabs'))
        .catch(() => {
          activeAudio = null;
          onEnd?.();
          resolve('unavailable');
        });
    });
  }

  // 2. Fallback to browser Web Speech API — pick a real Devanagari voice (ne or hi-IN) so Nepali isn't silent!
  if (!('speechSynthesis' in window)) {
    onEnd?.();
    return 'unavailable';
  }
  try {
    const text =
      topic === 'keepopen'
        ? lang === 'ne'
          ? 'फोटो पठाइँदै छ। कृपया फोनको स्क्रिन बन्द नगर्नुहोस् र यो पेज नछाड्नुहोस्, सबै फोटो पठाइसकेपछि मात्र बन्द गर्नुहोस्।'
          : 'Your photos are uploading. Please do not lock your phone or leave this page until they finish.'
        : lang === 'ne'
        ? 'नमस्ते! विवाह क्यामेरामा स्वागत छ। नाम लेख्न गाह्रो भए तलको परिवारको बटनमा एक पटक थिच्नुहोस् र सिधै क्यामेरा वा फोटो पठाउने हरियो बटन थिच्नुहोस्।'
        : 'Welcome to the wedding camera! You do not need to type anything. Just tap one of the family badges below, then tap the blue button to take photos or the green button to send photos from your gallery.';
    const utter = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();
    if (lang === 'ne') {
      const neVoice =
        voices.find((v) => v.lang.toLowerCase().startsWith('ne')) ||
        voices.find((v) => v.lang.toLowerCase().startsWith('hi'));
      if (neVoice) {
        utter.voice = neVoice;
        utter.lang = neVoice.lang;
      } else {
        utter.lang = 'hi-IN';
      }
    } else {
      const enVoice = voices.find((v) => v.lang.toLowerCase().startsWith('en'));
      if (enVoice) utter.voice = enVoice;
      utter.lang = 'en-US';
    }
    utter.rate = 0.94;
    utter.onend = () => onEnd?.();
    utter.onerror = () => onEnd?.();
    window.speechSynthesis.speak(utter);
    return 'fallback';
  } catch {
    onEnd?.();
    return 'unavailable';
  }
}
