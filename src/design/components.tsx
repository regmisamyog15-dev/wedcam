import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { useI18n } from '../lib/i18n';

export const GlassBar: React.FC<
  React.HTMLAttributes<HTMLDivElement> & { children: React.ReactNode; className?: string }
> = ({ children, className = '', ...props }) => (
  <header
    className={`apple-glass-nav bg-[#F5F5F7]/80 dark:bg-[#000000]/75 border-b border-black/[0.07] dark:border-white/[0.09] ${className}`}
    {...props}
  >
    {children}
  </header>
);

export const GlassCard: React.FC<
  React.HTMLAttributes<HTMLDivElement> & { children: React.ReactNode; className?: string }
> = ({ children, className = '', ...props }) => (
  <div
    className={`apple-surface-card rounded-[22px] bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.09] p-5 ${className}`}
    {...props}
  >
    {children}
  </div>
);

export const AppleSwitch: React.FC<{
  checked: boolean;
  onChange: (next: boolean) => void;
  label?: string;
  description?: string;
}> = ({ checked, onChange, label, description }) => (
  <label className="flex items-center justify-between gap-4 py-2.5 cursor-pointer select-none">
    <div className="space-y-0.5">
      {label && <span className="block text-[15px] font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">{label}</span>}
      {description && <span className="block text-[12px] text-[#86868B]">{description}</span>}
    </div>
    <div className="relative inline-flex items-center shrink-0">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="sr-only peer"
      />
      <div className="w-[51px] h-[31px] rounded-full bg-[#E5E5EA] dark:bg-[#39393D] peer-checked:bg-[#34C759] transition-colors duration-200" />
      <div className="absolute left-[2px] top-[2px] w-[27px] h-[27px] rounded-full bg-white shadow-[0_2px_6px_rgba(0,0,0,0.22)] transition-transform duration-200 peer-checked:translate-x-[20px]" />
    </div>
  </label>
);

export const AppleBackButton: React.FC<{
  to?: string;
  label?: string;
  onClick?: () => void;
  className?: string;
  dark?: boolean;
}> = ({ to = '/', label = 'Home', onClick, className = '', dark = false }) => {
  const colorClass = dark
    ? 'text-white/95 hover:text-white bg-white/15 backdrop-blur-md px-3 py-1.5 rounded-full text-[14px]'
    : 'text-[#0071E3] dark:text-[#2997FF] hover:opacity-75 -ml-1.5 px-1.5 py-1 text-[16px]';
  const content = (
    <span className={`inline-flex items-center gap-0.5 font-medium transition select-none ${colorClass} ${className}`}>
      <ChevronLeft className="w-5 h-5 -mr-0.5 stroke-[2.25]" />
      <span>{label}</span>
    </span>
  );
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className="min-h-[40px] flex items-center cursor-pointer" data-testid="nav-back-btn">
        {content}
      </button>
    );
  }
  return (
    <Link to={to} className="min-h-[40px] flex items-center no-underline" data-testid="nav-home-link">
      {content}
    </Link>
  );
};

export const PrimaryButton: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'danger' | 'accent' }
> = ({ children, className = '', variant = 'primary', ...props }) => {
  const base =
    'min-h-[48px] px-5 py-2.5 rounded-[14px] font-semibold text-[15px] tracking-[-0.01em] transition-all active:scale-[0.985] disabled:opacity-40 flex items-center justify-center gap-2 cursor-pointer select-none';
  const variants = {
    primary:
      'bg-[#1D1D1F] hover:bg-[#2C2C2E] dark:bg-[#F5F5F7] dark:hover:bg-white text-white dark:text-[#1D1D1F] shadow-[0_1px_2px_rgba(0,0,0,0.12)]',
    accent:
      'bg-[#0071E3] hover:bg-[#0077ED] text-white shadow-[0_1px_3px_rgba(0,113,227,0.3)]',
    secondary:
      'bg-black/[0.05] hover:bg-black/[0.08] dark:bg-white/[0.1] dark:hover:bg-white/[0.15] text-[#1D1D1F] dark:text-[#F5F5F7]',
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
      className={`min-h-[32px] px-3 py-1 rounded-full text-[12px] font-semibold bg-black/[0.06] dark:bg-white/[0.12] text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-black/[0.1] dark:hover:bg-white/[0.18] transition cursor-pointer ${className}`}
    >
      {lang === 'en' ? 'नेपाली' : 'English'}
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
    empty: 'bg-white dark:bg-[#1C1C1E] border-black/[0.06] dark:border-white/[0.08] text-[#86868B]',
    loading: 'bg-white dark:bg-[#1C1C1E] border-black/[0.06] dark:border-white/[0.08] animate-pulse text-[#86868B]',
    error: 'bg-[#FF3B30]/10 border-[#FF3B30]/25 text-[#D70015] dark:text-[#FF453A]',
    offline: 'bg-[#FF9500]/10 border-[#FF9500]/25 text-[#C93400] dark:text-[#FF9F0A]'
  };
  return (
    <div className={`apple-surface-card rounded-[22px] border p-8 text-center my-4 ${styles[type]}`}>
      <p className="text-[16px] font-semibold tracking-[-0.01em] text-[#1D1D1F] dark:text-[#F5F5F7]">{title}</p>
      {subtitle && <p className="text-[14px] text-[#86868B] mt-1">{subtitle}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
};
