---
version: 1.0
name: GuestCam-Nepal-Design-System
base: Airbnb-design-analysis
description: A warm, photography-first celebratory consumer web system for GuestCam Nepal, adapted from Airbnb's generous marketplace aesthetic and paired with Kululu-inspired event-camera storytelling. Anchored on a pure white canvas (#FFFFFF), deep ink (#222222), warm soft surfaces (#F7F7F7), and Rausch (#FF385C / #E00B41) as the single high-voltage brand accent. Trusts real wedding and celebration photography, generous whitespace, soft rounded cards (14px/20px), pill controls (9999px), and scannable mobile-first layouts over heavy typography or dense text walls.

colors:
  primary: "#ff385c"
  primary-active: "#e00b41"
  primary-disabled: "#ffd1da"
  primary-soft: "#fff0f3"
  primary-error-text: "#c13515"
  primary-error-text-hover: "#b32505"
  celebration-gold: "#d97706"
  ink: "#222222"
  body: "#3f3f3f"
  muted: "#6a6a6a"
  muted-soft: "#929292"
  hairline: "#dddddd"
  hairline-soft: "#ebebeb"
  border-strong: "#c1c1c1"
  canvas: "#ffffff"
  surface-soft: "#f7f7f7"
  surface-card: "#ffffff"
  surface-strong: "#f2f2f2"
  on-primary: "#ffffff"
  on-dark: "#ffffff"
  scrim: "#000000"
  dark-canvas: "#121214"
  dark-surface-soft: "#1b1b1f"
  dark-surface-card: "#1f1f24"
  dark-surface-strong: "#27272e"
  dark-ink: "#f7f7f8"
  dark-body: "#d4d4d8"
  dark-muted: "#a1a1aa"
  dark-hairline: "#2e2e36"

typography:
  display-hero:
    fontFamily: "'Plus Jakarta Sans', 'Montserrat', -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "clamp(2rem, 4.2vw, 3.25rem)"
    fontWeight: 700
    lineHeight: 1.12
    letterSpacing: -0.03em
  display-xl:
    fontFamily: "'Plus Jakarta Sans', 'Montserrat', -apple-system, sans-serif"
    fontSize: "clamp(1.625rem, 3vw, 2.25rem)"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: -0.025em
  display-lg:
    fontFamily: "'Plus Jakarta Sans', 'Montserrat', -apple-system, sans-serif"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: -0.02em
  display-md:
    fontFamily: "'Plus Jakarta Sans', 'Montserrat', -apple-system, sans-serif"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: -0.015em
  title-md:
    fontFamily: "'Plus Jakarta Sans', -apple-system, sans-serif"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: 0
  title-sm:
    fontFamily: "'Plus Jakarta Sans', -apple-system, sans-serif"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: 0
  body-lg:
    fontFamily: "'Plus Jakarta Sans', -apple-system, sans-serif"
    fontSize: 17px
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: 0
  body-md:
    fontFamily: "'Plus Jakarta Sans', -apple-system, sans-serif"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: 0
  body-sm:
    fontFamily: "'Plus Jakarta Sans', -apple-system, sans-serif"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.45
    letterSpacing: 0
  caption:
    fontFamily: "'Plus Jakarta Sans', -apple-system, sans-serif"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: 0
  badge:
    fontFamily: "'Plus Jakarta Sans', -apple-system, sans-serif"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: 0.01em
  button-md:
    fontFamily: "'Plus Jakarta Sans', -apple-system, sans-serif"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: 0
  button-sm:
    fontFamily: "'Plus Jakarta Sans', -apple-system, sans-serif"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: 0
  nav-link:
    fontFamily: "'Plus Jakarta Sans', -apple-system, sans-serif"
    fontSize: 15px
    fontWeight: 500
    lineHeight: 1.25
    letterSpacing: 0

rounded:
  none: 0px
  xs: 6px
  sm: 10px
  md: 14px
  lg: 20px
  xl: 28px
  full: 9999px

spacing:
  xxs: 2px
  xs: 4px
  sm: 8px
  md: 12px
  base: 16px
  lg: 24px
  xl: 32px
  xxl: 48px
  section: 64px

elevation:
  flat: "none"
  card-float: "0 0 0 1px rgba(0, 0, 0, 0.02), 0 2px 6px rgba(0, 0, 0, 0.04), 0 4px 12px rgba(0, 0, 0, 0.08)"
  card-hover: "0 0 0 1px rgba(0, 0, 0, 0.04), 0 6px 18px rgba(0, 0, 0, 0.09)"
---

# GuestCam Nepal — Official Design System (`DESIGN.md`)

## 1. Philosophy & Visual Identity

GuestCam Nepal combines **Airbnb's warm, photography-first marketplace clarity** with **Kululu's joyful, celebratory event-camera storytelling**.

- **Pure White Canvas (`#FFFFFF`)**: Photography and candid Nepali wedding moments are the heroes. Surfaces stay bright, clean, and uncluttered.
- **Single Brand Voltage — Rausch (`#FF385C` / active `#E00B41`)**: Carried exclusively by primary CTAs ("Try Live Camera", "Book on Instagram"), active filter states, live indicator dots, and the featured plan highlight. Never dilute with competing neon accents.
- **Warm Soft Surfaces (`#F7F7F7` / `#F2F2F2`)**: Used for alternating bands, comparison containers, studio product frames, and subtle pill chips without heavy borders.
- **Crisp Ink Hierarchy (`#222222` / `#3F3F3F` / `#6A6A6A`)**: Never pure `#000000` for body text. Short, punchy headlines and 1-line captions replace walls of text.
- **Soft Geometry**: Cards clip at `14px` (`--radius-md`) or `20px` (`--radius-lg`); buttons, occasion tags, and floating photo pills use `9999px` (`--radius-full`).
- **Dark Mode Support (`[data-theme="dark"]`)**: Clean charcoal surfaces (`#121214` canvas, `#1B1B1F` soft surface, `#1F1F24` card) while keeping Rausch `#FF385C` vibrant and photography full-bleed.

