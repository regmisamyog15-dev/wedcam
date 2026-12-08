---
name: react-bits
description: >-
  Curated library of 223+ free animated React components, text animations,
  backgrounds, and micro-interactions from DavidHDev/react-bits (reactbits.dev).
  Use whenever building or enhancing web UIs, landing pages, React apps, or
  interactive sections with polished text effects, hover cards, scroll reveals,
  click sparks, or animated backgrounds.
---

# React Bits (`DavidHDev/react-bits`)

Use this skill whenever building, redesigning, or polishing React apps, landing pages, or static web UIs with smooth, memorable animations, text effects, interactive cards, micro-interactions, or WebGL/CSS backgrounds.

- **Upstream Repository:** `https://github.com/DavidHDev/react-bits`
- **Docs & Live Demos:** `https://reactbits.dev`
- **License:** MIT + Commons Clause

## Core Rule: Fetch Live Source — Never Guess Props

Never invent React Bits component code or prop names from memory. Always pull the exact source via CLI or fetch directly from GitHub `main`:

### 1. CLI Installation (React / Vite / Next.js Projects)

Every component comes in 4 flavors: `<Language>-<Styling>` (`TS-TW`, `TS-CSS`, `JS-TW`, `JS-CSS`).

- **shadcn CLI:**
  ```bash
  npx shadcn@latest add @react-bits/<ComponentName>-<Flavor>
  # Example (TypeScript + Tailwind):
  npx shadcn@latest add @react-bits/SpotlightCard-TS-TW
  npx shadcn@latest add @react-bits/ClickSpark-TS-TW
  npx shadcn@latest add @react-bits/SplitText-TS-TW
  ```
- **jsrepo CLI:**
  ```bash
  npx jsrepo@latest add https://reactbits.dev/r/<ComponentName>-<Flavor>
  ```

### 2. Direct GitHub Source Fetch (Offline / Custom / Non-CLI)

Fetch the exact source from `raw.githubusercontent.com/DavidHDev/react-bits/main/`:
- **TS + Tailwind:** `src/ts-tailwind/<Category>/<ComponentName>/<ComponentName>.tsx`
- **TS + CSS:** `src/ts-default/<Category>/<ComponentName>/<ComponentName>.tsx` (+ `.css`)
- **JS + Tailwind:** `src/tailwind/<Category>/<ComponentName>/<ComponentName>.jsx`
- **JS + CSS:** `src/content/<Category>/<ComponentName>/<ComponentName>.jsx` (+ `.css`)

Where `<Category>` is one of: `TextAnimations`, `Animations`, `Components`, `Micro`, `Backgrounds`.

### 3. Static HTML / CSS / Vanilla JS Porting Guide

For static sites (like `client-site/public/` on GuestCam Nepal) where React isn't mounted:
- Port the exact visual mechanic & spring timing cleanly into vanilla CSS + tiny DOM JS (e.g., `SpotlightCard` pointer CSS vars `--spot-x` / `--spot-y`, `ClickSpark` radial burst particles, `ShinyText` CSS background-clip shimmer, `AnimatedContent` `IntersectionObserver` reveal, `SoftAurora` subtle radial wash, `GlareHover` tilt sheen).
- **Accessibility & Performance Guardrails:**
  - Always guard motion behind `@media (prefers-reduced-motion: reduce)` and `window.matchMedia('(prefers-reduced-motion: reduce)')`.
  - Keep scroll reveals progressive (only hide items after `html.rb-ready` is added by JS, and reveal above-the-fold items immediately so zero elements ever get stuck invisible).
  - Never trigger horizontal overflow (`overflow: hidden` on spotlight cards, zero wide offscreen transforms).

---

## Complete Catalog (223 Components across 5 Categories)

### TextAnimations (33)
`ASCIIText`, `BlurText`, `CircularText`, `CountUp`, `CurvedLoop`, `DecryptedText`, `DepthText`, `EchoText`, `FallingText`, `FoldText`, `FuzzyText`, `GlitchText`, `GradientText`, `MaskedHeading`, `ParticleText`, `RotatingText`, `ScrambledText`, `ScrollFloat`, `ScrollReveal`, `ScrollVelocity`, `ShinyText`, `Shuffle`, `SplitFlapText`, `SplitText`, `StrokeText`, `TechText`, `TextCursor`, `TextLoop`, `TextPressure`, `TextType`, `TrueFocus`, `VariableProximity`, `WarpText`

