import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Heart, Download, Check } from 'lucide-react';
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

const NOTE_CATEGORIES: Array<{ id: string; en: string; ne: string }> = [
  { id: 'Eternal Blessing', en: 'Blessing', ne: 'आशीर्वाद' },
  { id: 'Favorite Memory', en: 'Memory', ne: 'सम्झना' },
  { id: 'Advice for Years Ahead', en: 'Advice', ne: 'सल्लाह' },
  { id: 'Funny Moment', en: 'Moment', ne: 'पल' }
];

interface PaperFinish {
  labelEn: string;
  labelNe: string;
  dotClass: string;
  surfaceClass: string;
  buttonClass: string;
  canvasBg: string;
  canvasBorder: string;
  canvasInk: string;
  canvasMuted: string;
}

const PAPER_FINISHES: Record<KeepsakeThemeId, PaperFinish> = {
  heirloom: {
    labelEn: 'Ivory',
    labelNe: 'आइभरी',
    dotClass: 'bg-[#FAF8F4] border-[#CFC8BC]',
    surfaceClass:
      'bg-[#FFFFFF] border-[#E7E3DC] text-[#1C1917] dark:bg-[#161618] dark:border-[#2A2A2E] dark:text-[#F4F3EF]',
    buttonClass:
      'bg-[#1C1917] text-[#FAF9F7] hover:bg-[#2E2A27] dark:bg-[#F4F3EF] dark:text-[#141416] dark:hover:bg-white',
    canvasBg: '#FCFBF8',
    canvasBorder: '#DDD6CA',
    canvasInk: '#1C1917',
    canvasMuted: '#78716C'
  },
  marigold: {
    labelEn: 'Sand',
    labelNe: 'बालुवा',
    dotClass: 'bg-[#ECE4D6] border-[#C6B8A1]',
    surfaceClass:
      'bg-[#F7F3EC] border-[#E3DACB] text-[#262018] dark:bg-[#1B1916] dark:border-[#322D26] dark:text-[#F2ECE2]',
    buttonClass:
      'bg-[#262018] text-[#FAF7F2] hover:bg-[#3A3126] dark:bg-[#EFE7DA] dark:text-[#1A1713] dark:hover:bg-white',
    canvasBg: '#F6F1E8',
    canvasBorder: '#D8CEBC',
    canvasInk: '#262018',
    canvasMuted: '#7B6F5E'
  },
  rose: {
    labelEn: 'Blush',
    labelNe: 'हल्का गुलाबी',
    dotClass: 'bg-[#F0E1E4] border-[#CFB4BA]',
    surfaceClass:
      'bg-[#FAF4F5] border-[#EADCE0] text-[#281C20] dark:bg-[#1C1719] dark:border-[#34292D] dark:text-[#F4EAEF]',
    buttonClass:
      'bg-[#281C20] text-[#FDF8F9] hover:bg-[#3D2B31] dark:bg-[#F3E6EB] dark:text-[#1A1416] dark:hover:bg-white',
    canvasBg: '#FAF3F4',
    canvasBorder: '#E0CDD1',
    canvasInk: '#281C20',
    canvasMuted: '#816B72'
  },
  midnight: {
    labelEn: 'Charcoal',
    labelNe: 'चारकोल',
    dotClass: 'bg-[#1A1A1D] border-[#52525B]',
    surfaceClass: 'bg-[#141416] border-[#2C2C31] text-[#F3F2EE]',
    buttonClass: 'bg-[#F3F2EE] text-[#141416] hover:bg-white',
    canvasBg: '#141416',
    canvasBorder: '#323238',
    canvasInk: '#F3F2EE',
    canvasMuted: '#9A9892'
  }
};

function formatEditorialDate(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  } catch {
    return iso.slice(0, 10);
  }
}

function getCategoryLabel(tag: string | undefined, isNe: boolean): string {
  const found = NOTE_CATEGORIES.find((c) => c.id === tag);
  if (found) return isNe ? found.ne : found.en;
  return tag || (isNe ? 'आशीर्वाद' : 'Blessing');
}

