import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  QrCode,
  Camera,
  WifiOff,
  ScanFace,
  Heart,
  Tv,
  ShieldCheck,
  Sparkles,
  Check,
  MessageCircle,
  ArrowRight,
  Layers,
  BookHeart,
  CheckCircle2
} from 'lucide-react';
import { SiteNavbar } from '../components/SiteNavbar';
import { WedCamConcierge } from '../components/WedCamConcierge';
import { GlassCard } from '../design/components';
import { useI18n } from '../lib/i18n';
import { WHATSAPP_NUMBER, getWhatsAppUrl } from '../lib/conciergeData';

interface ExplainerScene {
  id: string;
  startEn: number;
  endEn: number;
  startNe: number;
  endNe: number;
  titleEn: string;
  titleNe: string;
  captionEn: string;
  captionNe: string;
  badgeEn: string;
  badgeNe: string;
  accent: string;
}

// Timestamps synced precisely to public/audio/why-wedcam-en.mp3 (41.3s) & why-wedcam-ne.mp3 (43.5s)
const SCENES: ExplainerScene[] = [
  {
    id: 'qr',
    startEn: 0,
    endEn: 7.5,
    startNe: 0,
    endNe: 8.7,
    titleEn: 'Instant Table QR Scan',
    titleNe: 'टेबल QR स्क्यान',
    badgeEn: '01 · Zero Friction',
    badgeNe: '०१ · बिना एप',
    captionEn: 'Guests scan one table QR card to open your private wedding camera — zero apps, zero logins.',
    captionNe: 'पाहुनाले टेबलको क्यूआर कोड स्क्यान गर्नेबित्तिकै निजी विवाह क्यामेरा खुल्छ — कुनै एप वा लगइन चाहिँदैन।',
    accent: '#0071E3'
  },
  {
    id: 'auntie-camera',
    startEn: 7.5,
    endEn: 14.3,
    startNe: 8.7,
    endNe: 16.5,
    titleEn: '1-Tap Auntie Camera & Filters',
    titleNe: 'भिन्टेज र रमाइलो फिल्टर',
    badgeEn: '02 · Loved by All Ages',
    badgeNe: '०२ · सबै उमेरमैत्री',
    captionEn: 'Even grandparents snap in one tap, enjoying warm 35mm vintage film and playful dog filters everyone loves.',
    captionNe: 'आन्टी र हजुरबुबा हजुरआमाले पनि एकै ट्यापमा भिन्टेज फिल्म र रमाइलो डग फिल्टरमा तस्बिर खिच्न सक्नुहुन्छ।',
    accent: '#C97A63'
  },
  {
    id: 'offline-sync',
    startEn: 14.3,
    endEn: 22.4,
    startNe: 16.5,
    endNe: 23.9,
    titleEn: 'Offline Banquet Hall Sync',
    titleNe: 'अफलाइन पार्टी प्यालेस सिंक',
    badgeEn: '03 · Zero Signal Proof',
    badgeNe: '०३ · बिना वाइफाइ सुरक्षित',
    captionEn: 'Inside crowded banquet halls with weak Wi-Fi, every shot saves safely offline and syncs in crisp HD automatically.',
    captionNe: 'पार्टी प्यालेसमा वाइफाइ नचले पनि हरेक फोटो अफलाइन सुरक्षित रहन्छ र पछि आफैं एचडीमा अपलोड हुन्छ।',
    accent: '#34C759'
  },
  {
    id: 'face-search',
    startEn: 22.4,
    endEn: 28.4,
    startNe: 23.9,
    endNe: 30.0,
    titleEn: 'Private AI Face Search',
    titleNe: 'निजी AI फेस सर्च',
    badgeEn: '04 · One Selfie',
    badgeNe: '०४ · एक सेल्फी',
    captionEn: 'After the wedding, private AI face search lets each guest find all their photos from one selfie.',
    captionNe: 'विवाहपछि निजी एआई फेस सर्चबाट पाहुनाले एक सेल्फीमै आफ्ना सबै फोटो भेटाउँछन्।',
    accent: '#AF52DE'
  },
  {
    id: 'blessings',
    startEn: 28.4,
    endEn: 33.0,
    startNe: 30.0,
    endNe: 34.4,
    titleEn: 'Eternal Blessings Keepsake',
    titleNe: 'अनन्त आशीर्वाद पुस्तक',
    badgeEn: '05 · Heartfelt Wishes',
    badgeNe: '०५ · अमूल्य आशीर्वाद',
    captionEn: 'Families leave heartfelt eternal blessings and hearts in your keepsake album.',
    captionNe: 'परिवारले अनन्त आशीर्वाद र मायाको चिनो एल्बममा थप्छन्।',
    accent: '#FF2D55'
  },
  {
    id: 'projector-wall',
    startEn: 33.0,
    endEn: 42.0,
    startNe: 34.4,
    endNe: 44.0,
    titleEn: 'Live Reception Projector Wall',
    titleNe: 'लाइभ प्रोजेक्टर स्क्रिन',
    badgeEn: '06 · Private Curation',
    badgeNe: '०६ · निजी नियन्त्रण',
    captionEn: 'Your favorite candid moments glow live on the reception projector wall — privately curated by you.',
    captionNe: 'रमाइला पलहरू हलको ठूलो स्क्रिनमा लाइभ देखिन्छन् — पूर्ण निजी नियन्त्रणसहित।',
    accent: '#FF9500'
  }
];

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem.toString().padStart(2, '0')}`;
}

const SceneVisualStage: React.FC<{ sceneIndex: number; isNe: boolean; isPlaying: boolean }> = ({
  sceneIndex,
  isNe,
  isPlaying
}) => {
  const pulse = isPlaying ? 'animate-pulse' : '';

  if (sceneIndex === 0) {
    return (
      <div className="w-full h-full flex items-center justify-center gap-4 sm:gap-8 px-4">
        {/* Elegant Wedding Table QR Tent Card */}
        <div className="relative w-32 sm:w-40 rounded-2xl bg-[#FAF7F2] text-[#1D1D1F] p-3.5 shadow-2xl border border-amber-200/60 flex flex-col items-center">
          <span className="text-[9px] font-semibold tracking-[0.18em] uppercase text-[#C97A63]">
            Aarav &amp; Sita
          </span>
          <div className="relative mt-2 w-20 h-20 sm:w-24 sm:h-24 rounded-xl bg-white p-2 border border-black/10 flex items-center justify-center overflow-hidden">
            <QrCode className="w-16 h-16 sm:w-20 sm:h-20 text-[#1D1D1F] stroke-[1.6]" />
            <div
              className={`absolute inset-x-1 h-0.5 bg-[#0071E3] shadow-[0_0_10px_#0071E3] transition-all duration-700 ${
                isPlaying ? 'top-3/4' : 'top-1/2'
              }`}
            />
          </div>
          <span className="mt-2 text-[10px] font-semibold text-[#6E6E73]">
            {isNe ? 'स्क्यान गर्नुहोस्' : 'Scan to Snap'}
          </span>
        </div>

        {/* Arrow + Phone Launching Instantly */}
        <div className="flex flex-col items-center gap-2">
          <div className="w-28 sm:w-36 rounded-[24px] bg-[#1C1C1E] border-2 border-white/20 p-3 shadow-2xl space-y-2.5">
            <div className="w-10 h-1 rounded-full bg-white/25 mx-auto" />
            <div className="rounded-xl bg-gradient-to-br from-[#0071E3] to-[#30B0C7] p-3 text-center text-white space-y-1">
              <Camera className="w-6 h-6 mx-auto" />
              <p className="text-[11px] font-bold">WedCam</p>
              <p className="text-[9px] text-white/85">{isNe ? 'तुरुन्त तयार' : 'Ready in 1s'}</p>
            </div>
            <div className="flex items-center justify-center gap-1 text-[10px] font-semibold text-[#34C759]">
              <CheckCircle2 className="w-3 h-3" />
              <span>{isNe ? '० एप · ० लगइन' : '0 Apps · 0 Logins'}</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (sceneIndex === 1) {
    return (
      <div className="w-full h-full flex items-center justify-center gap-4 sm:gap-7 px-4">
        {/* Vintage 35mm Phone Viewfinder */}
        <div className="w-36 sm:w-44 rounded-[24px] bg-[#1C1C1E] border border-amber-300/35 p-2.5 shadow-2xl space-y-2">
          <div className="relative h-28 sm:h-32 rounded-2xl bg-gradient-to-br from-[#7A4A35] via-[#C97A63] to-[#2C1C17] overflow-hidden flex flex-col justify-between p-2.5">
            <div className="flex items-center justify-between">
              <span className="px-2 py-0.5 rounded-full bg-black/50 text-[9px] font-semibold text-amber-200">
                🎞️ 35mm Vintage
              </span>
              <span className="text-[14px]">🐶</span>
            </div>
            <div className="flex items-end justify-between">
              <span className="px-2 py-0.5 rounded-full bg-white/20 backdrop-blur-xs text-[9px] font-semibold text-white">
                🙏 {isNe ? 'आन्टी र परिवार' : 'Auntie & Family'}
              </span>
              <span className="font-mono text-[10px] font-bold text-[#FF9F0A] tracking-widest">
                &apos;26 12 01
              </span>
            </div>
          </div>
          <div className="flex items-center justify-between px-1">
            <span className="text-[10px] text-amber-200/90 font-semibold">Vintage</span>
            <div className={`w-7 h-7 rounded-full border-2 border-white flex items-center justify-center ${pulse}`}>
              <div className="w-5 h-5 rounded-full bg-white" />
            </div>
            <span className="text-[10px] text-white/80 font-semibold">Dog AR</span>
          </div>
        </div>

        {/* 1-Tap Kinship Chips Stack */}
        <div className="hidden xs:flex sm:flex flex-col gap-2">
          {[
            isNe ? '🙏 आन्टी / अंकल' : '🙏 Auntie & Uncle',
            isNe ? '🌺 हजुरबुबा / हजुरआमा' : '🌺 Grandparents',
            isNe ? '🐶 डग AR फिल्टर' : '🐶 Playful Dog AR'
          ].map((chip, i) => (
            <div
              key={i}
              className={`px-3 py-1.5 rounded-full text-[11px] font-semibold border ${
                i === 0
                  ? 'bg-[#C97A63] text-white border-[#C97A63]'
                  : 'bg-white/10 text-white/90 border-white/15'
              }`}
            >
              {chip}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (sceneIndex === 2) {
    return (
      <div className="w-full h-full flex items-center justify-center px-4">
        <div className="w-full max-w-md rounded-2xl bg-white/[0.07] border border-white/15 p-4 sm:p-5 space-y-4 backdrop-blur-md">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FF9500]/20 text-[#FFB340] text-[11px] font-semibold">
              <WifiOff className="w-3.5 h-3.5" />
              {isNe ? 'हल वाइफाइ कमजोर' : 'Banquet Hall Offline'}
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#34C759]/20 text-[#30D158] text-[11px] font-semibold">
              <Check className="w-3.5 h-3.5" />
              {isNe ? 'फुल HD सुरक्षित' : 'Auto-Syncs in HD'}
            </span>
          </div>

          {/* Animated Vault Pipeline */}
          <div className="grid grid-cols-3 gap-2.5 text-center">
            {[
              { label: isNe ? '१२ फोटो खिचियो' : '12 Shots Snapped', sub: isNe ? 'तुरुन्त सेभ' : 'Instant Capture', active: true },
              { label: isNe ? 'फोनमा सुरक्षित' : 'Saved Offline', sub: isNe ? 'कुनै फोटो नहराउने' : 'Zero Lost Shots', active: true },
              { label: isNe ? 'HD अपलोड' : 'Full HD Vault', sub: isNe ? 'वाइफाइमा स्वचालित' : 'Auto HD Sync', active: true }
            ].map((step, i) => (
              <div
                key={i}
                className="rounded-xl bg-black/35 border border-white/10 p-2.5 space-y-1"
              >
                <div className="w-7 h-7 rounded-full bg-[#34C759]/20 text-[#30D158] flex items-center justify-center mx-auto text-[12px] font-bold">
                  {i + 1}
                </div>
                <p className="text-[11px] font-semibold text-white">{step.label}</p>
                <p className="text-[10px] text-white/60">{step.sub}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (sceneIndex === 3) {
    return (
      <div className="w-full h-full flex items-center justify-center gap-5 sm:gap-8 px-4">
        {/* Circular AI Selfie Scan Ring */}
        <div className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-full border-2 border-[#AF52DE] bg-[#AF52DE]/15 flex flex-col items-center justify-center shadow-[0_0_32px_rgba(175,82,222,0.45)]">
          <ScanFace className={`w-11 h-11 text-[#D8A6FF] ${pulse}`} />
          <span className="mt-1 text-[10px] font-semibold text-white">
            {isNe ? '१ सेल्फी' : '1 Quick Selfie'}
          </span>
        </div>

        {/* Matched Photos Fan */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="w-14 h-18 sm:w-16 sm:h-20 rounded-xl bg-gradient-to-br from-purple-500/40 to-pink-500/30 border border-purple-300/40 flex flex-col items-center justify-center shadow-lg"
              >
                <Sparkles className="w-4 h-4 text-purple-200" />
                <span className="text-[9px] text-white/80 mt-1">HD #{n}</span>
              </div>
            ))}
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#AF52DE]/25 text-purple-100 text-[11px] font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{isNe ? '१८ फोटो भेटियो · निजी' : '18 Photos Found · Private'}</span>
          </div>
        </div>
      </div>
    );
  }

  if (sceneIndex === 4) {
    return (
      <div className="w-full h-full flex items-center justify-center px-4">
        <div className="w-full max-w-sm rounded-2xl bg-gradient-to-br from-[#2B1822] via-[#1E1520] to-[#191522] border border-rose-400/35 p-4 sm:p-5 shadow-2xl space-y-3">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-rose-300">
              <BookHeart className="w-4 h-4" />
              {isNe ? 'अनन्त आशीर्वाद पुस्तक' : 'Eternal Blessings Keepsake'}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 text-[11px] font-bold">
              <Heart className="w-3 h-3 fill-rose-400 text-rose-400" /> 24
            </span>
          </div>
          <p className="text-[13px] sm:text-[14px] text-white/95 leading-relaxed italic">
            {isNe
              ? '“नवविवाहित जोडीलाई हार्दिक बधाई तथा सुखी दाम्पत्य जीवनको मुरीमुरी शुभकामना! 🙏✨”'
              : '“May your married life shine with eternal love, laughter, and family joy! Aashirwad! 🙏✨”'}
          </p>
          <div className="flex items-center justify-between text-[11px] text-white/60 pt-1 border-t border-white/10">
            <span>— {isNe ? 'हजुरबुबा र हजुरआमा' : 'Grandparents & Family'}</span>
            <span className="text-amber-300 font-semibold">🌺🪔</span>
          </div>
        </div>
      </div>
    );
  }

  // Scene 5: Live Reception Projector Wall
  return (
    <div className="w-full h-full flex items-center justify-center px-4">
      <div className="w-full max-w-md space-y-2.5">
        <div className="rounded-2xl bg-gradient-to-br from-[#1C1C24] via-[#2A1F1D] to-[#11131A] border-2 border-amber-300/35 p-3.5 shadow-[0_0_40px_rgba(255,149,0,0.2)] space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-300">
              <Tv className="w-3.5 h-3.5" />
              {isNe ? 'रिसेप्सन लाइभ स्क्रिन' : 'LIVE RECEPTION WALL'}
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#34C759]/20 text-[#30D158] text-[10px] font-semibold">
              <span className={`w-1.5 h-1.5 rounded-full bg-[#30D158] ${pulse}`} />
              {isNe ? 'जोडीद्वारा स्वीकृत' : 'Curated by You'}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {[
              { emoji: '🥂', tag: isNe ? 'रिसेप्सन' : 'Reception' },
              { emoji: '💃', tag: isNe ? 'मेहेन्दी' : 'Mehendi' },
              { emoji: '💍', tag: isNe ? 'स्वयंवर' : 'Swayamvar' }
            ].map((card, i) => (
              <div
                key={i}
                className="h-16 sm:h-20 rounded-xl bg-white/[0.08] border border-white/10 flex flex-col items-center justify-center gap-1"
              >
                <span className="text-xl">{card.emoji}</span>
                <span className="text-[10px] font-semibold text-white/85">{card.tag}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="w-24 h-1.5 rounded-full bg-white/20 mx-auto" />
      </div>
    </div>
  );
};

export const WhyWedCamPage: React.FC = () => {
  const { lang, setLang } = useI18n();
  const isNe = lang === 'ne';

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(isNe ? 43.5 : 41.3);
  const [manualSceneIdx, setManualSceneIdx] = useState<number | null>(null);

  const audioSrc = isNe ? '/audio/why-wedcam-ne.mp3' : '/audio/why-wedcam-en.mp3';

  // Reset cleanly on language switch
  useEffect(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(isNe ? 43.5 : 41.3);
    setManualSceneIdx(null);
  }, [isNe]);

  const activeSceneIndex = (() => {
    if (!isPlaying && manualSceneIdx !== null && currentTime === 0) {
      return manualSceneIdx;
    }
    const idx = SCENES.findIndex((s) =>
      isNe ? currentTime >= s.startNe && currentTime < s.endNe : currentTime >= s.startEn && currentTime < s.endEn
    );
    return idx >= 0 ? idx : SCENES.length - 1;
  })();

  const activeScene = SCENES[activeSceneIndex] || SCENES[0];

  const handleTogglePlay = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
      return;
    }
    setManualSceneIdx(null);
    try {
      await audio.play();
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
    }
  };

  const handleReplay = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = 0;
    setCurrentTime(0);
    setManualSceneIdx(null);
    try {
      await audio.play();
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
    }
  };

  const handleJumpScene = (index: number) => {
    const target = SCENES[index];
    const startSec = isNe ? target.startNe : target.startEn;
    setManualSceneIdx(index);
    setCurrentTime(startSec);
    if (audioRef.current) {
      audioRef.current.currentTime = startSec;
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = Number(e.target.value);
    setCurrentTime(next);
    setManualSceneIdx(null);
    if (audioRef.current) {
      audioRef.current.currentTime = next;
    }
  };

  const deliverables = isNe
    ? [
        {
          icon: QrCode,
          title: 'प्रिन्ट-रेडी टेबल QR कार्डहरू',
          desc: 'तपाईंको जोडीको नामसहितको आकर्षक QR डिजाइन — हरेक रिसेप्सन टेबल र प्रवेशद्वारको लागि।'
        },
        {
          icon: Camera,
          title: 'द्विभाषी पाहुना क्यामेरा स्टुडियो',
          desc: 'नेपाली र अंग्रेजी आवाज निर्देशन, १-ट्याप परिवार ब्याच, ३५mm भिन्टेज र रमाइलो AR फिल्टर।'
        },
        {
          icon: WifiOff,
          title: 'अफलाइन फुल-HD एल्बम भल्ट',
          desc: 'कमजोर नेटवर्कमा पनि फोटो नहराउने प्रविधि — सबै सक्कली HD तस्बिर एकै क्लिकमा ZIP डाउनलोड।'
        },
        {
          icon: ScanFace,
          title: 'हरेक पाहुनाको लागि निजी AI फेस सर्च',
          desc: 'विवाहपछि पाहुनाले एउटा सेल्फी लिएर आफू देखिएका सबै फोटो केही सेकेन्डमै डाउनलोड गर्न सक्छन्।'
        },
        {
          icon: Tv,
          title: 'लाइभ रिसेप्सन प्रोजेक्टर वाल',
          desc: 'पार्टी प्यालेसको ठूलो स्क्रिनमा तपाईंले स्वीकृत गरेका रमाइला पलहरू तुरुन्तै देखिने।'
        },
        {
          icon: BookHeart,
          title: 'अनन्त आशीर्वाद डिजिटल पुस्तक',
          desc: 'परिवार र साथीभाइको आशीर्वाद, शुभकामना र हार्ट रिएक्सन सधैंका लागि सुरक्षित रहने।'
        }
      ]
    : [
        {
          icon: QrCode,
          title: 'Custom Printable Table QR Cards',
          desc: 'Bespoke table tent cards personalized with your couple names — ready to place on every banquet table.'
        },
        {
          icon: Camera,
          title: 'Bilingual Guest Camera Studio',
          desc: 'Nepali & English voice help, 1-tap family badges, 35mm Vintage film dates, and playful AR filters.'
        },
        {
          icon: WifiOff,
          title: 'Offline-First Full HD Keepsake Vault',
          desc: 'Zero lost memories in crowded banquet halls — download every original HD shot in one organized ZIP.'
        },
        {
          icon: ScanFace,
          title: 'Private AI Face Finder for Every Guest',
          desc: 'Guests take one private selfie after the wedding and instantly collect every photo they appear in.'
        },
        {
          icon: Tv,
          title: 'Live Reception Projector Wall',
          desc: 'Connect any hall screen or projector to display your approved candid moments live during dinner.'
        },
        {
          icon: BookHeart,
          title: 'Eternal Blessings Digital Guestbook',
          desc: 'Preserve heartfelt wishes, traditional Aashirwad, and guest hearts alongside your photo memories.'
        }
      ];

  const comparisonRows = isNe
    ? [
        {
          aspect: 'दृष्टिकोण',
          pro: 'औपचारिक स्टेज र जोडीको पोर्ट्रेट',
          wedcam: 'हरेक टेबलको हाँसो, पर्दापछाडिको रमाइलो र २००+ पाहुनाको नजर'
        },
        {
          aspect: 'फोटो पाउने समय',
          pro: 'एडिटिङको लागि ४–८ हप्ता प्रतीक्षा',
          wedcam: 'तुरुन्तै त्यही रात लाइभ स्क्रिनमा र भोलिपल्टै एल्बममा'
        },
        {
          aspect: 'आन्टी र परिवारको सहभागिता',
          pro: 'सीमित ग्रुप फोटो मात्र',
          wedcam: '१-ट्याप क्यामेरा, नेपाली आवाज गाइड र टिकटक जस्तै फोटो रील'
        },
        {
          aspect: 'पाहुनाले आफ्नो फोटो पाउने तरिका',
          pro: 'हजारौं फोटोमा खोज्नुपर्ने झन्झट',
          wedcam: 'एक सेल्फीमा निजी AI फेस सर्च — २ सेकेन्डमा सबै फोटो'
        }
      ]
    : [
        {
          aspect: 'Perspective',
          pro: 'Staged portraits & main stage rituals',
          wedcam: 'Candid table laughter, backstage joy & 200+ guest POVs'
        },
        {
          aspect: 'Delivery Speed',
          pro: '4–8 weeks waiting for edited galleries',
          wedcam: 'Live on the hall projector tonight & ready the next morning'
        },
        {
          aspect: 'Guest & Elder Experience',
          pro: 'Waiting in line for formal group poses',
          wedcam: '1-tap kinship camera, Nepali/EN voice help & TikTok-style reel'
        },
        {
          aspect: 'Finding Personal Photos',
          pro: 'Scrolling through 1,500+ unorganized files',
          wedcam: 'One private selfie pulls every photo of that guest in seconds'
        }
      ];

  const ceremonies = isNe
    ? [
        { emoji: '🌿', name: 'मेहेन्दी', note: 'रङ्गीन हात र गीत–नृत्यका अनौपचारिक पल' },
        { emoji: '🌼', name: 'हल्दी', note: 'परिवारको रमाइलो र भिन्टेज फिल्म क्यान्डिड' },
        { emoji: '💍', name: 'स्वयंवर', note: 'आशीर्वाद, टिका र भावुक पारिवारिक क्षण' },
        { emoji: '🥁', name: 'जन्ती / बारात', note: 'अफलाइनमै खिचिने नाचगान र उत्सव' },
        { emoji: '🥂', name: 'रिसेप्सन', note: 'प्रोजेक्टर लाइभ वाल र अनन्त आशीर्वाद' }
      ]
    : [
        { emoji: '🌿', name: 'Mehendi', note: 'Intimate henna art, songs & cousin selfies' },
        { emoji: '🌼', name: 'Haldi', note: 'Sunlit candid splashes in 35mm vintage film' },
        { emoji: '💍', name: 'Swayamvar', note: 'Emotional family glances & elders’ blessings' },
        { emoji: '🥁', name: 'Baraat', note: 'Offline-safe street dancing with zero dropped shots' },
        { emoji: '🥂', name: 'Reception', note: 'Live hall projector wall & Eternal Blessings' }
      ];

  const bookingSteps = isNe
    ? [
        { num: '०१', title: 'ह्वाट्सएपमा मिति पठाउनुहोस्', desc: '९७६८५३०३५३ मा विवाहको मिति र पाहुनाको अनुमानित संख्या पठाउनुहोस्।' },
        { num: '०२', title: 'आफ्नो QR कार्ड र निजी लिंक पाउनुहोस्', desc: 'हामी प्रिन्ट-रेडी टेबल QR कार्ड, क्युरेसन लिंक र लाइभ वाल तयार गरिदिन्छौं।' },
        { num: '०३', title: 'उत्सव मनाउनुहोस् — सबै पल सँगालिन्छन्', desc: 'पाहुनाले स्क्यान गरी फोटो खिच्छन्, अनि तपाईंले छानेर सधैंका लागि सुरक्षित राख्नुहुन्छ।' }
      ]
    : [
        { num: '01', title: 'Message Us Your Wedding Date', desc: 'Send your ceremony dates and approximate guest count on WhatsApp (9768530353).' },
        { num: '02', title: 'Receive Custom QR & Studio Access', desc: 'We prepare your personalized table QR cards, private couple curation studio, and live projector link.' },
        { num: '03', title: 'Celebrate While Every Guest Captures', desc: 'Guests scan in seconds, shoot freely all night, and you keep every candid laugh forever.' }
      ];

  return (
    <div className="min-h-dvh flex flex-col bg-[#F5F5F7] dark:bg-[#000000] text-[#1D1D1F] dark:text-[#F5F5F7] pb-24">
      <SiteNavbar />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-12 sm:space-y-16">
        {/* 1. Editorial Hero + Synchronized AI Voiceover & 6-Scene Cinematic Visual Player */}
        <section className="space-y-6">
          <div className="text-center max-w-3xl mx-auto space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#C97A63]/15 text-[#A55841] dark:text-[#E89B84] text-[12px] font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isNe ? 'निजी विवाह फोटोग्राफी र डिजिटल किपसेक स्टुडियो' : 'Private Wedding Photography & Digital Keepsake Studio'}</span>
            </span>
            <h1 className="text-[30px] sm:text-[44px] leading-[1.08] font-bold tracking-[-0.03em]">
              {isNe
                ? 'तपाईंको विवाहको हरेक हाँसो, हरेक टेबलबाट।'
                : 'Every Laugh. Every Table. Forever Yours.'}
            </h1>
            <p className="text-[15px] sm:text-[17px] text-[#6E6E73] dark:text-[#98989D] leading-relaxed max-w-2xl mx-auto">
              {isNe
                ? '४० सेकेन्डको आवाजसहितको भिजुअल टुर हेर्नुहोस् र थाहा पाउनुहोस् किन आधुनिक जोडी र वेडिङ प्लानरहरूले WedCam रोज्छन्।'
                : 'Watch our 40-second guided visual reel with native English & Nepali voiceover to see why modern couples and planners choose WedCam.'}
            </p>
          </div>

          {/* Interactive Synchronized Visual Explainer Player */}
          <div
            data-testid="why-explainer-player"
            className="rounded-[28px] bg-[#0B0B0F] text-white border border-white/10 shadow-[0_24px_70px_-16px_rgba(0,0,0,0.45)] overflow-hidden"
          >
            <audio
              ref={audioRef}
              src={audioSrc}
              preload="metadata"
              data-testid="why-explainer-audio"
              onLoadedMetadata={(e) => {
                const d = e.currentTarget.duration;
                if (Number.isFinite(d) && d > 0) setDuration(d);
              }}
              onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
              onEnded={() => setIsPlaying(false)}
            />

            {/* Top Cinema Bar */}
            <div className="px-4 sm:px-6 py-3.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-2 bg-white/[0.03]">
              <div className="flex items-center gap-2">
                <span
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold"
                  style={{ backgroundColor: `${activeScene.accent}28`, color: '#FFFFFF' }}
                  data-testid="explainer-scene-badge"
                >
                  <Volume2 className="w-3.5 h-3.5" style={{ color: activeScene.accent }} />
                  {isNe ? activeScene.badgeNe : activeScene.badgeEn}
                </span>
                <span className="text-[13px] font-semibold text-white/90">
                  {isNe ? activeScene.titleNe : activeScene.titleEn}
                </span>
              </div>

              {/* Inline Voiceover Language Switch */}
              <div className="inline-flex p-0.5 rounded-full bg-white/10 text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  data-testid="explainer-lang-en"
                  className={`px-3 py-1 rounded-full transition cursor-pointer ${
                    !isNe ? 'bg-white text-[#1D1D1F]' : 'text-white/75 hover:text-white'
                  }`}
                >
                  English Voice
                </button>
                <button
                  type="button"
                  onClick={() => setLang('ne')}
                  data-testid="explainer-lang-ne"
                  className={`px-3 py-1 rounded-full transition cursor-pointer ${
                    isNe ? 'bg-white text-[#1D1D1F]' : 'text-white/75 hover:text-white'
                  }`}
                >
                  नेपाली आवाज
                </button>
              </div>
            </div>

            {/* Animated Visual Story Stage */}
            <div className="relative min-h-[250px] sm:min-h-[285px] flex flex-col justify-between overflow-hidden">
              {/* Soft Dynamic Studio Ambient Glow */}
              <div
                className="pointer-events-none absolute inset-0 opacity-35 transition-colors duration-700"
                style={{
                  background: `radial-gradient(circle at 50% 35%, ${activeScene.accent}55, transparent 68%)`
                }}
              />

              <div className="relative flex-1 flex items-center justify-center py-6">
                <SceneVisualStage sceneIndex={activeSceneIndex} isNe={isNe} isPlaying={isPlaying} />
              </div>

              {/* Synced Live Caption Strip */}
              <div className="relative px-4 sm:px-8 pb-5 text-center">
                <p
                  data-testid="explainer-caption"
                  className="inline-block max-w-2xl px-4 py-2 rounded-2xl bg-black/55 backdrop-blur-md border border-white/10 text-[13px] sm:text-[14px] text-white/95 leading-relaxed"
                >
                  {isNe ? activeScene.captionNe : activeScene.captionEn}
                </p>
              </div>
            </div>

            {/* Transport Controls + Scrubbable Timeline + 6 Scene Pills */}
            <div className="px-4 sm:px-6 py-4 bg-white/[0.04] border-t border-white/10 space-y-3.5">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleTogglePlay}
                  data-testid="explainer-play-btn"
                  className="min-h-[40px] px-5 rounded-full bg-white hover:bg-white/90 text-[#1D1D1F] font-semibold text-[13px] inline-flex items-center gap-2 transition active:scale-[0.98] cursor-pointer shrink-0"
                >
                  {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
                  <span>
                    {isPlaying
                      ? isNe
                        ? 'रोक्नुहोस्'
                        : 'Pause Tour'
                      : isNe
                        ? 'आवाजसहित प्ले गर्नुहोस्'
                        : 'Play Guided Tour'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleReplay}
                  data-testid="explainer-replay-btn"
                  aria-label="Replay tour"
                  className="min-h-[40px] px-3.5 rounded-full bg-white/10 hover:bg-white/18 text-white text-[12px] font-semibold inline-flex items-center gap-1.5 transition cursor-pointer shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{isNe ? 'फेरि' : 'Replay'}</span>
                </button>

                <div className="flex-1 min-w-[160px] flex items-center gap-2.5">
                  <span className="text-[11px] font-mono text-white/70 w-9 text-right">
                    {formatTime(currentTime)}
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(1, duration)}
                    step={0.1}
                    value={Math.min(currentTime, duration)}
                    onChange={handleSeek}
                    aria-label="Tour playback progress"
                    className="flex-1 accent-[#0071E3] h-1.5 rounded-full cursor-pointer"
                  />
                  <span className="text-[11px] font-mono text-white/70 w-9">
                    {formatTime(duration)}
                  </span>
                </div>
              </div>

              {/* Clickable 6-Scene Chapter Pills */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1.5">
                {SCENES.map((scene, idx) => {
                  const isActive = idx === activeSceneIndex;
                  return (
                    <button
                      key={scene.id}
                      type="button"
                      data-testid={`explainer-chapter-${scene.id}`}
                      onClick={() => handleJumpScene(idx)}
                      className={`px-2.5 py-2 rounded-xl text-left transition cursor-pointer border ${
                        isActive
                          ? 'bg-white/15 border-white/30 text-white'
                          : 'bg-white/[0.03] border-white/[0.06] text-white/65 hover:text-white hover:bg-white/[0.08]'
                      }`}
                    >
                      <span className="block text-[10px] font-mono opacity-75">0{idx + 1}</span>
                      <span className="block text-[11px] font-semibold truncate mt-0.5">
                        {isNe ? scene.titleNe : scene.titleEn}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* 2. What You Actually Receive (Studio Deliverables) */}
        <section className="space-y-5">
          <div className="space-y-1.5 text-center sm:text-left">
            <span className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#0071E3] dark:text-[#2997FF]">
              {isNe ? 'स्टुडियो प्याकेजमा समावेश' : 'What You Actually Receive'}
            </span>
            <h2 className="text-[24px] sm:text-[32px] font-bold tracking-[-0.025em]">
              {isNe
                ? 'विवाहको रातदेखि जीवनभरको डिजिटल सम्झनासम्म।'
                : 'Everything Needed for an Unforgettable Guest Experience.'}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {deliverables.map((item, idx) => {
              const Icon = item.icon;
              return (
                <GlassCard key={idx} className="p-5 space-y-3">
                  <div className="w-10 h-10 rounded-2xl bg-[#0071E3]/10 dark:bg-[#0071E3]/20 text-[#0071E3] dark:text-[#2997FF] flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-[16px] font-bold tracking-[-0.015em]">{item.title}</h3>
                  <p className="text-[13px] text-[#6E6E73] dark:text-[#98989D] leading-relaxed">
                    {item.desc}
                  </p>
                </GlassCard>
              );
            })}
          </div>
        </section>

        {/* 3. Traditional Photographer vs. WedCam Side-by-Side */}
        <section className="space-y-5">
          <div className="space-y-1.5 text-center sm:text-left">
            <span className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#C97A63]">
              {isNe ? 'फोटोग्राफरको उत्कृष्ट सहयात्री' : 'Photographer + WedCam Together'}
            </span>
            <h2 className="text-[24px] sm:text-[32px] font-bold tracking-[-0.025em]">
              {isNe
                ? 'तपाईंको फोटोग्राफरले छुटाउने ३००+ रमाइला पल।'
                : 'Your Photographer Captures the Stage. WedCam Captures the Room.'}
            </h2>
          </div>

          <div className="apple-surface-card rounded-[24px] bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.09] overflow-hidden">
            <div className="grid grid-cols-1 sm:grid-cols-12 bg-[#F5F5F7] dark:bg-[#2C2C2E]/70 px-5 py-3 text-[12px] font-bold uppercase tracking-[0.05em] text-[#86868B] border-b border-black/[0.06] dark:border-white/[0.08]">
              <div className="sm:col-span-3">{isNe ? 'विषय' : 'Moment'}</div>
              <div className="hidden sm:block sm:col-span-4">{isNe ? 'परम्परागत फोटोग्राफर' : 'Traditional Photographer'}</div>
              <div className="hidden sm:block sm:col-span-5 text-[#0071E3] dark:text-[#2997FF]">WedCam Studio</div>
            </div>
            <div className="divide-y divide-black/[0.06] dark:divide-white/[0.08]">
              {comparisonRows.map((row, idx) => (
                <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4 px-5 py-4 items-baseline">
                  <div className="sm:col-span-3 text-[14px] font-bold">{row.aspect}</div>
                  <div className="sm:col-span-4 text-[13px] text-[#6E6E73] dark:text-[#98989D]">
                    <span className="sm:hidden font-semibold text-[#86868B] mr-1.5">
                      {isNe ? 'फोटोग्राफर:' : 'Photographer:'}
                    </span>
                    {row.pro}
                  </div>
                  <div className="sm:col-span-5 text-[13px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#34C759] shrink-0 mt-0.5" />
                    <span>{row.wedcam}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 4. Designed for Nepali & South Asian Multi-Day Weddings + Private Luxury Control */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <GlassCard className="lg:col-span-7 p-6 space-y-4">
            <div className="flex items-center gap-2 text-[#C97A63]">
              <Layers className="w-4 h-4" />
              <span className="text-[12px] font-semibold uppercase tracking-[0.06em]">
                {isNe ? 'बहु-दिवसीय नेपाली विवाहको लागि निर्मित' : 'Built for Nepali & South Asian Multi-Day Weddings'}
              </span>
            </div>
            <h2 className="text-[22px] font-bold tracking-[-0.02em]">
              {isNe
                ? 'मेहेन्दीदेखि रिसेप्सनसम्म — एउटै व्यवस्थित एल्बम।'
                : 'Mehendi to Reception — Organized Under One Effortless QR.'}
            </h2>
            <div className="space-y-2.5">
              {ceremonies.map((c, idx) => (
                <div
                  key={idx}
                  className="px-3.5 py-2.5 rounded-2xl bg-[#F5F5F7] dark:bg-[#2C2C2E]/80 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="text-lg">{c.emoji}</span>
                    <span className="text-[14px] font-semibold">{c.name}</span>
                  </div>
                  <span className="text-[12px] text-[#6E6E73] dark:text-[#98989D] text-right">
                    {c.note}
                  </span>
                </div>
              ))}
            </div>
          </GlassCard>

          <GlassCard className="lg:col-span-5 p-6 flex flex-col justify-between space-y-5">
            <div className="space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-[#34C759]/15 text-[#248A3D] dark:text-[#30D158] flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <span className="block text-[12px] font-semibold uppercase tracking-[0.06em] text-[#248A3D] dark:text-[#30D158]">
                {isNe ? 'पूर्ण निजी नियन्त्रण' : 'Private Luxury Control'}
              </span>
              <h2 className="text-[22px] font-bold tracking-[-0.02em]">
                {isNe ? 'तपाईंले छानेका फोटो मात्र अरूले देख्छन्।' : 'Nothing Goes Public Without Your Approval.'}
              </h2>
              <p className="text-[13px] text-[#6E6E73] dark:text-[#98989D] leading-relaxed">
                {isNe
                  ? 'हरेक पाहुनाको फोटो पहिले जोडीको निजी क्युरेसन स्टुडियोमा पुग्छ। धमिलो वा नचाहिने तस्बिर स्वतः छुट्टिन्छन्, अनि तपाईंले एक क्लिकमा एल्बम प्रकाशित गरेपछि मात्र पाहुना ग्यालरी खुल्छ।'
                  : 'Every candid shot lands in your private couple curation studio first. Smart blur detection flags shaky photos automatically, and the shared album only unlocks when you tap Publish.'}
              </p>
            </div>

            <div className="space-y-2 pt-3 border-t border-black/[0.06] dark:border-white/[0.08] text-[13px]">
              {(isNe
                ? [
                    'निजी इन्क्रिप्टेड विवाह लिंक (गुगल सर्चमा नदेखिने)',
                    'कुनै पनि पाहुनाले १ ट्यापमा आफ्नो डाटा मेटाउन मिल्ने',
                    'लाइभ प्रोजेक्टर स्क्रिनमा स्वीकृत फोटो मात्र देखिने'
                  ]
                : [
                    'Private invite-only wedding link (unlisted & secure)',
                    'One-tap guest privacy & face-data deletion anytime',
                    'Only couple-approved shots appear on the Live Wall'
                  ]
              ).map((point, i) => (
                <div key={i} className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-[#34C759] shrink-0 mt-0.5" />
                  <span className="font-medium">{point}</span>
                </div>
              ))}
            </div>
          </GlassCard>
        </section>

        {/* 5. 3-Step Booking Process */}
        <section className="space-y-5">
          <div className="text-center space-y-1.5">
            <span className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#0071E3] dark:text-[#2997FF]">
              {isNe ? 'सजिलो बुकिङ प्रक्रिया' : 'Simple 3-Step Booking'}
            </span>
            <h2 className="text-[24px] sm:text-[30px] font-bold tracking-[-0.025em]">
              {isNe ? '२ मिनेटमा आफ्नो विवाह सुरक्षित गर्नुहोस्।' : 'Ready for Your Wedding in Under 2 Minutes.'}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {bookingSteps.map((step) => (
              <GlassCard key={step.num} className="p-5 space-y-2.5">
                <span className="text-[28px] font-bold tracking-[-0.03em] text-[#0071E3] dark:text-[#2997FF]">
                  {step.num}
                </span>
                <h3 className="text-[16px] font-bold">{step.title}</h3>
                <p className="text-[13px] text-[#6E6E73] dark:text-[#98989D] leading-relaxed">
                  {step.desc}
                </p>
              </GlassCard>
            ))}
          </div>
        </section>

        {/* 6. Strong Conversion WhatsApp CTA Banner */}
        <section
          data-testid="why-whatsapp-cta"
          className="rounded-[28px] bg-[#1D1D1F] dark:bg-[#161618] text-white p-6 sm:p-10 border border-white/10 shadow-xl text-center space-y-5"
        >
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#25D366]/20 text-[#4ADE80] text-[12px] font-semibold">
            <MessageCircle className="w-3.5 h-3.5" />
            <span>{isNe ? `सीधै ह्वाट्सएप · ${WHATSAPP_NUMBER}` : `Direct WhatsApp Studio · ${WHATSAPP_NUMBER}`}</span>
          </span>
          <h2 className="text-[26px] sm:text-[36px] font-bold tracking-[-0.03em] leading-[1.1] max-w-2xl mx-auto">
            {isNe
              ? 'तपाईंको विवाहको हरेक अमूल्य पल गुम्न नदिनुहोस्।'
              : 'Reserve WedCam for Your Wedding Date Today.'}
          </h2>
          <p className="text-[14px] sm:text-[15px] text-white/70 max-w-xl mx-auto leading-relaxed">
            {isNe
              ? 'विवाहको मिति र पाहुनाको संख्या पठाउनुहोस् — हामी तुरुन्तै प्याकेज विवरण र कस्टम QR नमुना पठाउनेछौं।'
              : 'Message us your wedding date on WhatsApp and receive package options plus a personalized QR card preview right away.'}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <a
              href={getWhatsAppUrl(undefined, lang)}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="why-whatsapp-book-btn"
              className="min-h-[48px] px-6 rounded-full bg-[#25D366] hover:bg-[#1FB858] text-white font-semibold text-[15px] inline-flex items-center gap-2 shadow-[0_4px_16px_rgba(37,211,102,0.35)] transition active:scale-[0.98] no-underline"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{isNe ? `ह्वाट्सएपमा बुक गर्नुहोस् (${WHATSAPP_NUMBER})` : `Book on WhatsApp · ${WHATSAPP_NUMBER}`}</span>
            </a>

            <Link
              to="/ask"
              className="min-h-[48px] px-5 rounded-full bg-white/12 hover:bg-white/20 text-white font-semibold text-[14px] inline-flex items-center gap-1.5 transition no-underline"
            >
              <Sparkles className="w-4 h-4" />
              <span>{isNe ? 'AI सँग सोध्नुहोस्' : 'Ask WedCam AI'}</span>
            </Link>

            <Link
              to="/"
              className="min-h-[48px] px-5 rounded-full bg-white text-[#1D1D1F] hover:bg-white/90 font-semibold text-[14px] inline-flex items-center gap-1.5 transition no-underline"
            >
              <span>{isNe ? 'लाइभ डेमो प्रयास गर्नुहोस्' : 'Try Live Demo'}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </section>
      </main>

      {/* Discreet Footer (Admin stays strictly in footer) */}
      <footer className="py-6 px-4 text-center text-[11px] text-[#86868B] border-t border-black/[0.05] dark:border-white/[0.07]">
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link to="/" className="hover:text-[#1D1D1F] dark:hover:text-white transition no-underline">
            Home
          </Link>
          <span>•</span>
          <Link to="/ask" className="hover:text-[#1D1D1F] dark:hover:text-white transition no-underline">
            Ask AI
          </Link>
          <span>•</span>
          <Link to="/admin" className="hover:text-[#1D1D1F] dark:hover:text-white transition no-underline">
            Admin
          </Link>
          <span>•</span>
          <Link to="/debug/capabilities" className="hover:text-[#1D1D1F] dark:hover:text-white transition no-underline">
            Device Check
          </Link>
        </div>
      </footer>

      <WedCamConcierge />
    </div>
  );
};