---

## 2. Color Tokens

| Role | Light Mode | Dark Mode | Usage |
|---|---|---|---|
| Canvas | `#FFFFFF` | `#121214` | Primary page background |
| Surface Soft | `#F7F7F7` | `#1B1B1F` | Alternating sections, studio cards, pill strips |
| Surface Strong | `#F2F2F2` | `#27272E` | Icon buttons, secondary hover fills |
| Primary (Rausch) | `#FF385C` | `#FF385C` | Primary CTAs, active tabs, featured pricing badge |
| Primary Active | `#E00B41` | `#E00B41` | CTA hover & pressed state |
| Primary Soft | `#FFF0F3` | `rgba(255, 56, 92, 0.16)` | Subtle highlight pills & check icons |
| Ink | `#222222` | `#F7F7F8` | Headlines, card titles, primary nav links |
| Body | `#3F3F3F` | `#D4D4D8` | Running copy, FAQ answers |
| Muted | `#6A6A6A` | `#A1A1AA` | Subtitles, metadata, inactive nav links |
| Hairline | `#DDDDDD` | `#2E2E36` | 1px card borders, sticky header divider, footer splitters |

---

## 3. Typography

- **Primary Font**: `Plus Jakarta Sans` (weights 400, 500, 600, 700) paired with `Montserrat` for geometric brand numerals and Nepali Devanagari system fallback (`Noto Sans Devanagari`, system-ui).
- **Modest Display Weights**: Headlines use weight `600–700` with tight negative tracking (`-0.02em` to `-0.03em`). Photography and spacing carry visual weight instead of oversized heavy banners.
- **Scannable Copy Rule**: Maximum 1–2 short lines per card caption, 3–6 words per pill, concise 1-sentence hero subhead.

---

## 4. Layout, Spacing & Elevation

- **Max Container Width**: `1200px` centered with `20px` mobile / `32px` desktop horizontal padding.
- **Section Rhythm**: `64px` vertical padding on desktop, tightening cleanly to `40px` on mobile (`<= 640px`) for an app-like pace.
- **Elevation Discipline**: Flat by default (`1px solid #DDDDDD` hairline or `#F7F7F7` surface separation). Reserve the single Airbnb float shadow (`0 2px 6px rgba(0,0,0,0.04), 0 4px 12px rgba(0,0,0,0.08)`) for floating photo tags, sticky headers on scroll, featured pricing card, and hovered interactive cards.
- **Zero Horizontal Overflow**: Always apply `overflow-x: clip` on `html, body` and keep horizontal occasion/card strips self-contained with `-webkit-overflow-scrolling: touch`.

---

## 5. Core Components

- **Sticky Multi-Page Header (`68px–76px`)**: Brand wordmark left, clean page links center (`Home`, `Why Us`, `Features`, `Moments`, `Pricing`, `FAQ`), utility cluster right (`EN / नेपाली`, theme toggle, pill `Try Camera` CTA). On mobile (`<= 768px`), collapses to brand + `EN / नेपाली` + hamburger menu drawer.
- **Photography-First Cards (`14px` / `20px` radius)**: Full-bleed rounded media (`object-fit: cover`), optional floating white pill badge (`9999px` with soft shadow), crisp title + 1-line subtitle underneath.
- **Kululu-Style Floating Celebration Pills**: Frosted/white rounded pills (`📸 Candid Photos`, `🎉 Celebrations`, `❤️ Love`, `💌 Blessings`) anchored cleanly around hero/feature visuals.
- **Pricing Cards**: 3-column desktop grid; on mobile (`<= 640px`), the featured **Wedding Pair Pack (NPR 4,999)** renders first with a Rausch `Most Popular` pill and `1.5px solid #FF385C` border.
- **Pill Buttons**: Primary Rausch (`#FF385C`, hover `#E00B41`, white text, `48px` touch height) and Secondary White (`#FFFFFF`, `1px solid #222222` or `#DDDDDD`, `#222222` text).

---

## 6. Photography & Media Standards

All editorial visuals live in `public/media/` as web-optimized `.jpg` files (`max-width: 1400px`, JPEG quality ~82) for instant loading on Nepali 4G/mobile networks:

| Filename | Role | Visual Direction |
|---|---|---|
| `nepal-wedding-hero-qr.jpg` | Homepage hero visual | Sunlit candid Nepali wedding guests in vibrant red/gold sari & daura suruwal scanning an elegant tabletop QR card under fairy lights |
| `nepal-couple-candids.jpg` | Why Us editorial split | Golden-hour Nepali bride & groom with marigold garlands laughing while friends snap candid moments on phones |
| `photobooth-strip-preview.jpg` | Features — Photo Booth | Clean minimal studio visual of a 4-frame vertical wedding photo strip with white film borders on `#F7F7F7` surface |
| `live-projector-wall.jpg` | Features — Live Projector Wall | Warm Nepali wedding banquet hall with a glowing projector screen displaying a live grid of candid guest photos |

---

## 7. Mobile-First Guardrails (`390×844`)

- Minimum `44px × 44px` tap targets on all nav controls, language toggles, filter pills, and CTAs.
- Compact above-the-fold hero: headline + 1-sentence value prop + dual CTA + hero photo visible without heavy vertical bloat.
- Horizontal scrollable chips for occasion strips and gallery filters.
- Persistent language preference (`EN` / `नेपाली`) synced across all pages via `localStorage`.
