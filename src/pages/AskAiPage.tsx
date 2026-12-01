import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Send,
  RotateCcw,
  ChevronRight,
  MessageCircle,
  PlayCircle,
  CheckCircle2,
  CalendarHeart
} from 'lucide-react';
import { SiteNavbar } from '../components/SiteNavbar';
import { GlassCard } from '../design/components';
import { useI18n } from '../lib/i18n';
import {
  CONCIERGE_QA,
  CONCIERGE_TOPICS,
  ConciergeAction,
  ConciergeQA,
  ConciergeTopicId,
  WHATSAPP_NUMBER,
  getWhatsAppUrl,
  matchConciergeQuery
} from '../lib/conciergeData';

interface AskMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  cta?: ConciergeAction;
}

export const AskAiPage: React.FC = () => {
  const { lang } = useI18n();
  const navigate = useNavigate();
  const isNe = lang === 'ne';

  const [activeTopic, setActiveTopic] = useState<ConciergeTopicId>('all');
  const [messages, setMessages] = useState<AskMessage[]>([]);
  const [usedIds, setUsedIds] = useState<string[]>([]);
  const [query, setQuery] = useState('');
  const feedRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (feedRef.current) {
      feedRef.current.scrollTop = feedRef.current.scrollHeight;
    }
  }, [messages]);

  const filteredQuestions = CONCIERGE_QA.filter(
    (item) => activeTopic === 'all' || item.topic === activeTopic
  );

  const handleAskQuestion = (item: ConciergeQA) => {
    const userText = isNe ? item.qNe : item.qEn;
    const replyText = isNe ? item.aNe : item.aEn;
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}-${item.id}`, role: 'user', text: userText },
      { id: `a-${Date.now()}-${item.id}`, role: 'assistant', text: replyText, cta: item.cta }
    ]);
    setUsedIds((prev) => (prev.includes(item.id) ? prev : [...prev, item.id]));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    const res = matchConciergeQuery(trimmed, lang);
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: 'user', text: trimmed },
      { id: `a-${Date.now()}`, role: 'assistant', text: res.text, cta: res.cta }
    ]);
    if (res.matchedId) {
      setUsedIds((prev) => (prev.includes(res.matchedId!) ? prev : [...prev, res.matchedId!]));
    }
    setQuery('');
  };

  const handleCta = (cta: ConciergeAction) => {
    if (cta.whatsapp) {
      window.open(getWhatsAppUrl(isNe ? cta.waTextNe : cta.waTextEn, lang), '_blank', 'noopener,noreferrer');
      return;
    }
    if (cta.route) {
      navigate(cta.route);
    }
  };

  const quickWhatsAppPresets = isNe
    ? [
        {
          label: 'विवाहको मिति उपलब्धता बुझ्नुहोस्',
          text: 'नमस्ते WedCam! म मेरो विवाहको मिति उपलब्ध छ कि छैन बुझ्न चाहन्छु।'
        },
        {
          label: 'प्याकेज र शुल्क विवरण माग्नुहोस्',
          text: 'नमस्ते WedCam! कृपया विवाह क्यामेरा प्याकेज र शुल्कको जानकारी पठाइदिनुहोस्।'
        },
        {
          label: 'मेहेन्दी + स्वयंवर + रिसेप्सन प्याकेज',
          text: 'नमस्ते WedCam! हाम्रो बहु-दिवसीय विवाह (मेहेन्दी, स्वयंवर, रिसेप्सन) को लागि प्याकेज चाहियो।'
        }
      ]
    : [
        {
          label: 'Check our wedding date availability',
          text: "Namaste WedCam! I'd like to check availability for our upcoming wedding date."
        },
        {
          label: 'Request studio package pricing',
          text: 'Namaste WedCam! Could you please share your wedding studio package details and pricing?'
        },
        {
          label: 'Multi-day wedding (Mehendi + Reception)',
          text: "Namaste WedCam! We're planning a multi-day wedding (Mehendi, Swayamvar & Reception) and would love details."
        }
      ];

  return (
    <div className="min-h-dvh flex flex-col bg-[#F5F5F7] dark:bg-[#000000] text-[#1D1D1F] dark:text-[#F5F5F7]">
      <SiteNavbar />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-7 sm:py-10 space-y-6">
        {/* Editorial Hero */}
        <section className="text-center max-w-2xl mx-auto space-y-2.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0071E3]/10 dark:bg-[#0071E3]/20 text-[#0071E3] dark:text-[#2997FF] text-[12px] font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isNe ? 'तुरुन्त उत्तर दिने वेडिङ स्टुडियो AI' : 'Instant Wedding Studio AI'}</span>
          </span>
          <h1 className="text-[28px] sm:text-[38px] leading-[1.1] font-bold tracking-[-0.03em]">
            {isNe ? 'WedCam बारे जे पनि सोध्नुहोस्।' : 'Ask Everything About WedCam.'}
          </h1>
          <p className="text-[14px] sm:text-[15px] text-[#6E6E73] dark:text-[#98989D] leading-relaxed">
            {isNe
              ? 'विषय छान्नुहोस्, तयार प्रश्नमा ट्याप गर्नुहोस्, वा सीधै टाइप गर्नुहोस् — एकै सेकेन्डमा स्पष्ट उत्तर पाउनुहोस्।'
              : 'Pick a topic below, tap any common wedding question, or type your own for instant answers.'}
          </p>
        </section>

        {/* Quick Topic Pills */}
        <div
          className="flex items-center justify-start sm:justify-center gap-2 overflow-x-auto pb-1 -mx-1 px-1"
          data-testid="ask-topic-pills"
        >
          {CONCIERGE_TOPICS.map((topic) => {
            const active = activeTopic === topic.id;
            return (
              <button
                key={topic.id}
                type="button"
                data-testid={`ask-topic-${topic.id}`}
                onClick={() => setActiveTopic(topic.id)}
                className={`min-h-[36px] px-3.5 rounded-full text-[13px] font-semibold inline-flex items-center gap-1.5 shrink-0 transition cursor-pointer ${
                  active
                    ? 'bg-[#1D1D1F] dark:bg-white text-white dark:text-[#1D1D1F] shadow-xs'
                    : 'bg-white dark:bg-[#1C1C1E] border border-black/[0.07] dark:border-white/[0.1] text-[#424245] dark:text-[#D1D1D6] hover:bg-black/[0.04] dark:hover:bg-white/[0.08]'
                }`}
              >
                <span>{topic.emoji}</span>
                <span>{isNe ? topic.labelNe : topic.labelEn}</span>
              </button>
            );
          })}
        </div>

        {/* Main 2-Column Layout: Interactive AI Chat + Direct WhatsApp Booking Card */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left / Main Interactive Chat Card (8 cols) */}
          <div className="lg:col-span-8 apple-surface-card rounded-[24px] bg-white dark:bg-[#1C1C1E] border border-black/[0.07] dark:border-white/[0.09] overflow-hidden flex flex-col">
            {/* Chat Header */}
            <div className="px-5 py-3.5 bg-[#1D1D1F] dark:bg-[#111113] text-white flex items-center justify-between gap-3 border-b border-white/[0.08]">
              <div className="flex items-center gap-3">
                <div className="relative w-9 h-9 rounded-full bg-gradient-to-br from-[#0071E3] to-[#C97A63] flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4 text-white" />
                  <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#34C759] ring-2 ring-[#1D1D1F]" />
                </div>
                <div>
                  <p className="text-[14px] font-semibold">
                    {isNe ? 'WedCam AI कन्सिएर्ज' : 'WedCam AI Concierge'}
                  </p>
                  <p className="text-[11px] text-white/65">
                    {isNe ? 'निजी विवाह स्टुडियो मार्गदर्शन' : 'Private Wedding Photography & Keepsake Guide'}
                  </p>
                </div>
              </div>
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setMessages([]);
                    setUsedIds([]);
                  }}
                  data-testid="ask-reset-btn"
                  className="min-h-[30px] px-3 rounded-full bg-white/10 hover:bg-white/20 text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{isNe ? 'रिसेट' : 'Reset'}</span>
                </button>
              )}
            </div>

            {/* Conversation Feed */}
            <div
              ref={feedRef}
              data-testid="ask-chat-feed"
              className="min-h-[260px] max-h-[380px] overflow-y-auto px-4 sm:px-5 py-4 space-y-3.5 bg-[#F5F5F7]/70 dark:bg-[#0A0A0C]"
            >
              <div className="flex items-start gap-2.5">
                <div className="w-7 h-7 rounded-full bg-[#1D1D1F] dark:bg-white/15 text-white flex items-center justify-center shrink-0 mt-0.5">
                  <Sparkles className="w-3.5 h-3.5" />
                </div>
                <div className="max-w-[85%] rounded-2xl rounded-tl-md bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08] px-4 py-3 text-[14px] leading-relaxed shadow-2xs">
                  {isNe
                    ? 'नमस्ते! 🙏 तपाईंको विवाहको प्रत्येक पल सुरक्षित र सहज बनाउन म कसरी सहयोग गरूँ? तलको कुनै पनि प्रश्नमा ट्याप गर्नुहोस्।'
                    : 'Namaste! 🙏 Planning a wedding or reception? Tap any question below for an instant studio answer, or type your own question.'}
                </div>
              </div>

              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-[14px] leading-relaxed whitespace-pre-line ${
                      msg.role === 'user'
                        ? 'rounded-tr-md bg-[#1D1D1F] dark:bg-[#0071E3] text-white'
                        : 'rounded-tl-md bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08] shadow-2xs'
                    }`}
                  >
                    {msg.text}
                  </div>
                  {msg.role === 'assistant' && msg.cta && (
                    <button
                      type="button"
                      onClick={() => handleCta(msg.cta!)}
                      className={`mt-2 min-h-[36px] px-4 rounded-xl text-[13px] font-semibold inline-flex items-center gap-2 transition cursor-pointer ${
                        msg.cta.whatsapp
                          ? 'bg-[#25D366] hover:bg-[#1FB858] text-white'
                          : 'bg-[#0071E3]/10 hover:bg-[#0071E3]/18 text-[#0071E3] dark:text-[#2997FF]'
                      }`}
                    >
                      <span>{isNe ? msg.cta.labelNe : msg.cta.labelEn}</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {/* Pre-Made Clickable Question Chips */}
            <div className="px-4 sm:px-5 py-4 space-y-3 border-t border-black/[0.06] dark:border-white/[0.08]">
              <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#86868B]">
                {isNe ? 'लोकप्रिय प्रश्नहरू (तुरुन्त उत्तरको लागि थिच्नुहोस्)' : 'Tap a Question for an Instant Answer'}
              </p>
              <div className="flex flex-wrap gap-2">
                {filteredQuestions.map((item) => {
                  const answered = usedIds.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-testid={`ask-question-chip-${item.id}`}
                      onClick={() => handleAskQuestion(item)}
                      className={`px-3.5 py-2 rounded-2xl text-[13px] font-medium text-left inline-flex items-center gap-1.5 transition cursor-pointer ${
                        answered
                          ? 'bg-[#0071E3]/10 dark:bg-[#0071E3]/20 text-[#0071E3] dark:text-[#2997FF]'
                          : 'bg-[#F5F5F7] dark:bg-[#2C2C2E] hover:bg-black/[0.08] dark:hover:bg-white/[0.14] text-[#1D1D1F] dark:text-[#F5F5F7]'
                      }`}
                    >
                      <span>{item.emoji}</span>
                      <span>{isNe ? item.qNe : item.qEn}</span>
                      {answered && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              {/* Typed Question Bar */}
              <form onSubmit={handleSubmit} className="flex items-center gap-2 pt-2">
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  data-testid="ask-page-input"
                  placeholder={
                    isNe
                      ? 'जस्तै: पार्टी प्यालेसमा वाइफाइ नचले के हुन्छ?'
                      : 'Ask anything — e.g. offline Wi-Fi, grandparents, pricing...'
                  }
                  className="flex-1 min-h-[44px] px-4 rounded-2xl bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[14px] placeholder-[#86868B] focus:outline-none focus:ring-2 focus:ring-[#0071E3]"
                />
                <button
                  type="submit"
                  data-testid="ask-page-send-btn"
                  className="min-h-[44px] px-4 rounded-2xl bg-[#0071E3] hover:bg-[#0077ED] text-white font-semibold text-[14px] inline-flex items-center gap-1.5 transition cursor-pointer shrink-0"
                >
                  <Send className="w-4 h-4" />
                  <span className="hidden sm:inline">{isNe ? 'सोध्नुहोस्' : 'Ask'}</span>
                </button>
              </form>
            </div>
          </div>

          {/* Right Column: Direct WhatsApp Booking Card + Visual Tour Card (4 cols) */}
          <div className="lg:col-span-4 space-y-4">
            <GlassCard className="p-5 space-y-4 border-[#25D366]/25" data-testid="ask-whatsapp-card">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-[#25D366]/15 text-[#128C43] dark:text-[#30D158] flex items-center justify-center shrink-0">
                  <MessageCircle className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#128C43] dark:text-[#30D158]">
                    {isNe ? 'सीधा स्टुडियो सम्पर्क' : 'Direct Studio Booking'}
                  </p>
                  <h2 className="text-[18px] font-bold tracking-[-0.02em]">
                    WhatsApp {WHATSAPP_NUMBER}
                  </h2>
                </div>
              </div>

              <p className="text-[13px] text-[#6E6E73] dark:text-[#98989D] leading-relaxed">
                {isNe
                  ? 'आफ्नो विवाहको मिति र पाहुना संख्या पठाउनुहोस्। हामी केही मिनेटमै तपाईंको निजी QR र एल्बम योजना तयार गरिदिन्छौं।'
                  : 'Share your wedding date and guest count with our team. We set up your custom QR cards, private studio gallery, and live wall in minutes.'}
              </p>

              <div className="space-y-2">
                {quickWhatsAppPresets.map((preset, idx) => (
                  <a
                    key={idx}
                    href={getWhatsAppUrl(preset.text, lang)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] dark:bg-[#2C2C2E] hover:bg-[#25D366]/12 text-[13px] font-medium text-[#1D1D1F] dark:text-[#F5F5F7] flex items-center justify-between gap-2 transition no-underline"
                  >
                    <span>{preset.label}</span>
                    <ChevronRight className="w-4 h-4 text-[#25D366] shrink-0" />
                  </a>
                ))}
              </div>

              <a
                href={getWhatsAppUrl(undefined, lang)}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="ask-whatsapp-primary-btn"
                className="min-h-[46px] w-full px-4 rounded-[14px] bg-[#25D366] hover:bg-[#1FB858] text-white font-semibold text-[14px] flex items-center justify-center gap-2 shadow-[0_2px_8px_rgba(37,211,102,0.3)] transition no-underline"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{isNe ? `ह्वाट्सएपमा बुक गर्नुहोस् (${WHATSAPP_NUMBER})` : `Book on WhatsApp · ${WHATSAPP_NUMBER}`}</span>
              </a>
            </GlassCard>

            <GlassCard className="p-5 space-y-3">
              <div className="flex items-center gap-2 text-[#0071E3] dark:text-[#2997FF]">
                <CalendarHeart className="w-4 h-4" />
                <span className="text-[12px] font-semibold uppercase tracking-[0.05em]">
                  {isNe ? '४० सेकेन्डमा हेर्नुहोस्' : '40-Second Visual Tour'}
                </span>
              </div>
              <p className="text-[14px] font-semibold leading-snug">
                {isNe
                  ? 'आवाजसहितको भिजुअल डेमोमा WedCam कसरी चल्छ हेर्नुहोस्।'
                  : 'See the entire QR-to-Projector experience with English & Nepali voiceover.'}
              </p>
              <Link
                to="/why"
                className="min-h-[40px] w-full px-4 rounded-xl bg-[#1D1D1F] dark:bg-white text-white dark:text-[#1D1D1F] text-[13px] font-semibold flex items-center justify-center gap-1.5 transition hover:opacity-90 no-underline"
              >
                <PlayCircle className="w-4 h-4" />
                <span>{isNe ? 'किन WedCam? हेर्नुहोस्' : 'Explore Why WedCam'}</span>
              </Link>
            </GlassCard>
          </div>
        </div>
      </main>

      {/* Discreet Footer (Admin stays strictly in footer) */}
      <footer className="py-6 px-4 text-center text-[11px] text-[#86868B] border-t border-black/[0.05] dark:border-white/[0.07]">
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link to="/" className="hover:text-[#1D1D1F] dark:hover:text-white transition no-underline">
            Home
          </Link>
          <span>•</span>
          <Link to="/why" className="hover:text-[#1D1D1F] dark:hover:text-white transition no-underline">
            Why WedCam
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
    </div>
  );
};
