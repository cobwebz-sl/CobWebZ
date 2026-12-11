# CobWebZ Design System

## Direction
Minimal Monochrome **Black & White** Editorial System combining alternating pure Dark (`#000000`) and Light (`#FFFFFF` / `#FAFAFA`) sections, strict Monochrome AAA contrast neutrals, an **Ultra-Minimal Monochrome Typographic Hero**, frosted dark glass pricing tiers over oversized display typography, crisp architectural hairlines, and **Lenis + GSAP ScrollTrigger** motion choreography.

## Architecture & Assets
- **Production Stack**: Static vanilla HTML (`index.html`, `work.html`, `404.html`, `work/*.html`), modular CSS (`variables.css`, `style.css`), and vanilla JavaScript (`script.js`, `originkit.js`, `lenis.min.js`, `lab.js`, `estimate-pdf.js`) deployed with strict Content Security Policy.
- **Section Theme Alternation (`variables.css` + `.section--light`)**:
  - **Root Dark Tokens (`#000000` Base)**: Hero (`#overview`), Tech Stack (`#stack`), Process (`#process`), Pricing & Estimator (`#pricing`), Contact (`#contact`), plus dark showcase sections on inner pages.
  - **Light Section Tokens (`.section--light` -> `#FFFFFF` / `#FAFAFA` Base)**: About (`#about`), Selected Work (`#work`), Studio (`#studio`), FAQ (`#faq`), Testimonials (`#testimonials`), Footer (`.footer`), plus white showcase blocks on `work.html` and case study pages.
- **Self-Hosted Webfonts (`fonts/`, `font-src 'self'`)**: Variable `.woff2` files for `Plus Jakarta Sans` (`200..800`), `Geist` (`300..700`), and `Geist Mono` (`400..500`).

## Color Tokens (`variables.css`)
- **Strict Neutral Scale (AAA Monochrome)**:
  - **Light scale**: `#FFFFFF`, `#FAFAFA`, `#F5F5F5`, `#E5E5E5`, `#D4D4D4`, `#A3A3A3`, `#737373`, `#525252`, `#404040`, `#262626`, `#171717`, `#0A0A0A`
  - **Dark scale**: `#000000`, `#0A0A0A`, `#171717`, `#262626`, `#373737`, `#525252`, `#8A8A8A`, `#A3A3A3`, `#D4D4D4`, `#E5E5E5`, `#F5F5F5`, `#FAFAFA`
- **Contrast-Paired Action Tokens**:
  - Dark sections: `#FFFFFF` CTA capsules with `#000000` ink (`--color-accent-btn` / `--color-on-accent`).
  - Light sections (`.section--light`): `#0A0A0A` CTA capsules with `#FFFFFF` ink.
  - Form invalid validation errors: accessible coral-red `#F87171` (dark) / `#B91C1C` (light) with inline field messaging.

## Typography Scale & Rules
- **Display (`--font-display`, `Plus Jakarta Sans`)**:
  - Optical sizing (`font-optical-sizing: auto`), clean Title/Sentence case headings (`font-weight: 700` paired with `300` Light `.accent` grey words), negative display tracking (`-0.04em` to `-0.048em`), balanced wrapping.
- **UI & Body (`--font-sans`, `Geist`)**: `16px–16.5px` body copy (`1.6–1.65` line-height), tight `44px–46px` capsule touch targets, tactile `scale(0.97)` press response.
- **Numeric & Technical (`--font-mono`, `Geist Mono`)**: Tabular lining figures (`font-variant-numeric: tabular-nums lining-nums`) enforced on pricing totals, estimator options, and breakdown rows so numbers align reliably across dynamic state changes.