### Animations (39)
`AnimatedContent`, `BlobCursor`, `ClickSpark`, `Crosshair`, `CrystalizedBall`, `Cubes`, `CursorGrid`, `DitherVeil`, `ElasticMesh`, `ElectricBorder`, `ElectricLogo`, `FadeContent`, `GhostCursor`, `GlareHover`, `GlowCursor`, `GradualBlur`, `HalftoneReveal`, `ImageTrail`, `LaserFlow`, `LogoLoop`, `Magnet`, `MetaBalls`, `MetallicPaint`, `NeonLogo`, `Noise`, `OrbitImages`, `PixelSwap`, `PixelTrail`, `PixelTransition`, `Ribbons`, `RippleDistortion`, `ScrollExpand`, `ShapeBlur`, `SplashCursor`, `StarBorder`, `StickerPeel`, `Strands`, `SwarmCursor`, `TargetCursor`

### Components (48)
`AccordionGallery`, `AnimatedList`, `BorderGlow`, `BounceCards`, `BubbleMenu`, `CardNav`, `CardSwap`, `Carousel`, `ChromaGrid`, `CircularCarousel`, `CircularGallery`, `Counter`, `CurvedInput`, `DecayCard`, `DepthCarousel`, `Dock`, `DomeGallery`, `DriftWall`, `ElasticSlider`, `FlexCarousel`, `FlowingMenu`, `FluidGlass`, `FlyingPosters`, `Folder`, `GlassIcons`, `GlassSurface`, `GooeyNav`, `HoloCard`, `InfiniteMenu`, `InfiniteSpiral`, `Lanyard`, `LineSidebar`, `MagicBento`, `Masonry`, `ModelViewer`, `MorphSlider`, `OptionWheel`, `PillNav`, `PixelCard`, `ProfileCard`, `ReflectiveCard`, `ScrollStack`, `SpecularButton`, `SpotlightCard`, `Stack`, `StaggeredMenu`, `Stepper`, `TiltedCard`

### Micro (35)
`BellToggle`, `BranchedMenu`, `CallChip`, `CodeSlots`, `CometDial`, `DodgeField`, `FlipCard`, `FlyingButton`, `FolderFloat`, `FuseButton`, `GlideSelect`, `HoldButton`, `JellyRadio`, `LatticeLoader`, `PaperCrumple`, `PeekRating`, `PromptBar`, `PulseHeart`, `RefineFrame`, `RubberSegment`, `ScrubField`, `Shredder`, `SlideCommit`, `SlingButton`, `SloshGauge`, `SpringCheck`, `SquishSwitch`, `StatusMark`, `SwipeRow`, `SwipeToast`, `TearTicket`, `ThoughtLine`, `VoicePill`, `WakeSlider`, `WarmTooltip`

### Backgrounds (68)
`AcidSquares`, `AeroShards`, `Antigravity`, `Aurora`, `Balatro`, `Ballpit`, `Beams`, `CRTWarp`, `ColorBends`, `DarkVeil`, `Dither`, `DotField`, `DotGrid`, `EvilEye`, `FaultyTerminal`, `Ferrofluid`, `FloatingLines`, `FluxLines`, `Galaxy`, `GhostFibers`, `GradientASCII`, `GradientBlinds`, `GradientWaves`, `Grainient`, `GridDistortion`, `GridMotion`, `GridScan`, `Heatwave`, `HoloMosaic`, `Hyperspeed`, `Iridescence`, `LetterGlitch`, `LightPillar`, `LightRays`, `LightTunnel`, `Lightfall`, `Lightning`, `LineSpiral`, `LineWaves`, `LiquidChrome`, `LiquidEther`, `MagicRings`, `MagnetLines`, `MicroSlats`, `MoltenMetal`, `NeonGlyphs`, `Orb`, `Particles`, `PatternWaves`, `PixelBlast`, `PixelSnow`, `Plasma`, `PlasmaWave`, `Prism`, `PrismaticBurst`, `Radar`, `RippleGrid`, `Scanner`, `ShapeGrid`, `ShapeWaves`, `SideRays`, `Silk`, `SlicedWaves`, `SoftAurora`, `Threads`, `Topography`, `Waves`, `WebThreads`
