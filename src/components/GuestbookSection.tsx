import React, { useState, useEffect, useCallback } from 'react';
import { Heart, Send } from 'lucide-react';
import { GlassCard, PrimaryButton } from '../design/components';
import { useI18n } from '../lib/i18n';
import { ONE_TAP_BLESSINGS } from '../lib/elderHelper';

export interface GuestbookNote {
  id: string;
  author_name: string;
  message: string;
  created_at: string;
}

export const GuestbookBlessingsSection: React.FC<{
  eventId: string;
  token: string;
  defaultAuthor: string;
}> = ({ eventId, token, defaultAuthor }) => {
  const { lang } = useI18n();
  const isNe = lang === 'ne';
  const [notes, setNotes] = useState<GuestbookNote[]>([]);
  const [author, setAuthor] = useState(defaultAuthor);
  const [message, setMessage] = useState('');
  const [posting, setPosting] = useState(false);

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
          message: msgText.trim()
        })
      });
      if (res.ok) {
        setMessage('');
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

  return (
    <div className="space-y-4" data-testid="guestbook-section">
      <GlassCard className="space-y-3.5">
        <div>
          <h2 className="font-semibold text-[17px] tracking-[-0.01em] flex items-center gap-2">
            <Heart className="w-4 h-4 text-rose-500 fill-rose-500" />
            <span>{isNe ? 'आशीर्वाद र शुभकामना (Guestbook)' : 'Wedding Guestbook & Blessings'}</span>
          </h2>
          <p className="text-[12px] text-[#86868B] mt-0.5">
            {isNe
              ? 'तलको तयार आशीर्वादमा एक ट्याप गर्नुहोस् वा आफ्नै सन्देश लेख्नुहोस्'
              : 'Tap a 1-click blessing below (no typing needed!) or write your own'}
          </p>
        </div>

        {/* 1-Tap Zero-Typing Blessings for Aunties & Elders */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2" data-testid="one-tap-blessings">
          {ONE_TAP_BLESSINGS.map((b, idx) => {
            const text = isNe ? b.ne : b.en;
            return (
              <button
                key={idx}
                type="button"
                disabled={posting}
                onClick={() => submitMessage(`${b.emoji} ${text}`)}
                data-testid={`quick-blessing-btn-${idx}`}
                className="p-3 rounded-2xl bg-[#F5F5F7] dark:bg-[#2C2C2E] hover:bg-[#0071E3]/12 border border-black/[0.05] dark:border-white/[0.08] text-left text-[13px] leading-snug transition cursor-pointer flex items-start gap-2"
              >
                <span className="text-base shrink-0">{b.emoji}</span>
                <span className="font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">{text}</span>
              </button>
            );
          })}
        </div>

        <form onSubmit={handlePost} className="space-y-2.5 pt-1">
          <input
            type="text"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            placeholder={isNe ? 'तपाईंको नाम' : 'Your Name'}
            data-testid="guestbook-author-input"
            className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F5F5F7] dark:bg-[#2C2C2E] text-sm focus:outline-none"
          />
          <div className="flex gap-2">
            <input
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={isNe ? 'जोडीको लागि आशीर्वाद लेख्नुहोस्...' : 'Write a blessing or memory for the couple...'}
              data-testid="guestbook-message-input"
              className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-[#F5F5F7] dark:bg-[#2C2C2E] text-sm focus:outline-none"
            />
            <PrimaryButton type="submit" variant="accent" disabled={posting || !message.trim()} data-testid="guestbook-submit-btn">
              <Send className="w-4 h-4" /> Post
            </PrimaryButton>
          </div>
        </form>
      </GlassCard>

      <div className="space-y-2.5" data-testid="guestbook-notes-list">
        {notes.map((n) => (
          <GlassCard key={n.id} className="py-3.5 px-4 space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-sm">{n.author_name}</span>
              <span className="text-[11px] text-[#86868B]">{n.created_at.slice(0, 10)}</span>
            </div>
            <p className="text-sm text-[#1D1D1F] dark:text-[#F5F5F7] leading-relaxed">{n.message}</p>
          </GlassCard>
        ))}
      </div>
    </div>
  );
};
