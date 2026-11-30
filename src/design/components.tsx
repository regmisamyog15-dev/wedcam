import React from 'react';
import { useI18n } from '../lib/i18n';

export const GlassBar: React.FC<
  React.HTMLAttributes<HTMLDivElement> & { children: React.ReactNode; className?: string }
> = ({ children, className = '', ...props }) => (
  <div
    className={`backdrop-blur-xl bg-white/75 dark:bg-neutral-900/75 border-b border-black/8 dark:border-white/10 ${className}`}
    {...props}
  >
    {children}
  </div>
);

export const GlassCard: React.FC<
  React.HTMLAttributes<HTMLDivElement> & { children: React.ReactNode; className?: string }
> = ({ children, className = '', ...props }) => (
  <div
    className={`rounded-[20px] backdrop-blur-xl bg-white/85 dark:bg-neutral-900/85 border border-black/8 dark:border-white/10 shadow-sm p-5 ${className}`}
    {...props}
  >
    {children}
  </div>
);

export const PrimaryButton: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'danger' }
> = ({ children, className = '', variant = 'primary', ...props }) => {
  const base =
    'min-h-[48px] px-5 py-3 rounded-2xl font-medium text-[16px] transition-all active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer select-none';
  const variants = {
    primary: 'bg-[#C97A63] hover:bg-[#B56650] text-white shadow-sm',
    secondary:
      'bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-900 dark:text-neutral-100 border border-black/8 dark:border-white/10',
    danger: 'bg-red-600 hover:bg-red-700 text-white'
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
      className={`min-h-[44px] px-3.5 py-1.5 rounded-full text-sm font-medium bg-black/5 dark:bg-white/10 text-neutral-800 dark:text-neutral-200 hover:bg-black/10 dark:hover:bg-white/20 transition cursor-pointer ${className}`}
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
    empty: 'bg-neutral-50 dark:bg-neutral-900/60 border-black/8 dark:border-white/10',
    loading: 'bg-neutral-50 dark:bg-neutral-900/60 border-black/8 dark:border-white/10 animate-pulse',
    error: 'bg-red-50/90 dark:bg-red-950/40 border-red-300 dark:border-red-800 text-red-900 dark:text-red-200',
    offline: 'bg-amber-50/90 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200'
  };
  return (
    <div className={`rounded-[20px] border p-6 text-center my-4 ${styles[type]}`}>
      <p className="text-base font-semibold">{title}</p>
      {subtitle && <p className="text-sm opacity-80 mt-1">{subtitle}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
};
