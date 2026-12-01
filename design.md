# CobWebZ Design System

## Direction
Dark-Only **Obsidian & Burnt Ember** Studio Aesthetic combining Swiss poster typography, frosted obsidian glassmorphism, **PLUME** molten-ember GPU fluid dynamics, and **Lenis + GSAP ScrollTrigger** motion choreography: void `#080808` canvas alternating into warm charred `#0D0A08` bands, elevated dark surfaces (`#141110` / `#1B1614` / `#241D1A`), pure `#FFFFFF` typography, high-contrast burnt-orange CTAs (`#D44A14 -> #F0682F`), and luminous warm apricot accents (`#F48C56`).

## Architecture & Assets
- **Production Stack**: Static vanilla HTML (`index.html`, `work.html`, `404.html`, `work/*.html`), modular CSS (`variables.css`, `style.css`), and vanilla JavaScript (`script.js`, `plume-fluid.js`, `originkit.js`, `lenis.min.js`, `lab.js`, `estimate-pdf.js`) deployed with strict Content Security Policy (`sha256-/x7W7R75k8Roq0WaVRQX9blP4OufE5xbAdzklGxsgpw=` inline bootstrap hash).
- **Dark-Only Enforcement**: Single `:root, [data-theme="dark"]` token tree (`color-scheme: dark`); no light theme rules or theme toggle UI remain on any page.
- **Self-Hosted Webfonts (`fonts/`, `font-src 'self'`)**: Variable `.woff2` files for `Plus Jakarta Sans` (`200..800`), `Geist` (`300..700`), and `Geist Mono` (`400..500`).
- **Standalone React/TSX Component Reference**: `components/ui/reveal-text.tsx` provides the Framer Motion `RevealText` and `RevealTextDemo` component for future React/Next.js + Tailwind/shadcn adoption.

## Color Tokens (`variables.css`)
- **Canvas & Surfaces**:
  - Primary canvas: `#080808` (`--color-canvas`) layered with multi-stop obsidian-to-ember document radials + vertical warm sweep (`#080808 -> #100A07 -> #0A0807 -> #140B07 -> #1A0D08`), continuously moving GPU-composited `.hero-field__wash` ember mesh (`cwz-bg-drift`, `14s`, disabled under `prefers-reduced-motion: reduce`), and translucent alternating section washes (`main > section:not(.hero):not(.contact)`)
  - Alternating section band: `#0D0A08` (`--color-band`)
  - Card / Panel surface: `#141110` (`--color-surface`)
  - Elevated panel: `#1B1614` (`--color-surface-elevated`)
  - Soft control / input surface: `#241D1A` (`--color-surface-soft`)
  - Featured Bento surface (`03`): `#1B100B` (`--color-invert-bg`) with ember bottom glow (`rgba(232, 93, 37, 0.28)`)
  - Watermark tint: `#2A160E` (`--color-word`)
- **Typography & Ink Hierarchy**:
  - Primary ink: `#FFFFFF` (`--color-ink`, `--color-invert-ink`)
  - Ink contrast fill text: `#080808` (`--color-on-ink`), orange fill text: `#FFFFFF` (`--color-on-accent`)
  - Body / Nav / Subtle / Muted: `#C4BDB8` (`--color-body`), `#DCD6D2` (`--color-nav`), `#9E948E` (`--color-subtle`), `#8A807A` (`--color-muted`)
- **Burnt Ember Accent System**:
  - Core accent: `#E85D25` (`--color-accent`, `--color-primary`, `--color-gold`)
  - High-contrast button surface: `#D44A14` (`--color-accent-btn`, `#F0682F -> #D44A14` gradient with `#FFFFFF` label)
  - Warm highlight glint: `#F48C56` (`--color-accent-light`, `--color-gold-light`)
  - Deep underglow: `#9E330C` (`--color-accent-deep`, `--color-primary-deep`)
  - Ambient glows: `rgba(232, 93, 37, 0.08)` (`--hero-glow`), `rgba(232, 93, 37, 0.16)` (`--gold-glow`)
