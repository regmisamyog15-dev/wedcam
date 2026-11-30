import React, { useState, useEffect, useCallback } from 'react';
import { Heart, Send } from 'lucide-react';
import { GlassCard, PrimaryButton } from '../design/components';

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

  const handlePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    setPosting(true);
    try {
      const res = await fetch(`/api/events/${eventId}/guestbook`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Guest-Token': token
        },
        body: JSON.stringify({
          author_name: author.trim() || 'Guest',
          message: message.trim()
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

  return (
    <div className="space-y-4" data-testid="guestbook-section">
      <GlassCard className="space-y-3">
        <h2 className="font-semibold text-[17px] tracking-[-0.01em] flex items-center gap-2">
          <Heart className="w-4 h-4 text-rose-500 fill-rose-500" /> Wedding Guestbook &amp; Blessings
        </h2>
        <form onSubmit={handlePost} className="space-y-2.5">
          <input
            type="text"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            placeholder="Your Name"
            data-testid="guestbook-author-input"
            className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-sm focus:outline-none"
          />
          <div className="flex gap-2">
            <input
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write a blessing or memory for the couple..."
              data-testid="guestbook-message-input"
              className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-sm focus:outline-none"
            />
            <PrimaryButton type="submit" disabled={posting || !message.trim()} data-testid="guestbook-submit-btn">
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
              <span className="text-[11px] text-neutral-400">{n.created_at.slice(0, 10)}</span>
            </div>
            <p className="text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed">{n.message}</p>
          </GlassCard>
        ))}
      </div>
    </div>
  );
};
