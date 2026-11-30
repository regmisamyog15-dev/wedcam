import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { useI18n } from '../lib/i18n';

export const GlassBar: React.FC<
  React.HTMLAttributes<HTMLDivElement> & { children: React.ReactNode; className?: string }
> = ({ children, className = '', ...props }) => (
  <div
    className={`backdrop-blur-2xl bg-[#F2F2F7]/85 dark:bg-[#1C1C1E]/85 border-b border-black/[0.06] dark:border-white/[0.08] ${className}`}
    {...props}
  >
    {children}
  </div>
);

export const GlassCard: React.FC<
  React.HTMLAttributes<HTMLDivElement> & { children: React.ReactNode; className?: string }
> = ({ children, className = '', ...props }) => (
  <div
    className={`rounded-[22px] bg-white dark:bg-[#1C1C1E] border border-black/[0.05] dark:border-white/[0.08] shadow-[0_2px_12px_rgba(0,0,0,0.03)] p-5 ${className}`}
    {...props}
  >
    {children}
  </div>
);

export const AppleBackButton: React.FC<{
  to?: string;
  label?: string;
  onClick?: () => void;
  className?: string;
  dark?: boolean;
}> = ({ to = '/', label = 'Home', onClick, className = '', dark = false }) => {
  const colorClass = dark
    ? 'text-white/90 hover:text-white bg-white/15 backdrop-blur-md px-3 py-1.5 rounded-full'
    : 'text-[#C97A63] hover:opacity-75 -ml-1.5 px-1.5 py-1';
  const content = (
    <span className={`inline-flex items-center gap-0.5 text-[16px] font-medium transition select-none ${colorClass} ${className}`}>
      <ChevronLeft className="w-5 h-5 -mr-0.5 stroke-[2.25]" />
      <span>{label}</span>
    </span>
  );
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className="min-h-[44px] flex items-center cursor-pointer" data-testid="nav-back-btn">
        {content}
      </button>
    );
  }
  return (
    <Link to={to} className="min-h-[44px] flex items-center no-underline" data-testid="nav-home-link">
      {content}
    </Link>
  );
};

export const PrimaryButton: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'danger' }
> = ({ children, className = '', variant = 'primary', ...props }) => {
  const base =
    'min-h-[50px] px-5 py-3 rounded-[14px] font-semibold text-[16px] tracking-[-0.01em] transition-all active:scale-[0.98] disabled:opacity-40 flex items-center justify-center gap-2 cursor-pointer select-none';
  const variants = {
    primary: 'bg-[#1C1C1E] hover:bg-[#2C2C2E] dark:bg-white dark:hover:bg-neutral-200 text-white dark:text-[#1C1C1E]',
    secondary:
      'bg-[#E5E5EA]/80 hover:bg-[#E5E5EA] dark:bg-[#2C2C2E] dark:hover:bg-[#3A3A3C] text-[#1C1C1E] dark:text-white',
    danger: 'bg-[#FF3B30] hover:bg-[#D70015] text-white'
  };
  return (
    <button className={`${base} ${variants[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
};

export const LanguageToggle: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { lang, setLang } = useI18n();
  return (
    <button
      type="button"
      onClick={() => setLang(lang === 'en' ? 'ne' : 'en')}
      aria-label="Toggle language"
      className={`min-h-[36px] px-3 py-1 rounded-full text-[13px] font-medium bg-black/[0.06] dark:bg-white/[0.12] text-neutral-800 dark:text-neutral-200 hover:bg-black/[0.1] transition cursor-pointer ${className}`}
    >
      {lang === 'en' ? 'नेपाली' : 'EN'}
    </button>
  );
};

export const StateBanner: React.FC<{
  type: 'empty' | 'loading' | 'error' | 'offline';
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}> = ({ type, title, subtitle, action }) => {
  const styles = {
    empty: 'bg-white dark:bg-[#1C1C1E] border-black/[0.05] dark:border-white/[0.08] text-neutral-600 dark:text-neutral-400',
    loading: 'bg-white dark:bg-[#1C1C1E] border-black/[0.05] dark:border-white/[0.08] animate-pulse text-neutral-500',
    error: 'bg-[#FF3B30]/10 border-[#FF3B30]/25 text-[#D70015] dark:text-[#FF453A]',
    offline: 'bg-[#FF9500]/10 border-[#FF9500]/25 text-[#C93400] dark:text-[#FF9F0A]'
  };
  return (
    <div className={`rounded-[20px] border p-7 text-center my-4 ${styles[type]}`}>
      <p className="text-[16px] font-semibold tracking-[-0.01em]">{title}</p>
      {subtitle && <p className="text-[14px] opacity-80 mt-1">{subtitle}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
};
