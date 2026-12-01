import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Heart, Sparkles, Download, Feather, Infinity as InfinityIcon, Check } from 'lucide-react';
import { GlassCard, PrimaryButton } from '../design/components';
import { useI18n } from '../lib/i18n';
import { ONE_TAP_BLESSINGS } from '../lib/elderHelper';
import { getLikedNoteIds, toggleNoteLiked } from '../lib/likesStore';

export type KeepsakeThemeId = 'heirloom' | 'marigold' | 'rose' | 'midnight';

export interface GuestbookNote {
  id: string;
  author_name: string;
  message: string;
  theme?: KeepsakeThemeId | string;
  tag?: string;
  hearts?: number;
  created_at: string;
}

const MEMORY_TAGS: Array<{ id: string; en: string; ne: string; emoji: string }> = [
  { id: 'Eternal Blessing', en: 'Eternal Blessing', ne: 'अमर आशीर्वाद', emoji: '✦' },
  { id: 'Favorite Memory', en: 'Favorite Memory', ne: 'मिठो सम्झना', emoji: '💫' },
  { id: 'Advice for Years Ahead', en: 'Years Ahead', ne: 'दाम्पत्य सल्लाह', emoji: '💍' },
  { id: 'Funny Moment', en: 'Funny Moment', ne: 'रमाइलो पल', emoji: '😊' }
];

const STORY_PROMPTS: Array<{ en: string; ne: string }> = [
  {
    en: "I'll never forget the moment ",
    ne: 'म त्यो पल कहिल्यै बिर्सने छैन जब '
  },
  {
    en: '50 years from now, I hope you both still ',
    ne: '५० वर्षपछि पनि तपाईंहरू सधैँ '
  },
  {
    en: 'May your home always be filled with ',
    ne: 'तपाईंहरूको घर सधैँ '
  }
];

const KEEPSAKE_THEMES: Record<
  KeepsakeThemeId,
  {
    labelEn: string;
    labelNe: string;
    swatch: string;
    cardClass: string;
    quoteClass: string;
    metaClass: string;
    canvasBgTop: string;
    canvasBgBottom: string;
    canvasBorder: string;
    canvasInk: string;
    canvasSubtle: string;
    canvasAccent: string;
  }
> = {
  heirloom: {
    labelEn: 'Heirloom Ivory',
    labelNe: 'सुनौलो कागत',
    swatch: 'bg-[#FBF6EC] border-[#C9A66B]',
    cardClass:
      'bg-gradient-to-br from-[#FBF7EE] via-[#F6EFE0] to-[#EFE4CD] dark:from-[#231F18] dark:via-[#1D1913] dark:to-[#17130E] border border-[#C9A66B]/45 text-[#2C2217] dark:text-[#F5EAD7]',
    quoteClass: 'text-[#B58946] dark:text-[#DFB775]',
    metaClass: 'text-[#7C684E] dark:text-[#B5A082]',
    canvasBgTop: '#FCF8F0',
    canvasBgBottom: '#EFE3CA',
    canvasBorder: '#C7A264',
    canvasInk: '#2B2116',
    canvasSubtle: '#7A664C',
    canvasAccent: '#B58946'
  },
  marigold: {
    labelEn: 'Marigold Silk',
    labelNe: 'सयपत्री',
    swatch: 'bg-[#F59E0B] border-[#B45309]',
    cardClass:
      'bg-gradient-to-br from-[#FFF5E4] via-[#FDE7C2] to-[#FAD69E] dark:from-[#2A1D0E] dark:via-[#23170A] dark:to-[#1A1006] border border-[#D97706]/40 text-[#3B2107] dark:text-[#FDEBD0]',
    quoteClass: 'text-[#C25E00] dark:text-[#FBBF24]',
    metaClass: 'text-[#8C4D14] dark:text-[#D9A76A]',
    canvasBgTop: '#FFF6E6',
    canvasBgBottom: '#FAD9A2',
    canvasBorder: '#D97706',
    canvasInk: '#3A2006',
    canvasSubtle: '#8B4E15',
    canvasAccent: '#C25E00'
  },
  rose: {
    labelEn: 'Rose Petal',
    labelNe: 'गुलाबी',
    swatch: 'bg-[#F4A6B8] border-[#BE185D]',
    cardClass:
      'bg-gradient-to-br from-[#FFF3F6] via-[#FCE4EA] to-[#F7D3DC] dark:from-[#28151C] dark:via-[#201016] dark:to-[#180B10] border border-[#DB7093]/40 text-[#3B1722] dark:text-[#FBE4EA]',
    quoteClass: 'text-[#BE3C64] dark:text-[#F48FB1]',
    metaClass: 'text-[#8C4A5E] dark:text-[#C88CA0]',
    canvasBgTop: '#FFF4F7',
    canvasBgBottom: '#F8D4DD',
    canvasBorder: '#D16A8A',
    canvasInk: '#3A1722',
    canvasSubtle: '#8A495C',
    canvasAccent: '#BE3C64'
  },
  midnight: {
    labelEn: 'Candlelight',
    labelNe: 'दीप ज्योति',
    swatch: 'bg-[#17171B] border-[#EAB308]',
    cardClass:
      'bg-gradient-to-br from-[#1B1A22] via-[#131218] to-[#0B0A0F] border border-[#D4AF37]/45 text-[#F6EFE2]',
    quoteClass: 'text-[#E5C169]',
    metaClass: 'text-[#A89B84]',
    canvasBgTop: '#1C1B24',
    canvasBgBottom: '#0B0A0F',
    canvasBorder: '#D4AF37',
    canvasInk: '#F7F0E3',
    canvasSubtle: '#ADA088',
    canvasAccent: '#E5C169'
  }
};

