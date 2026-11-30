// Design System Tokens: Apple-like editorial calm with Warm Rose Gold accent (#C97A63)
// Justification: Warm Rose Gold complements South Asian / Nepali wedding palettes (sindoor, marigold, gold jewelry)
// while remaining calm and unobtrusive against neutral ivory/obsidian surfaces so photos remain the hero.

export const DESIGN_TOKENS = {
  colors: {
    accent: '#C97A63',
    accentHover: '#B56650',
    accentSubtle: 'rgba(201, 122, 99, 0.14)',
    success: '#2E9E5B',
    warning: '#D9822B',
    danger: '#D64545'
  },
  radii: {
    card: '20px',
    sheet: '24px',
    pill: '9999px'
  },
  fonts: {
    sans: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "Inter", "Noto Sans Devanagari", sans-serif'
  },
  spring: 'cubic-bezier(0.22, 1, 0.36, 1)'
} as const;
