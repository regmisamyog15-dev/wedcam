import React from 'react';
import { Link } from 'react-router-dom';
import { useI18n } from '../lib/i18n';

export const SiteFooter: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { lang } = useI18n();
  const isNe = lang === 'ne';

  return (
    <footer
      data-testid="site-footer"
      className={`${
        compact ? 'pt-3 pb-1' : 'py-7 px-4 border-t border-black/[0.06] dark:border-white/[0.08]'
      } text-center text-[11px] text-[#86868B] space-y-2.5`}
    >
      {/* SEO Discovery Links */}
      <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5">
        <Link
          to="/party-palace-near-me"
          data-testid="footer-party-palace-link"
          className="hover:text-[#1D1D1F] dark:hover:text-white transition no-underline"
        >
          {isNe ? 'नजिकको पार्टी प्यालेस' : 'Party Palace Near Me'}
        </Link>
        <span aria-hidden="true">•</span>
        <Link
          to="/wedding-venues/chitwan"
          data-testid="footer-chitwan-venues-link"
          className="hover:text-[#1D1D1F] dark:hover:text-white transition no-underline"
        >
          {isNe ? 'चितवन र भरतपुर भेन्यु' : 'Chitwan & Bharatpur Venues'}
        </Link>
        <span aria-hidden="true">•</span>
        <Link
          to="/wedding-photographers"
          data-testid="footer-photographers-link"
          className="hover:text-[#1D1D1F] dark:hover:text-white transition no-underline"
        >
          {isNe ? 'नेपाल वेडिङ फोटोग्राफर' : 'Wedding Photographers Nepal'}
        </Link>
      </div>

      {/* Subtle Utility & Couple Admin Links */}
      <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
        <Link
          to="/couple"
          data-testid="footer-couple-studio-link"
          className="font-semibold text-[#424245] dark:text-[#D1D1D6] hover:text-[#0071E3] dark:hover:text-[#2997FF] transition no-underline"
        >
          {isNe ? 'जोडी एडमिन' : 'Couple Admin'}
        </Link>
        <span aria-hidden="true">•</span>
        <Link
          to="/debug/capabilities"
          className="hover:text-[#1D1D1F] dark:hover:text-white transition no-underline"
        >
          {isNe ? 'डिभाइस जाँच' : 'Device Check'}
        </Link>
      </div>
    </footer>
  );
};