// Renders a guestbook note into a restrained 1080x1350 editorial cotton-paper keepsake PNG
function downloadKeepsakeCardPng(note: GuestbookNote, coupleNames: string): void {
  const themeKey = (PAPER_FINISHES[note.theme as KeepsakeThemeId] ? note.theme : 'heirloom') as KeepsakeThemeId;
  const finish = PAPER_FINISHES[themeKey];

  const W = 1080;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = finish.canvasBg;
  ctx.fillRect(0, 0, W, H);

  // Fine single architectural hairline border
  ctx.strokeStyle = finish.canvasBorder;
  ctx.lineWidth = 2;
  ctx.strokeRect(72, 72, W - 144, H - 144);

  // Small-caps header
  ctx.textAlign = 'center';
  ctx.fillStyle = finish.canvasMuted;
  ctx.font = '500 20px -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText('WEDDING GUESTBOOK', W / 2, 168);

  if (coupleNames) {
    ctx.fillStyle = finish.canvasInk;
    ctx.font = '400 42px "Iowan Old Style", Georgia, serif';
    ctx.fillText(coupleNames, W / 2, 232);
  }

  // Short top hairline rule
  ctx.strokeStyle = finish.canvasBorder;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 48, 282);
  ctx.lineTo(W / 2 + 48, 282);
  ctx.stroke();

  // Category eyebrow
  ctx.fillStyle = finish.canvasMuted;
  ctx.font = '500 18px -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText(getCategoryLabel(note.tag, false).toUpperCase(), W / 2, 336);

  // Editorial serif body with generous leading
  const maxWidth = W - 240;
  const fontSize = note.message.length > 360 ? 32 : note.message.length > 180 ? 38 : 44;
  const lineHeight = Math.round(fontSize * 1.55);
  ctx.fillStyle = finish.canvasInk;
  ctx.font = `400 ${fontSize}px "Iowan Old Style", Georgia, serif`;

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

  const shownLines = lines.slice(0, 12);
  const blockH = shownLines.length * lineHeight;
  let y = Math.max(430, Math.round(H * 0.54 - blockH / 2));
  for (const ln of shownLines) {
    ctx.fillText(ln, W / 2, y);
    y += lineHeight;
  }

  // Signature hairline & attribution
  ctx.strokeStyle = finish.canvasBorder;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 56, H - 240);
  ctx.lineTo(W / 2 + 56, H - 240);
  ctx.stroke();

  ctx.fillStyle = finish.canvasInk;
  ctx.font = 'italic 34px "Iowan Old Style", Georgia, serif';
  ctx.fillText(`— ${note.author_name}`, W / 2, H - 178);

  ctx.fillStyle = finish.canvasMuted;
  ctx.font = '400 20px -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText(formatEditorialDate(note.created_at), W / 2, H - 126);

  const link = document.createElement('a');
  link.download = `guestbook-note-${note.id.slice(0, 8)}.png`;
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
  const [showQuickWishes, setShowQuickWishes] = useState(false);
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
          author_name: author.trim() || (isNe ? 'परिवार र साथीभाइ' : 'Family & Friends'),
          message: msgText.trim(),
          theme: selectedTheme,
          tag: selectedTag
        })
      });
      if (res.ok) {
        setMessage('');
        setShowQuickWishes(false);
        setJustSealed(true);
        setTimeout(() => setJustSealed(false), 3000);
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
      setTimeout(() => setPoppingNoteId((cur) => (cur === noteId ? null : cur)), 240);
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

  const activeFinish = PAPER_FINISHES[selectedTheme];

  return (
    <section
      className="max-w-3xl mx-auto pt-2 pb-10 space-y-8 sm:space-y-10"
      data-testid="guestbook-section"
    >
      {/* Quiet Editorial Header */}
      <header className="space-y-2 pb-6 border-b border-black/[0.08] dark:border-white/[0.09]">
        <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#78716C] dark:text-[#8E8E93]">
          {isNe ? 'शुभकामना पुस्तिका' : 'Guestbook'}
        </p>
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1.5">
          <h2 className="editorial-serif text-[28px] sm:text-[34px] font-normal tracking-[-0.02em] leading-[1.15] text-[#1C1917] dark:text-[#F5F5F4]">
            {isNe
              ? `${coupleNames ? `${coupleNames} का लागि शब्दहरू` : 'विवाह शुभकामना पुस्तिका'}`
              : coupleNames
                ? `Notes for ${coupleNames}`
                : 'Wedding Guestbook'}
          </h2>
          {notes.length > 0 && (
            <span className="text-[12px] font-medium text-[#78716C] dark:text-[#8E8E93] tabular-nums">
              {notes.length}{' '}
              {isNe ? 'सन्देश' : notes.length === 1 ? 'note' : 'notes'}
            </span>
          )}
        </div>
        <p className="text-[14px] text-[#78716C] dark:text-[#A1A1A6] leading-relaxed max-w-lg">
          {isNe
            ? 'यहाँ लेखिएका शब्दहरू उनीहरूको एल्बममा सधैँ सुरक्षित रहनेछन्।'
            : 'Words shared here remain in their album forever.'}
        </p>
      </header>

      {/* Single Tactile Cotton-Paper Letter Composer */}
      <form
        onSubmit={handlePost}
        className={`rounded-2xl border shadow-[0_1px_2px_rgba(0,0,0,0.04),0_12px_32px_-16px_rgba(0,0,0,0.08)] transition-colors duration-200 ${activeFinish.surfaceClass}`}
      >
        {/* Top Stationery Controls: Category Tabs + Paper Tone Dots + Quick Wishes */}
        <div className="px-5 sm:px-7 pt-4 pb-3 border-b border-current/[0.08] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4 overflow-x-auto" role="tablist" aria-label="Note category">
            {NOTE_CATEGORIES.map((cat) => {
              const active = selectedTag === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedTag(cat.id)}
                  className={`relative pb-1.5 text-[12px] font-medium tracking-[0.01em] transition cursor-pointer shrink-0 ${
                    active
                      ? 'opacity-100 after:content-[""] after:absolute after:inset-x-0 after:bottom-0 after:h-[1.5px] after:bg-current'
                      : 'opacity-50 hover:opacity-80'
                  }`}
                >
                  {isNe ? cat.ne : cat.en}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="flex items-center gap-2" role="radiogroup" aria-label="Paper finish">
              {(Object.keys(PAPER_FINISHES) as KeepsakeThemeId[]).map((tid) => {
                const finish = PAPER_FINISHES[tid];
                const active = selectedTheme === tid;
                const label = isNe ? finish.labelNe : finish.labelEn;
                return (
                  <button
                    key={tid}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    aria-label={label}
                    title={label}
                    data-testid={`keepsake-theme-${tid}`}
                    onClick={() => setSelectedTheme(tid)}
                    className={`w-[18px] h-[18px] rounded-full border transition cursor-pointer ${finish.dotClass} ${
                      active
                        ? 'ring-2 ring-offset-2 ring-current ring-offset-transparent scale-105'
                        : 'opacity-75 hover:opacity-100'
                    }`}
                  />
                );
              })}
            </div>

            <span className="h-3.5 w-px bg-current opacity-15" aria-hidden="true" />

            <button
              type="button"
              onClick={() => setShowQuickWishes((s) => !s)}
              className="text-[12px] font-medium opacity-60 hover:opacity-100 transition cursor-pointer"
            >
              {showQuickWishes
                ? isNe
                  ? 'बन्द'
                  : 'Close'
                : isNe
                  ? 'छिटो शुभकामना'
                  : 'Quick wishes'}
            </button>
          </div>
        </div>

        {/* Discreet Expandable Quick Wishes Drawer (Emoji-free) */}
        {showQuickWishes && (
          <div
            className="px-5 sm:px-7 py-3.5 border-b border-current/[0.08] bg-current/[0.025] space-y-2"
            data-testid="one-tap-blessings"
          >
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] opacity-55">
              {isNe ? 'एक ट्यापमा पठाउनुहोस्' : 'Tap to post immediately'}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {ONE_TAP_BLESSINGS.map((b, idx) => {
                const text = isNe ? b.ne : b.en;
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={posting}
                    onClick={() => submitMessage(text)}
                    data-testid={`quick-blessing-btn-${idx}`}
                    className="px-3.5 py-2.5 rounded-xl border border-current/[0.1] hover:border-current/25 hover:bg-current/[0.03] text-left text-[12.5px] leading-snug transition cursor-pointer"
                  >
                    {text}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Generous Letterpress Writing Area */}
        <div className="px-5 sm:px-7 py-5">
          <textarea
            rows={4}
            maxLength={1200}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={
              isNe
                ? 'दम्पतीका लागि आशीर्वाद, मिठो सम्झना वा शुभकामना लेख्नुहोस्...'
                : 'Write a blessing, favorite memory, or wish for the years ahead...'
            }
            data-testid="guestbook-message-input"
            className="w-full bg-transparent editorial-serif text-[17px] leading-[1.7] placeholder:opacity-40 focus:outline-none resize-none"
          />
        </div>

        {/* Signature Line & Restrained Monochrome Action */}
        <div className="px-5 sm:px-7 py-3.5 border-t border-current/[0.08] flex items-center justify-between gap-3">
          <label className="flex items-center gap-2 flex-1 min-w-0">
            <span className="editorial-serif italic text-[15px] opacity-45 shrink-0" aria-hidden="true">
              —
            </span>
            <input
              type="text"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder={isNe ? 'तपाईंको नाम' : 'Your name'}
              data-testid="guestbook-author-input"
              className="w-full min-w-0 bg-transparent editorial-serif italic text-[15px] placeholder:not-italic placeholder:font-sans placeholder:text-[13px] placeholder:opacity-45 focus:outline-none"
            />
          </label>

          <div className="flex items-center justify-end gap-2.5 shrink-0">
            {justSealed ? (
              <span
                className={`text-[12px] font-medium inline-flex items-center gap-1 whitespace-nowrap ${
                  selectedTheme === 'midnight'
                    ? 'text-emerald-400'
                    : 'text-emerald-600 dark:text-emerald-400'
                }`}
              >
                <Check className="w-3.5 h-3.5 stroke-[2.25]" />
                <span className="hidden sm:inline">{isNe ? 'सुरक्षित भयो' : 'Saved'}</span>
              </span>
            ) : message.length > 900 ? (
              <span className="text-[11px] opacity-45 tabular-nums">{message.length}/1200</span>
            ) : null}

            <button
              type="submit"
              disabled={posting || !message.trim()}
              data-testid="guestbook-submit-btn"
              className={`min-h-[36px] px-4 sm:px-5 rounded-full text-[13px] font-medium tracking-[-0.01em] whitespace-nowrap transition active:scale-[0.98] disabled:opacity-35 disabled:pointer-events-none cursor-pointer ${activeFinish.buttonClass}`}
            >
              {posting
                ? isNe
                  ? 'पठाउँदै...'
                  : 'Posting...'
                : isNe
                  ? 'सन्देश राख्नुहोस्'
                  : 'Post Note'}
            </button>
          </div>
        </div>
      </form>

      {/* Subtle Category Filter Strip */}
      {notes.length > 0 && (
        <div className="flex items-center gap-3.5 sm:gap-5 overflow-x-auto pb-1 border-b border-black/[0.06] dark:border-white/[0.08]">
          <button
            type="button"
            onClick={() => setFilterTag('ALL')}
            className={`relative pb-2 text-[11.5px] sm:text-[12.5px] font-medium transition cursor-pointer shrink-0 ${
              filterTag === 'ALL'
                ? 'text-[#1C1917] dark:text-[#F5F5F4] after:content-[""] after:absolute after:inset-x-0 after:bottom-0 after:h-[1.5px] after:bg-current'
                : 'text-[#78716C] dark:text-[#8E8E93] hover:text-[#1C1917] dark:hover:text-white'
            }`}
          >
            {isNe ? `सबै (${notes.length})` : `All (${notes.length})`}
          </button>
          {NOTE_CATEGORIES.map((cat) => {
            const count = notes.filter((n) => (n.tag || 'Eternal Blessing') === cat.id).length;
            if (count === 0) return null;
            const active = filterTag === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setFilterTag(cat.id)}
                className={`relative pb-2 text-[11.5px] sm:text-[12.5px] font-medium transition cursor-pointer shrink-0 ${
                  active
                    ? 'text-[#1C1917] dark:text-[#F5F5F4] after:content-[""] after:absolute after:inset-x-0 after:bottom-0 after:h-[1.5px] after:bg-current'
                    : 'text-[#78716C] dark:text-[#8E8E93] hover:text-[#1C1917] dark:hover:text-white'
                }`}
              >
                {isNe ? cat.ne : cat.en} ({count})
              </button>
            );
          })}
        </div>
      )}

      {/* Editorial Guestbook Notes Feed */}
      <div className="space-y-6" data-testid="guestbook-notes-list">
        {filteredNotes.length === 0 ? (
          <div className="py-12 px-6 text-center space-y-1.5">
            <p className="editorial-serif text-[19px] text-[#44403C] dark:text-[#D6D3D1]">
              {isNe ? 'शुभकामना पुस्तिका खुला छ' : 'The guestbook is open'}
            </p>
            <p className="text-[13px] text-[#78716C] dark:text-[#8E8E93] max-w-sm mx-auto leading-relaxed">
              {isNe
                ? 'पहिलो सन्देश लेख्नुहोस् — तपाईंका शब्दहरू वर्षौँसम्म स्मृति बनेर रहनेछन्।'
                : 'Leave the first note above for the couple to return to on every anniversary.'}
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredNotes.map((n) => {
                const themeKey = (
                  PAPER_FINISHES[n.theme as KeepsakeThemeId] ? n.theme : 'heirloom'
                ) as KeepsakeThemeId;
                const finish = PAPER_FINISHES[themeKey];
                const isLiked = likedNoteIds.has(n.id);
                const isPopping = poppingNoteId === n.id;

                return (
                  <article
                    key={n.id}
                    data-testid={`keepsake-note-${n.id}`}
                    className={`rounded-2xl border p-6 flex flex-col justify-between shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-colors ${finish.surfaceClass}`}
                  >
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-[10px] font-medium uppercase tracking-[0.16em] opacity-55">
                          {getCategoryLabel(n.tag, isNe)}
                        </span>
                        <time
                          dateTime={n.created_at}
                          className="text-[11px] opacity-45 tabular-nums shrink-0"
                        >
                          {formatEditorialDate(n.created_at)}
                        </time>
                      </div>

                      <p className="editorial-serif text-[16px] leading-[1.75] whitespace-pre-wrap break-words">
                        {n.message}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-3 pt-5 mt-6 border-t border-current/[0.08]">
                      <span className="editorial-serif italic text-[14px] opacity-85 truncate">
                        — {n.author_name}
                      </span>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleHeartNote(n.id)}
                          data-testid={`keepsake-heart-${n.id}`}
                          data-liked={isLiked ? 'true' : 'false'}
                          aria-pressed={isLiked}
                          aria-label={isLiked ? 'Unlike this note' : 'Like this note'}
                          className={`h-8 px-2.5 rounded-full text-[12px] font-medium tabular-nums inline-flex items-center gap-1.5 cursor-pointer active:scale-95 transition ${
                            isLiked
                              ? themeKey === 'midnight'
                                ? 'bg-rose-500/20 text-rose-400'
                                : 'bg-rose-500/12 text-rose-600 dark:text-rose-400'
                              : 'opacity-65 hover:opacity-100 hover:bg-current/[0.06]'
                          }`}
                        >
                          <Heart
                            className={`w-3.5 h-3.5 stroke-[1.75] transition-transform duration-200 ${
                              isPopping ? 'scale-125' : 'scale-100'
                            } ${isLiked ? 'fill-rose-500 text-rose-500' : ''}`}
                          />
                          <span>{n.hearts || 0}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => downloadKeepsakeCardPng(n, coupleNames)}
                          data-testid={`keepsake-download-${n.id}`}
                          aria-label={isNe ? 'स्मृति कार्ड डाउनलोड गर्नुहोस्' : 'Download keepsake card'}
                          title={isNe ? 'कार्ड डाउनलोड' : 'Save keepsake card'}
                          className="w-8 h-8 rounded-full opacity-55 hover:opacity-100 hover:bg-current/[0.07] inline-flex items-center justify-center cursor-pointer transition"
                        >
                          <Download className="w-3.5 h-3.5 stroke-[1.75]" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            <p className="pt-2 text-center text-[11px] tracking-[0.06em] text-[#78716C] dark:text-[#8E8E93]">
              {isNe
                ? 'तपाईंको विवाह एल्बममा सधैँका लागि सुरक्षित।'
                : `Preserved forever in ${coupleNames ? `${coupleNames}’s` : 'this'} wedding album.`}
            </p>
          </>
        )}
      </div>
    </section>
  );
};