function formatEternalDate(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
    return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  } catch {
    return iso.slice(0, 10);
  }
}

// Renders any eternal blessing into a museum-grade 1080x1350 downloadable PNG keepsake card!
function downloadKeepsakeCardPng(note: GuestbookNote, coupleNames: string): void {
  const themeKey = (KEEPSAKE_THEMES[note.theme as KeepsakeThemeId] ? note.theme : 'heirloom') as KeepsakeThemeId;
  const st = KEEPSAKE_THEMES[themeKey];

  const W = 1080;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Gradient stationery paper
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, st.canvasBgTop);
  bg.addColorStop(1, st.canvasBgBottom);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Double letterpress heirloom border
  ctx.strokeStyle = st.canvasBorder;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 3;
  ctx.strokeRect(52, 52, W - 104, H - 104);
  ctx.globalAlpha = 0.28;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(68, 68, W - 136, H - 136);
  ctx.globalAlpha = 1;

  // Top emblem & couple header
  ctx.textAlign = 'center';
  ctx.fillStyle = st.canvasAccent;
  ctx.font = '600 26px Georgia, "Times New Roman", serif';
  ctx.fillText('✦  ETERNAL WEDDING MEMORY  ✦', W / 2, 165);

  if (coupleNames) {
    ctx.fillStyle = st.canvasInk;
    ctx.font = 'italic 46px Georgia, "Times New Roman", serif';
    ctx.fillText(coupleNames, W / 2, 232);
  }

  // Memory tag pill
  ctx.fillStyle = st.canvasSubtle;
  ctx.font = '600 22px -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText((note.tag || 'Eternal Blessing').toUpperCase(), W / 2, 290);

  // Large ornamental opening quote
  ctx.fillStyle = st.canvasAccent;
  ctx.globalAlpha = 0.35;
  ctx.font = '700 130px Georgia, serif';
  ctx.fillText('“', W / 2, 435);
  ctx.globalAlpha = 1;

  // Word-wrap message cleanly in serif editorial typography
  const maxWidth = W - 210;
  const fontSize = note.message.length > 360 ? 34 : note.message.length > 180 ? 40 : 48;
  const lineHeight = Math.round(fontSize * 1.48);
  ctx.fillStyle = st.canvasInk;
  ctx.font = `400 ${fontSize}px Georgia, "Times New Roman", serif`;

  const lines: string[] = [];
  for (const para of note.message.split('\n')) {
    const words = para.split(' ');
    let cur = '';
    for (const word of words) {
      const test = cur ? `${cur} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && cur) {
        lines.push(cur);
        cur = word;
      } else {
        cur = test;
      }
    }
    if (cur) lines.push(cur);
  }

  const maxLines = 13;
  const shownLines = lines.slice(0, maxLines);
  const blockH = shownLines.length * lineHeight;
  let y = Math.max(460, Math.round(H * 0.54 - blockH / 2));
  for (const ln of shownLines) {
    ctx.fillText(ln, W / 2, y);
    y += lineHeight;
  }

  // Signature divider
  ctx.strokeStyle = st.canvasBorder;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 90, H - 255);
  ctx.lineTo(W / 2 + 90, H - 255);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Signature & eternity date
  ctx.fillStyle = st.canvasInk;
  ctx.font = 'italic 38px Georgia, "Times New Roman", serif';
  ctx.fillText(`— ${note.author_name}`, W / 2, H - 190);

  ctx.fillStyle = st.canvasSubtle;
  ctx.font = '500 22px -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText(`Preserved Forever • ${formatEternalDate(note.created_at)}`, W / 2, H - 130);

  const link = document.createElement('a');
  link.download = `eternal-blessing-${note.id.slice(0, 8)}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

export const GuestbookBlessingsSection: React.FC<{
  eventId: string;
  token: string;
  defaultAuthor: string;
  coupleNames?: string;
}> = ({ eventId, token, defaultAuthor, coupleNames = '' }) => {
  const { lang } = useI18n();
  const isNe = lang === 'ne';
  const [notes, setNotes] = useState<GuestbookNote[]>([]);
  const [author, setAuthor] = useState(defaultAuthor);
  const [message, setMessage] = useState('');
  const [selectedTheme, setSelectedTheme] = useState<KeepsakeThemeId>('heirloom');
  const [selectedTag, setSelectedTag] = useState<string>('Eternal Blessing');
  const [filterTag, setFilterTag] = useState<string>('ALL');
  const [posting, setPosting] = useState(false);
  const [justSealed, setJustSealed] = useState(false);
  const [showQuickBlessings, setShowQuickBlessings] = useState(false);
  const [likedNoteIds, setLikedNoteIds] = useState<Set<string>>(() => getLikedNoteIds(eventId));
  const [poppingNoteId, setPoppingNoteId] = useState<string | null>(null);
  const noteHeartReqSeqRef = useRef<Record<string, number>>({});

  useEffect(() => {
    setLikedNoteIds(getLikedNoteIds(eventId));
  }, [eventId]);

  const loadNotes = useCallback(async () => {
    try {
      const res = await fetch(`/api/events/${eventId}/guestbook?t=${encodeURIComponent(token)}`);
      if (res.ok) {
        const data = (await res.json()) as { notes: GuestbookNote[] };
        setNotes(data.notes || []);
      }
    } catch {
      // Ignore offline
    }
  }, [eventId, token]);

  useEffect(() => {
    setAuthor(defaultAuthor);
  }, [defaultAuthor]);

  useEffect(() => {
    loadNotes();
  }, [loadNotes]);

  const submitMessage = async (msgText: string) => {
    if (!msgText.trim()) return;
    setPosting(true);
    try {
      const res = await fetch(`/api/events/${eventId}/guestbook`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Guest-Token': token
        },
        body: JSON.stringify({
          author_name: author.trim() || (isNe ? 'आन्टी र परिवार' : 'Family Guest'),
          message: msgText.trim(),
          theme: selectedTheme,
          tag: selectedTag
        })
      });
      if (res.ok) {
        setMessage('');
        setJustSealed(true);
        setTimeout(() => setJustSealed(false), 3200);
        await loadNotes();
      }
    } finally {
      setPosting(false);
    }
  };

  const handlePost = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitMessage(message);
  };

  const handleHeartNote = async (noteId: string) => {
    const nowLiked = toggleNoteLiked(eventId, noteId);
    const delta: 1 | -1 = nowLiked ? 1 : -1;
    setLikedNoteIds(getLikedNoteIds(eventId));
    if (nowLiked) {
      setPoppingNoteId(noteId);
      setTimeout(() => setPoppingNoteId((cur) => (cur === noteId ? null : cur)), 260);
    }
    setNotes((prev) =>
      prev.map((n) => (n.id === noteId ? { ...n, hearts: Math.max(0, (n.hearts || 0) + delta) } : n))
    );
    const seq = (noteHeartReqSeqRef.current[noteId] || 0) + 1;
    noteHeartReqSeqRef.current[noteId] = seq;
    try {
      const res = await fetch(`/api/events/${eventId}/guestbook`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Guest-Token': token },
        body: JSON.stringify({ action: 'heart_note', note_id: noteId, delta })
      });
      if (res.ok && noteHeartReqSeqRef.current[noteId] === seq) {
        const data = (await res.json()) as { hearts?: number };
        if (typeof data.hearts === 'number') {
          setNotes((prev) => prev.map((n) => (n.id === noteId ? { ...n, hearts: data.hearts } : n)));
        }
      }
    } catch {
      // Keep optimistic toggle when offline
    }
  };

  const filteredNotes = useMemo(() => {
    if (filterTag === 'ALL') return notes;
    return notes.filter((n) => (n.tag || 'Eternal Blessing') === filterTag);
  }, [notes, filterTag]);

  const activePreviewTheme = KEEPSAKE_THEMES[selectedTheme];

  return (
    <div className="space-y-5 max-w-2xl mx-auto" data-testid="guestbook-section">
      {/* Eternal Memory Capsule Hero Header */}
      <div className="relative overflow-hidden rounded-[26px] bg-gradient-to-br from-[#1D1813] via-[#261D15] to-[#120F0C] border border-[#D4AF37]/35 px-6 py-6 text-[#F8EFE0] shadow-lg">
        <div
          className="pointer-events-none absolute -top-16 -right-16 w-48 h-48 rounded-full opacity-25 blur-3xl"
          style={{ background: 'radial-gradient(circle, #E5B95C 0%, transparent 70%)' }}
        />
        <div className="relative space-y-2 text-center">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D4AF37]/15 border border-[#D4AF37]/30 text-[#E8C87A] text-[11px] font-semibold tracking-wider uppercase">
            <InfinityIcon className="w-3.5 h-3.5" />
            <span>{isNe ? 'अमर स्मृति कोष' : 'Eternal Time Capsule'}</span>
          </div>
          <h2 className="font-serif text-2xl sm:text-[26px] font-semibold tracking-tight text-white">
            {isNe
              ? `${coupleNames ? `${coupleNames} को लागि ` : ''}अमर आशीर्वाद र सम्झनाहरू`
              : `Words That Live Forever${coupleNames ? ` for ${coupleNames}` : ''}`}
          </h2>
          <p className="text-[13px] text-[#D2C5B0] max-w-md mx-auto leading-relaxed">
            {isNe
              ? 'यहाँ लेखिएका तपाईंका शब्दहरू युगौँसम्म अमर स्मृति बनेर रहनेछन् — मनदेखि आशीर्वाद, मिठो सम्झना वा शुभकामना लेख्नुहोस्।'
              : 'Leave a custom message, heartfelt blessing, or cherished story. Every word you seal here becomes a lasting memory for eternity.'}
          </p>
          {notes.length > 0 && (
            <p className="text-[11px] font-medium text-[#E5C169] pt-1">
              ✦ {notes.length} {isNe ? 'अमर स्मृतिहरू सुरक्षित छन्' : `eternal ${notes.length === 1 ? 'memory' : 'memories'} preserved`}
            </p>
          )}
        </div>
      </div>

      {/* Custom Keepsake Letter Composer */}
      <GlassCard className="space-y-4 p-5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-semibold text-[15px] flex items-center gap-1.5">
            <Feather className="w-4 h-4 text-[#C97A63]" />
            <span>{isNe ? 'आफ्नो अमर सन्देश लेख्नुहोस्' : 'Write Your Eternal Message'}</span>
          </h3>
          <button
            type="button"
            onClick={() => setShowQuickBlessings((s) => !s)}
            className="text-[11px] font-semibold text-[#0071E3] dark:text-[#2997FF] hover:underline cursor-pointer"
          >
            {showQuickBlessings
              ? isNe
                ? 'बन्द गर्नुहोस्'
                : 'Hide 1-tap'
              : isNe
                ? '१-ट्याप आशीर्वाद'
                : '1-Tap Blessings'}
          </button>
        </div>

        {/* Memory Category Pills */}
        <div className="flex flex-wrap gap-1.5">
          {MEMORY_TAGS.map((tg) => {
            const active = selectedTag === tg.id;
            return (
              <button
                key={tg.id}
                type="button"
                onClick={() => setSelectedTag(tg.id)}
                className={`px-3 py-1.5 rounded-full text-[11px] font-semibold transition cursor-pointer flex items-center gap-1 ${
                  active
                    ? 'bg-[#1C1C1E] dark:bg-white text-white dark:text-black shadow-xs'
                    : 'bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[#6E6E73] dark:text-[#A1A1A6]'
                }`}
              >
                <span>{tg.emoji}</span>
                <span>{isNe ? tg.ne : tg.en}</span>
              </button>
            );
          })}
        </div>

        {/* Stationery Paper Theme Swatches */}
        <div className="space-y-1.5">
          <span className="text-[11px] font-medium text-[#86868B] block">
            {isNe ? 'कार्डको शैली छान्नुहोस्:' : 'Choose keepsake stationery:'}
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {(Object.keys(KEEPSAKE_THEMES) as KeepsakeThemeId[]).map((tid) => {
              const th = KEEPSAKE_THEMES[tid];
              const active = selectedTheme === tid;
              return (
                <button
                  key={tid}
                  type="button"
                  onClick={() => setSelectedTheme(tid)}
                  data-testid={`keepsake-theme-${tid}`}
                  className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-[11px] font-medium border transition cursor-pointer ${
                    active
                      ? 'border-[#C97A63] bg-[#C97A63]/15 text-[#1D1D1F] dark:text-white shadow-xs'
                      : 'border-black/[0.08] dark:border-white/[0.1] text-[#6E6E73] dark:text-[#A1A1A6]'
                  }`}
                >
                  <span className={`w-3 h-3 rounded-full border shrink-0 ${th.swatch}`} />
                  <span className="truncate">{isNe ? th.labelNe : th.labelEn}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Optional 1-Tap Quick Blessings for Elders (always accessible) */}
        {showQuickBlessings && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1" data-testid="one-tap-blessings">
            {ONE_TAP_BLESSINGS.map((b, idx) => {
              const text = isNe ? b.ne : b.en;
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={posting}
                  onClick={() => submitMessage(`${b.emoji} ${text}`)}
                  data-testid={`quick-blessing-btn-${idx}`}
                  className="p-3 rounded-2xl bg-[#F5F5F7] dark:bg-[#2C2C2E] hover:bg-[#C97A63]/15 border border-black/[0.05] dark:border-white/[0.08] text-left text-[12px] leading-snug transition cursor-pointer flex items-start gap-2"
                >
                  <span className="text-base shrink-0">{b.emoji}</span>
                  <span className="font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">{text}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Live Keepsake Stationery Form */}
        <form onSubmit={handlePost} className="space-y-3">
          <div className={`rounded-2xl p-4 transition-all ${activePreviewTheme.cardClass}`}>
            <textarea
              rows={4}
              maxLength={1200}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={
                isNe
                  ? 'मनदेखि आशीर्वाद, कुनै अविस्मरणीय सम्झना, वा भविष्यको लागि शुभकामना लेख्नुहोस्...'
                  : 'Pour your heart out — share a cherished memory, marriage wisdom, or a blessing they will read 50 years from today...'
              }
              data-testid="guestbook-message-input"
              className="w-full bg-transparent font-serif text-[15px] leading-relaxed placeholder:opacity-55 focus:outline-none resize-none"
            />
            <div className="flex items-center justify-between pt-2 border-t border-current/10 gap-2">
              <input
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder={isNe ? 'तपाईंको नाम (जस्तै: काकी र परिवार)' : 'Signed by (e.g. Auntie Maya & Family)'}
                data-testid="guestbook-author-input"
                className="flex-1 bg-transparent text-[13px] font-semibold italic placeholder:not-italic placeholder:opacity-55 focus:outline-none"
              />
              {message.length > 0 && (
                <span className="text-[10px] opacity-60 font-mono shrink-0">{message.length}/1200</span>
              )}
            </div>
          </div>

          {/* Gentle Writing Prompts (1-tap sentence starters) */}
          {!message && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#86868B] shrink-0">
                {isNe ? 'आइडिया:' : 'Starters:'}
              </span>
              {STORY_PROMPTS.map((pr, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setMessage(isNe ? pr.ne : pr.en)}
                  className="px-2.5 py-1 rounded-full bg-[#F5F5F7] dark:bg-[#2C2C2E] hover:bg-black/10 dark:hover:bg-white/15 text-[11px] text-[#6E6E73] dark:text-[#A1A1A6] shrink-0 cursor-pointer transition"
                >
                  “{isNe ? pr.ne : pr.en}...”
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center justify-between gap-3">
            {justSealed ? (
              <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                <Check className="w-4 h-4" />
                {isNe ? 'तपाईंको स्मृति अमर कोषमा सुरक्षित भयो!' : 'Sealed into eternity!'}
              </span>
            ) : (
              <span className="text-[11px] text-[#86868B]">
                {isNe ? 'तुरुन्त डाउनलोड र सेयर गर्न मिल्ने कार्ड' : 'Saved forever & downloadable as a keepsake card'}
              </span>
            )}
            <PrimaryButton
              type="submit"
              variant="accent"
              disabled={posting || !message.trim()}
              data-testid="guestbook-submit-btn"
              className="shrink-0"
            >
              <Sparkles className="w-4 h-4" />
              <span>{posting ? '...' : isNe ? 'अमर स्मृति राख्नुहोस्' : 'Seal Memory'}</span>
            </PrimaryButton>
          </div>
        </form>
      </GlassCard>

      {/* Filter Bar when memories exist */}
      {notes.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => setFilterTag('ALL')}
            className={`px-3 py-1 rounded-full text-[11px] font-semibold shrink-0 cursor-pointer transition ${
              filterTag === 'ALL'
                ? 'bg-[#1C1C1E] dark:bg-white text-white dark:text-black'
                : 'bg-white dark:bg-[#1C1C1E] text-[#6E6E73] dark:text-[#A1A1A6]'
            }`}
          >
            {isNe ? `सबै (${notes.length})` : `All (${notes.length})`}
          </button>
          {MEMORY_TAGS.map((tg) => {
            const count = notes.filter((n) => (n.tag || 'Eternal Blessing') === tg.id).length;
            if (count === 0) return null;
            return (
              <button
                key={tg.id}
                type="button"
                onClick={() => setFilterTag(tg.id)}
                className={`px-3 py-1 rounded-full text-[11px] font-semibold shrink-0 cursor-pointer transition ${
                  filterTag === tg.id
                    ? 'bg-[#1C1C1E] dark:bg-white text-white dark:text-black'
                    : 'bg-white dark:bg-[#1C1C1E] text-[#6E6E73] dark:text-[#A1A1A6]'
                }`}
              >
                {tg.emoji} {isNe ? tg.ne : tg.en} ({count})
              </button>
            );
          })}
        </div>
      )}

      {/* Eternal Keepsake Memory Wall */}
      <div className="space-y-3.5" data-testid="guestbook-notes-list">
        {filteredNotes.length === 0 ? (
          <div className="text-center py-10 px-6 rounded-3xl bg-white/70 dark:bg-[#1C1C1E]/60 border border-dashed border-black/10 dark:border-white/10 space-y-2">
            <p className="text-2xl">✦</p>
            <p className="font-serif text-base font-medium">
              {isNe ? 'पहिलो अमर आशीर्वाद लेख्नुहोस्' : 'Be the first to leave an eternal memory'}
            </p>
            <p className="text-xs text-[#86868B] max-w-xs mx-auto">
              {isNe
                ? 'तपाईंका शब्दहरू वर्षौँपछि पनि जोडीको मुहारमा मुस्कान ल्याउने सम्झना बन्नेछन्।'
                : 'Your words will stay here forever for the couple to treasure on every anniversary.'}
            </p>
          </div>
        ) : (
          filteredNotes.map((n) => {
            const themeKey = (KEEPSAKE_THEMES[n.theme as KeepsakeThemeId] ? n.theme : 'heirloom') as KeepsakeThemeId;
            const st = KEEPSAKE_THEMES[themeKey];
            const tagObj = MEMORY_TAGS.find((t) => t.id === n.tag);
            return (
              <article
                key={n.id}
                data-testid={`keepsake-note-${n.id}`}
                className={`relative rounded-[24px] p-5 sm:p-6 shadow-xs transition ${st.cardClass}`}
              >
                <div className="flex items-center justify-between gap-2 pb-3">
                  <span className={`text-[10px] font-bold uppercase tracking-[0.14em] ${st.quoteClass}`}>
                    {tagObj ? `${tagObj.emoji} ${isNe ? tagObj.ne : tagObj.en}` : `✦ ${n.tag || 'Eternal Blessing'}`}
                  </span>
                  <span className={`text-[11px] ${st.metaClass}`}>
                    {isNe ? 'अमर स्मृति' : 'Preserved forever'} • {formatEternalDate(n.created_at)}
                  </span>
                </div>

                <p className="font-serif text-[16px] sm:text-[17px] leading-[1.7] whitespace-pre-wrap break-words">
                  “{n.message}”
                </p>

                <div className="flex items-center justify-between gap-3 pt-4 mt-4 border-t border-current/10">
                  <span className="font-serif italic text-[14px] font-semibold">— {n.author_name}</span>
                  <div className="flex items-center gap-1.5">
                    {(() => {
                      const isLiked = likedNoteIds.has(n.id);
                      const isPopping = poppingNoteId === n.id;
                      return (
                        <button
                          type="button"
                          onClick={() => handleHeartNote(n.id)}
                          data-testid={`keepsake-heart-${n.id}`}
                          data-liked={isLiked ? 'true' : 'false'}
                          aria-pressed={isLiked}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold flex items-center gap-1 cursor-pointer active:scale-95 transition ${
                            isLiked
                              ? 'bg-rose-500/20 ring-1 ring-rose-500/40 text-rose-600 dark:text-rose-400'
                              : 'bg-current/[0.08] hover:bg-rose-500/20'
                          }`}
                          aria-label={isLiked ? 'Unlike this blessing' : 'Send love to this blessing'}
                        >
                          <Heart
                            className={`w-3.5 h-3.5 transition-transform duration-200 ${
                              isPopping ? 'scale-125' : 'scale-100'
                            } ${isLiked ? 'fill-rose-500 text-rose-500' : ''}`}
                          />
                          <span>{n.hearts || 0}</span>
                        </button>
                      );
                    })()}
                    <button
                      type="button"
                      onClick={() => downloadKeepsakeCardPng(n, coupleNames)}
                      data-testid={`keepsake-download-${n.id}`}
                      className="px-2.5 py-1 rounded-full bg-current/[0.08] hover:bg-current/[0.15] text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition"
                      title={isNe ? 'स्मृति कार्ड डाउनलोड गर्नुहोस्' : 'Save Keepsake Card'}
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{isNe ? 'कार्ड सेभ' : 'Save Card'}</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
};