## Layout & Signature Sections (`style.css`)
- **Floating Monochrome Navigation (`site-header`)**: Transparent over dark `#000000` hero at top; scrolled brand/nav pills adopt dark frosted obsidian capsules (`rgba(10, 10, 10, 0.88)`, `backdrop-filter: blur(18px)`) alongside pure white `#FFFFFF` Explore pill (`#0A0A0A` arrow circle) so navigation stays high contrast over both black and white sections.
- **Minimal Monochrome Hero (`#overview`)**: Pure `#000000` canvas with 70%+ open negative space, subtle pointer-reactive ambient glow (`initHeroAmbient()`), clean location kicker (`Colombo · Sri Lanka`), immediate `opacity: 1` monumental two-line headline (`We build the web / and keep it running.`), concise subhead, single primary white capsule (`Start a project ↗`), quiet hairline `Selected work ↓` link, and centered `1px` scroll cue.
- **Monochrome Manifesto (`#about`)**: Pure `#FFFFFF` canvas with `#737373` resting copy and `#0A0A0A` bold key phrase reveal (`--key-p`).
- **Selected Work Gallery (`#work`)**: Crisp `#FAFAFA` light ground hosting `#FFFFFF` bordered `16:9` showcase cards (`border-color: rgba(10, 10, 10, 0.10)`).
- **Refractive Glass Pricing Showcase (`#pricing`)**:
  - Monumental `Pricing` display backdrop (`clamp(72px, 17vw, 224px)`, vertical chrome gradient `#FFFFFF -> #B8B8B8 -> #3A3A3A`) sitting behind the top frosted lip of three glass tier cards (`z-index: 2`).
  - Dark frosted glass `.price` cards (`backdrop-filter: blur(22px) saturate(135%)` over vertical `rgba(16, 16, 16, 0.42) -> rgba(8, 8, 8, 0.94)` tint + specular upper glass highlight rim) showing prominent top price figures, plan name/note, subtle `1px` hairline rule, circular checkmark items, dark glass CTAs on cards 01–02, and a high-contrast solid `#FFFFFF` CTA pill on featured Card 03 (`.price--featured`).
- **Monochrome Estimator (`#estimate`)**: Dark `#0A0A0A` workbench (`max-width: 1260px`) pairing prominent package prices (`19px–23px` bold display) with balanced horizontal option rows (switch left, title & hint mid, bold `16px–18.5px` right-aligned tabular LKR price badges that invert `#FFFFFF/#000000` when selected), sticky opaque quote summary dock (`#171717 -> #0A0A0A`), and tabular breakdowns.
- **Light FAQ (`#faq`) & Black Contact (`#contact`) -> White Footer (`.footer`)**: Crisp white accordion cards over `#FAFAFA`, stark `#000000` Contact form/channels with white Send button, and clean `#FFFFFF` architectural Footer with un-inverted native black logo mark (`filter: none`) and `#0A0A0A -> #525252` full-bleed bottom wordmark.

## Accessibility & Verification
- **Sticky Stacked Folder Deck (`#process`)**: Pure `#000000` stage built as five solid monochrome rounded index-folder cards (`01 Discovery`, `02 Design`, `03 Development`, `04 Testing & Launch`, `05 Support`). Each card pins behind its protruding `50px` folder tab (`top: calc(var(--header-h) + 20px + var(--i) * 50px)`) while GSAP ScrollTrigger scales earlier solid cards into tapered perspective (`0.90` -> `0.975`) and attenuates peeking tabs (`0.50` -> `0.86`) without text bleed-through before exiting cleanly into white `#studio`.
- **Parallax & Scroll Choreography (`script.js`)**: Multi-plane scrubbed depth on `#overview` exit (`hero__kicker` / `hero__title` / `hero__lead` / `hero__cta-row`), manifesto drift (`#about .about__statement`), differential card column offsets across `#work` and `#pricing` on desktop, `.pricing__backdrop` chrome refraction glide behind frosted glass cards, and scrubbed `.footer__word` horizon emergence — strictly compositor-only (`transform`) and disabled cleanly under `prefers-reduced-motion: reduce`.
- Respects `prefers-reduced-motion: reduce` across ambient hero illumination, Lenis scroll, GSAP parallax & reveals, and CSS micro-transitions.
- Verified in Playwright WebKit across desktop (`1440px`), laptop (`1024px`), tablet (`768px`), and mobile (`390px`) with zero horizontal overflow, console errors, or hidden elements.