- **Borders, Shadows & Semantic Tones**:
  - Hairlines: `rgba(255, 255, 255, 0.12)` (`--color-line`), `rgba(232, 93, 37, 0.34)` (`--color-line-strong`)
  - Shadows: `--shadow-card`, `--shadow-soft`, `--shadow-soft-hover`, `--shadow-pill`, `--shadow-button`
  - Semantics: `--color-save: #F48C56`, `--color-good: #F48C56`, `--color-danger: #9A908A`

## Typography Scale & Rules
- **Display (`--font-display`, `Plus Jakarta Sans`)**:
  - Ultra-tight tracking (`-0.036em` to `-0.068em`, `--tracking-tight: -0.05em`) mixing `800` ExtraBold display headlines with `300` Light accent phrases.
  - WebKit compatibility: solid `#F48C56` color + warm glow (`text-shadow`) on `.hero__accent` / `.hero__accent .word` instead of `background-clip: text` over `inline-block` split-word spans so words never disappear when animated.
- **UI & Body (`--font-sans`, `Geist`)**: `16px–16.5px` body copy (`1.6–1.65` line-height), `13px–14.5px` controls (`>= 44px` tap targets), and tactile press feedback (`:active { transform: scale(0.97); }`).
- **Technical & Numeric (`--font-mono`, `Geist Mono`)**: Uppercase eyebrow badges, form labels, step indices, prices, and studio facts using `tabular-nums lining-nums`.

## Layout, Sections & Key Components (`style.css`)
- **Container & Spacing**: `--page-max-width: 1220px`, `--header-h: 72px`, desktop/mobile gutters (`min(1220px, 100% - 88px)` / `100% - 36px`), `.section` vertical rhythm `clamp(112px, 13vw, 188px)`.
- **Navigation Pill (`site-header`)**: Scrolled brand pill and compact nav use crisp obsidian surfaces (`rgba(14, 11, 9, 0.96)` / `rgba(16, 12, 10, 0.95)`) without heavy compositor blurs.
- **Obsidian-to-Ember Landing Hero (`#overview`)**:
  - Full-bleed dark `#080808` zenith melting seamlessly into `#about` via mirrored radial ember bloom.
  - Staggered editorial headline (`CobWebZ`, `WE BUILD THE WEB`, `AND KEEP IT RUNNING.` with warm `#F48C56` `.hero__accent`), burnt-orange `.btn--split` + obsidian `.btn--glass` CTAs, and ember vertical `.scroll-cue`.
- **Fluid About Us Manifesto (`#about`)**:
  - Full-width Awwwards typography showcase without competing iconography (no orbital logo medallion).
  - Top `.about__bar` spec strip (`Focus: Design & Engineering`, `Reach: Sri Lanka -> Worldwide`, scroll-drawn ember bottom rule via `--bar-p`), warm ambient ember top blend + fixed radial glow, enlarged `clamp(28px, 4.15vw, 56px)` statement with `300`/`700` contrast, compositor word stagger reveal (`translateY(20px)` + `opacity` over `0.65s cubic-bezier(0.215, 0.61, 0.355, 1)` at `26ms` stagger), and `.about__key` ember phrase highlight (`--key-p`).
