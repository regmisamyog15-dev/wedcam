import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  X,
  RotateCcw,
  ChevronRight,
  Send,
  MessageCircle,
  ArrowUpRight
} from 'lucide-react';
import { useI18n } from '../lib/i18n';
import {
  CONCIERGE_QA,
  ConciergeAction,
  ConciergeQA,
  WHATSAPP_NUMBER,
  getWhatsAppUrl,
  matchConciergeQuery
} from '../lib/conciergeData';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  cta?: ConciergeAction;
}

export const WedCamConcierge: React.FC = () => {
  const { lang } = useI18n();
  const navigate = useNavigate();
  const isNe = lang === 'ne';

  const [open, setOpen] = useState(false);
  const [showNudge, setShowNudge] = useState(false);
  const [nudgeDismissed, setNudgeDismissed] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [usedChipIds, setUsedChipIds] = useState<string[]>([]);
  const [inputValue, setInputValue] = useState('');
  const feedRef = useRef<HTMLDivElement | null>(null);

  // Subtle delayed tooltip nudge inspired by MithiBot (never intrusive)
  useEffect(() => {
    if (open || nudgeDismissed) {
      setShowNudge(false);
      return;
    }
    const timer = window.setTimeout(() => setShowNudge(true), 2400);
    return () => window.clearTimeout(timer);
  }, [open, nudgeDismissed]);

  useEffect(() => {
    if (feedRef.current) {
      feedRef.current.scrollTop = feedRef.current.scrollHeight;
    }
  }, [messages, open]);

  const featuredChips = CONCIERGE_QA.filter((q) => !usedChipIds.includes(q.id)).slice(0, 6);

  const handleSelectChip = (item: ConciergeQA) => {
    const userText = isNe ? item.qNe : item.qEn;
    const replyText = isNe ? item.aNe : item.aEn;
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}-${item.id}`, role: 'user', text: userText },
      { id: `a-${Date.now()}-${item.id}`, role: 'assistant', text: replyText, cta: item.cta }
    ]);
    setUsedChipIds((prev) => (prev.includes(item.id) ? prev : [...prev, item.id]));
  };

  const handleSendInput = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputValue.trim();
    if (!trimmed) return;
    const result = matchConciergeQuery(trimmed, lang);
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: 'user', text: trimmed },
      { id: `a-${Date.now()}`, role: 'assistant', text: result.text, cta: result.cta }
    ]);
    if (result.matchedId) {
      setUsedChipIds((prev) => (prev.includes(result.matchedId!) ? prev : [...prev, result.matchedId!]));
    }
    setInputValue('');
  };

  const handleReset = () => {
    setMessages([]);
    setUsedChipIds([]);
    setInputValue('');
  };

  const handleActionClick = (cta: ConciergeAction) => {
    if (cta.whatsapp) {
      const text = isNe ? cta.waTextNe : cta.waTextEn;
      window.open(getWhatsAppUrl(text, lang), '_blank', 'noopener,noreferrer');
      return;
    }
    if (cta.route) {
      setOpen(false);
      navigate(cta.route);
    }
  };

  return (
    <>
      {/* Floating Popover Chat Card */}
      {open && (
        <div
          data-testid="concierge-panel"
          role="dialog"
          aria-label="WedCam AI Concierge"
          className="fixed bottom-20 right-3.5 sm:right-5 z-50 w-[calc(100vw-1.75rem)] max-w-[372px] h-[min(520px,calc(100dvh-6.25rem))] rounded-[24px] bg-white dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.12] shadow-[0_20px_60px_-12px_rgba(0,0,0,0.28)] flex flex-col overflow-hidden"
        >
          {/* Dark Luxury Header */}
          <div className="bg-[#1D1D1F] dark:bg-[#0D0D0F] text-white px-4 py-3 flex items-center justify-between gap-2 shrink-0 border-b border-white/[0.08]">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="relative w-9 h-9 rounded-full bg-gradient-to-br from-[#0071E3] to-[#C97A63] flex items-center justify-center shrink-0 shadow-xs">
                <Sparkles className="w-4 h-4 text-white" />
                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#34C759] ring-2 ring-[#1D1D1F]" />
              </div>
              <div className="min-w-0">
                <p className="text-[14px] font-semibold tracking-[-0.01em] truncate">
                  {isNe ? 'WedCam AI सहयोगी' : 'WedCam AI Concierge'}
                </p>
                <p className="text-[11px] text-white/65 truncate">
                  {isNe ? 'तुरुन्त उत्तर · सधैं उपलब्ध' : 'Instant answers · Always here'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={handleReset}
                  data-testid="concierge-reset-btn"
                  title={isNe ? 'फेरि सुरु गर्नुहोस्' : 'Start over'}
                  className="min-h-[30px] px-2.5 rounded-full bg-white/10 hover:bg-white/20 text-[11px] font-semibold text-white/90 inline-flex items-center gap-1 cursor-pointer transition"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>{isNe ? 'रिसेट' : 'Reset'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                data-testid="concierge-close-btn"
                aria-label="Close AI Concierge"
                className="w-8 h-8 rounded-full hover:bg-white/15 flex items-center justify-center text-white/80 hover:text-white cursor-pointer transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Scrollable Message Feed */}
          <div
            ref={feedRef}
            className="flex-1 overflow-y-auto px-3.5 py-3.5 space-y-3 bg-[#F5F5F7] dark:bg-[#111113]"
          >
            {/* Warm Welcome Bubble */}
            <div className="flex items-start gap-2">
              <div className="w-6 h-6 rounded-full bg-[#1D1D1F] dark:bg-white/15 text-white flex items-center justify-center shrink-0 mt-0.5">
                <Sparkles className="w-3 h-3" />
              </div>
              <div className="max-w-[85%] rounded-2xl rounded-tl-md bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08] px-3.5 py-2.5 text-[13px] leading-relaxed text-[#1D1D1F] dark:text-[#F5F5F7] shadow-2xs">
                {isNe
                  ? 'नमस्ते! 🙏 म WedCam स्टुडियोको AI सहयोगी हुँ। तुरुन्त उत्तरको लागि तलको प्रश्न थिच्नुहोस् वा आफ्नो जिज्ञासा लेख्नुहोस्।'
                  : "Namaste! 🙏 I'm WedCam's Wedding Concierge. Tap any question below for an instant answer, or type yours."}
              </div>
            </div>

            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[86%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed whitespace-pre-line ${
                    msg.role === 'user'
                      ? 'rounded-tr-md bg-[#1D1D1F] dark:bg-[#0071E3] text-white'
                      : 'rounded-tl-md bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08] text-[#1D1D1F] dark:text-[#F5F5F7] shadow-2xs'
                  }`}
                >
                  {msg.text}
                </div>
                {msg.role === 'assistant' && msg.cta && (
                  <button
                    type="button"
                    onClick={() => handleActionClick(msg.cta!)}
                    className={`mt-1.5 max-w-[86%] min-h-[34px] px-3.5 rounded-xl text-[12px] font-semibold inline-flex items-center justify-between gap-2 transition cursor-pointer ${
                      msg.cta.whatsapp
                        ? 'bg-[#25D366] hover:bg-[#1FB858] text-white'
                        : 'bg-[#0071E3]/10 hover:bg-[#0071E3]/18 text-[#0071E3] dark:text-[#2997FF]'
                    }`}
                  >
                    <span>{isNe ? msg.cta.labelNe : msg.cta.labelEn}</span>
                    <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Disappearing Pre-Made Q&A Chip Tray */}
          <div className="px-3.5 py-2.5 bg-white dark:bg-[#1C1C1E] border-t border-black/[0.06] dark:border-white/[0.08] space-y-2 shrink-0">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[#86868B]">
                {messages.length === 0
                  ? isNe
                    ? 'के जान्न चाहनुहुन्छ?'
                    : 'What are you looking for?'
                  : isNe
                    ? 'अझै सोध्नुहोस्:'
                    : 'Ask more:'}
              </span>
              <Link
                to="/ask"
                onClick={() => setOpen(false)}
                data-testid="concierge-ask-page-link"
                className="text-[11px] font-semibold text-[#0071E3] dark:text-[#2997FF] inline-flex items-center gap-0.5 hover:underline no-underline"
              >
                <span>{isNe ? 'पूर्ण AI पेज' : 'Full AI Page'}</span>
                <ArrowUpRight className="w-3 h-3" />
              </Link>
            </div>

            {featuredChips.length > 0 ? (
              <div className="flex flex-wrap gap-1.5 max-h-[84px] overflow-y-auto pr-0.5">
                {featuredChips.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={`concierge-chip-${item.id}`}
                    onClick={() => handleSelectChip(item)}
                    className="px-2.5 py-1.5 rounded-full bg-[#F5F5F7] dark:bg-[#2C2C2E] hover:bg-black/[0.08] dark:hover:bg-white/[0.15] text-[12px] font-medium text-[#1D1D1F] dark:text-[#F5F5F7] text-left transition cursor-pointer"
                  >
                    <span className="mr-1">{item.emoji}</span>
                    {isNe ? item.qNe : item.qEn}
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex items-center justify-between py-1">
                <span className="text-[12px] text-[#86868B]">
                  {isNe ? 'सबै मुख्य प्रश्नहरू हेरिसक्नुभयो!' : 'All quick questions answered!'}
                </span>
                <button
                  type="button"
                  onClick={handleReset}
                  className="text-[12px] font-semibold text-[#0071E3] dark:text-[#2997FF] hover:underline cursor-pointer"
                >
                  {isNe ? 'फेरि सुरु ↺' : 'Start over ↺'}
                </button>
              </div>
            )}

            {/* Compact Input + WhatsApp Handoff */}
            <form onSubmit={handleSendInput} className="flex items-center gap-1.5 pt-1">
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                data-testid="concierge-input"
                placeholder={isNe ? 'कुनै प्रश्न लेख्नुहोस्...' : 'Type a quick question...'}
                className="flex-1 min-h-[36px] px-3 rounded-full bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[13px] text-[#1D1D1F] dark:text-[#F5F5F7] placeholder-[#86868B] focus:outline-none focus:ring-2 focus:ring-[#0071E3]"
              />
              <button
                type="submit"
                data-testid="concierge-send-btn"
                aria-label="Send message"
                className="w-9 h-9 rounded-full bg-[#1D1D1F] dark:bg-[#0071E3] text-white flex items-center justify-center shrink-0 hover:opacity-90 transition cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>

            <a
              href={getWhatsAppUrl(undefined, lang)}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="concierge-whatsapp-link"
              className="w-full min-h-[34px] px-3 rounded-xl bg-[#25D366]/12 hover:bg-[#25D366]/20 text-[#128C43] dark:text-[#30D158] text-[12px] font-semibold flex items-center justify-center gap-1.5 transition no-underline"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>
                {isNe
                  ? `सीधै ह्वाट्सएपमा कुरा गर्नुहोस् (${WHATSAPP_NUMBER})`
                  : `Prefer WhatsApp? Message ${WHATSAPP_NUMBER}`}
              </span>
            </a>
          </div>
        </div>
      )}

      {/* Floating Launcher Button + Friendly Nudge */}
      <div className="fixed bottom-4 right-3.5 sm:bottom-5 sm:right-5 z-40 flex flex-col items-end gap-2">
        {showNudge && !open && (
          <div className="flex items-center gap-1.5 bg-[#1D1D1F] text-white text-[12px] font-medium pl-3 pr-2 py-1.5 rounded-full shadow-lg border border-white/10">
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="cursor-pointer whitespace-nowrap"
            >
              {isNe ? 'WedCam AI सँग सोध्नुहोस् ✨' : 'Ask WedCam AI ✨'}
            </button>
            <button
              type="button"
              onClick={() => setNudgeDismissed(true)}
              aria-label="Dismiss tip"
              className="w-4 h-4 rounded-full hover:bg-white/15 flex items-center justify-center text-white/60 cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          data-testid="concierge-toggle-btn"
          aria-label={open ? 'Close WedCam AI Concierge' : 'Open WedCam AI Concierge'}
          className="h-13 px-4 rounded-full bg-[#1D1D1F] hover:bg-[#2C2C2E] dark:bg-[#F5F5F7] dark:hover:bg-white text-white dark:text-[#1D1D1F] shadow-[0_8px_24px_rgba(0,0,0,0.22)] border border-white/15 dark:border-black/10 flex items-center gap-2 font-semibold text-[13px] transition active:scale-[0.96] cursor-pointer"
        >
          {open ? (
            <>
              <X className="w-4 h-4" />
              <span>{isNe ? 'बन्द' : 'Close'}</span>
            </>
          ) : (
            <>
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#34C759] opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#34C759]" />
              </span>
              <Sparkles className="w-4 h-4" />
              <span>{isNe ? 'AI सहयोगी' : 'Ask AI'}</span>
            </>
          )}
        </button>
      </div>
    </>
  );
};
