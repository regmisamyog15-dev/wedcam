import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Sparkles, MessageCircle, PlayCircle, MapPin, Download } from 'lucide-react';
import { LanguageToggle } from '../design/components';
import { useI18n } from '../lib/i18n';
import { WHATSAPP_NUMBER, getWhatsAppUrl } from '../lib/conciergeData';
import { usePwaInstall, openIosShareSheet } from '../lib/pwaInstall';
import { AddToHomePopup } from './AddToHomePopup';

export const SiteNavbar: React.FC = () => {
  const { lang } = useI18n();
  const location = useLocation();
  const isNe = lang === 'ne';
  const { canOneClickInstall, isInstalled, triggerInstall } = usePwaInstall();
  const [showSafariInstallPopup, setShowSafariInstallPopup] = useState(false);

  const handleInstallClick = async () => {
    if (canOneClickInstall) {
      const outcome = await triggerInstall();
      if (outcome !== 'unavailable') return;
    }
    openIosShareSheet();
    setShowSafariInstallPopup(true);
  };

  const isWhy = location.pathname === '/why';
  const isVenues =
    location.pathname.startsWith('/party-palace') ||
    location.pathname.startsWith('/wedding-venues') ||
    location.pathname.startsWith('/wedding-photographers');
  const isAsk = location.pathname === '/ask';
  const waHref = getWhatsAppUrl(undefined, lang);

  return (
    <>
      <header
        className="apple-glass-nav bg-[#F5F5F7]/85 dark:bg-[#000000]/80 border-b border-black/[0.07] dark:border-white/[0.09] sticky top-0 z-30"
        data-testid="site-navbar"
      >
      <div className="max-w-5xl mx-auto px-3.5 sm:px-6 py-2 sm:py-2.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-y-2 gap-x-2">
        {/* Brand Logo */}
        <Link
          to="/"
          data-testid="nav-brand-link"
          className="order-1 flex items-center gap-1.5 sm:gap-2 shrink-0 no-underline text-[#1D1D1F] dark:text-[#F5F5F7] group"
        >
          <img
            src="/icons/icon-192.png?v=2"
            alt="WEDCAM BETA"
            className="w-7 h-7 rounded-[8px] shadow-2xs transition-transform group-hover:scale-[1.03] shrink-0"
          />
          <span className="font-bold text-[14px] sm:text-[16px] tracking-[-0.02em] whitespace-nowrap">
            WedCam
          </span>
          <span className="px-1.5 py-0.5 rounded-md bg-[#C97A63]/15 text-[#A55841] dark:text-[#E89B84] text-[9.5px] font-bold tracking-[0.06em] uppercase leading-none">
            BETA
          </span>
        </Link>

        {/* Right Actions: Add to Home Screen (works on Chrome 1-click & Safari!) + WhatsApp + Language Toggle */}
        <div className="order-2 sm:order-3 flex items-center gap-1 sm:gap-2 shrink-0">
          {!isInstalled && (
            <button
              type="button"
              onClick={() => void handleInstallClick()}
              data-testid="nav-install-app-btn"
              className="min-h-[30px] sm:min-h-[34px] px-2 sm:px-3 rounded-full bg-[#1D1D1F] dark:bg-white text-white dark:text-[#1D1D1F] text-[11px] sm:text-[12.5px] font-semibold inline-flex items-center gap-1 shadow-2xs transition active:scale-[0.98] cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
              <span className="sm:hidden">{isNe ? 'राख्नु' : 'App'}</span>
              <span className="hidden sm:inline">{isNe ? 'होममा राख्नुहोस्' : 'Add App'}</span>
            </button>
          )}
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="nav-whatsapp-link"
            className="min-h-[30px] sm:min-h-[34px] px-2 sm:px-3.5 rounded-full bg-[#25D366] hover:bg-[#1FB858] text-white text-[11px] sm:text-[13px] font-semibold inline-flex items-center gap-1 sm:gap-1.5 shadow-[0_1px_3px_rgba(37,211,102,0.35)] transition active:scale-[0.98] no-underline whitespace-nowrap"
          >
            <MessageCircle className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-white/20 shrink-0" />
            <span>{WHATSAPP_NUMBER}</span>
          </a>
          <LanguageToggle />
        </div>

        {/* Single Responsive Nav Strip (inline center on desktop, sleek centered row on mobile) */}
        <nav
          aria-label="Primary navigation"
          className="order-3 sm:order-2 w-full sm:w-auto flex items-center justify-center gap-1 sm:gap-1.5 pt-1.5 sm:pt-0 border-t border-black/[0.05] dark:border-white/[0.07] sm:border-t-0"
        >
          <Link
            to="/why"
            data-testid="nav-why-link"
            className={`min-h-[32px] sm:min-h-[34px] px-3 sm:px-3.5 rounded-full text-[12px] sm:text-[13px] font-semibold inline-flex items-center gap-1.5 no-underline transition whitespace-nowrap ${
              isWhy
                ? 'bg-[#1D1D1F] dark:bg-white text-white dark:text-[#1D1D1F]'
                : 'bg-black/[0.04] sm:bg-transparent dark:bg-white/[0.08] sm:dark:bg-transparent text-[#424245] dark:text-[#D1D1D6] hover:bg-black/[0.06] dark:hover:bg-white/[0.1]'
            }`}
          >
            <PlayCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{isNe ? 'किन WedCam?' : 'Why WedCam'}</span>
          </Link>
          <Link
            to="/party-palace-near-me"
            data-testid="nav-venues-link"
            className={`min-h-[32px] sm:min-h-[34px] px-3 sm:px-3.5 rounded-full text-[12px] sm:text-[13px] font-semibold inline-flex items-center gap-1.5 no-underline transition whitespace-nowrap ${
              isVenues
                ? 'bg-[#1D1D1F] dark:bg-white text-white dark:text-[#1D1D1F]'
                : 'bg-black/[0.04] sm:bg-transparent dark:bg-white/[0.08] sm:dark:bg-transparent text-[#424245] dark:text-[#D1D1D6] hover:bg-black/[0.06] dark:hover:bg-white/[0.1]'
            }`}
          >
            <MapPin className="w-3.5 h-3.5 shrink-0" />
            <span>{isNe ? 'पार्टी प्यालेस' : 'Venues'}</span>
          </Link>
          <Link
            to="/ask"
            data-testid="nav-ask-link"
            className={`min-h-[32px] sm:min-h-[34px] px-3 sm:px-3.5 rounded-full text-[12px] sm:text-[13px] font-semibold inline-flex items-center gap-1.5 no-underline transition whitespace-nowrap ${
              isAsk
                ? 'bg-[#1D1D1F] dark:bg-white text-white dark:text-[#1D1D1F]'
                : 'bg-black/[0.04] sm:bg-transparent dark:bg-white/[0.08] sm:dark:bg-transparent text-[#424245] dark:text-[#D1D1D6] hover:bg-black/[0.06] dark:hover:bg-white/[0.1]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>{isNe ? 'AI सोध्नुहोस्' : 'Ask AI'}</span>
          </Link>
        </nav>
      </div>
      </header>
      {showSafariInstallPopup && (
        <AddToHomePopup
          coupleNames="WEDCAM BETA"
          fullScreenBackdrop
          onClose={() => setShowSafariInstallPopup(false)}
        />
      )}
    </>
  );
};