- **Selected Work & Pricing Bento (`#work`, `#pricing`)**: `1px` glass perimeter cards (`.price` shares the smoked-ember transparent glass surface with `.estimator`, `.contact__aside`, and `.enquiry`: `border: 1px solid rgba(255, 255, 255, 0.09)`, `border-radius: 26px`, transparent canvas with pointer-tracked `screen` radial glow, `inset 0 1px 0 rgba(255, 255, 255, 0.06)` hairline highlight), `.bento-num` ember badges (`01–03`), burnt-orange `"Read ->"` `.cursor-badge`, clip-path wipe + `scale: 1.15 -> none` screenshot reveal, `800`-weight `.price__amount` figures, and frosted-ember bottom-glow Featured Card `03` (`.price--featured`).
- **Studio Quote Workbench (`#estimate`)**: Framed transparent smoked-glass workbench (`.estimator`, matching the `#contact` form glass surface), recessed obsidian `.est-step` fieldsets (`rgba(10, 9, 9, 0.34)`) with glass step pills (`01`–`06`, ember-lit on hover/focus), translucent neutral option tiles (`.est-choice__body`, `.est-option` at `rgba(255, 255, 255, 0.032)`) that light up `#E85D25` / `#FFB48A` only when selected, silver-thumb smoked toggle tracks (`.est-option__box`), `[data-lenis-prevent]` scrollable itemized drawer, and solid-backed elevated obsidian quote dock (`.estimator__summary`: `#161312 -> #0B0A0A` with `rgba(255, 255, 255, 0.22)` top specular rim and smoked-glass `Reset` button).
- **Ember-Lit Architectural Contact (`#contact`)**: Asymmetric staggered display header (`READY TO` / `BUILD` + `300`-weight `"& Launch your website?"`), smoked-glass `.contact__aside` direct-channel panel + matching smoked-glass `.enquiry` form panel, borderless bottom-hairline underline inputs (`rgba(255, 255, 255, 0.22)` -> `#E85D25` focus glow), dark `<select>` options, and full-width `.btn--submit` capsule button.
- **Horizon Gradient Footer (`.footer`)**: Continuous transparent-top ember horizon gradient (`#F06D32 -> #862909 -> transparent`) melting seamlessly from `#contact` without a dark seam gap, inverted white Spider + CobWebZ mark (`filter: invert(1)`), clean `15px` Geist (`--font-sans`) link columns & tagline (`13.5px` bottom bar), hairline `.footer__bottom`, and container-inset white `.footer__word` (`clamp(44px, 15.2vw, 212px)`, `line-height: 1.02`, `letter-spacing: -0.045em`, `padding: 0.04em 0.04em 0.14em`) to eliminate horizontal and baseline clipping.

## Motion & Performance Architecture (`script.js` + `lenis.min.js` + `plume-fluid.js` + `originkit.js`)
- **Tokens (`variables.css`)**: `--dur-fast: 180ms`, `--dur-base: 380ms`, `--dur-slow: 720ms`; `--ease-out: cubic-bezier(0.22, 1, 0.36, 1)`, `--ease-inout: cubic-bezier(0.65, 0, 0.35, 1)`, `--ease-snap: cubic-bezier(0.2, 0.8, 0.2, 1)`, `--ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1)`.
- **Lenis v1.3.30 (`lenis.min.js`)**: Smooth wheel inertia (`lerp: 0.085`), native touch scroll passthrough, header-offset anchor glide, global top `2px` ember progress thread (`body::after`, `@property --scroll-p` non-inherited), and synchronized `gsap.ticker`.
- **PLUME Thermal Fluid (`plume-fluid.js`)**: Lightweight WebGL Navier–Stokes solver (`128px` sim / `384px` dye, `curl 44`, `12` Jacobi pressure steps, `dpr: 1`) with shader-feathered premultiplied alpha transparency behind `#overview`, supporting pointer drag and 6-spoke click/tap shockwaves while pausing automatically off-screen via `IntersectionObserver`.
- **Compositor-First Motion (`script.js`, `style.css`, `originkit.js`)**:
  - Hero parallax fade-out on exit (`hero__inner` + `.scroll-cue`), `once: true` ScrollTrigger reveals (`transform` + `opacity` only, no multi-word Gaussian `filter: blur(...)`, no `backdrop-filter` blur readbacks over WebGL/scrolling containers, and no continuous CSS FAQ sheen/spin loops).
  - Non-inherited `@property --seam-p` section dividers triggering cleanly once on entry (`transform: scaleX(...)` + `opacity`, excluding `#about` so hero-to-about ember blends seamlessly), `.is-section-active` focus state, pinned SVG timeline (`#process`), chapter index (`#studio`), pure-translation tech marquees (`#stack`), and `sticky` `.estimator__summary` preservation inside `#pricing`.
  - **Interactive Primitives & View Transitions**: `[data-scramble]`, `[data-tilt]`, `[data-dot-tabs]`, `window.CobwebzKit.roll`, `.has-spotlight` radial CSS variable hover glow, directional `scaleX` link underlines, `.work-card__scroll` hover scale, and `@view-transition { navigation: auto; }`.
- **Accessibility**: `@media (prefers-reduced-motion: reduce)` and `gsap.matchMedia()` disable WebGL, Lenis, marquees, and scroll triggers while keeping all content readable at `opacity: 1`.

