/* =========================================================================
   CobWebZ — site behaviour (vanilla JS, no build step)
   ========================================================================= */

/* -------------------------------------------------------------------------
   CONFIGURATION — edit these values before going live.
   Empty values are hidden on the page, so nothing fake is ever shown.
   ------------------------------------------------------------------------- */
const CUBE_CONFIG = {
  availability: 'Available for new projects',

  contact: {
    email: 'cobwebzsl@gmail.com',
    phone: '+94 71 907 0320', // shown as typed; must match the Google Business Profile and the structured data in index.html
    whatsapp: '94719070320', // 071 907 0320, international format, digits only. Enquiries go here.
    // How quickly you reply, finishing the sentence "We reply …", e.g. 'within one working day'.
    // Shown in the contact section once set. Only promise what you can keep.
    responseTime: ''
  },

  /* The founder card in "The minds behind the web". Hidden until a name is set, so nobody is
     invented. photo: a path such as 'assets/founder.webp' (square-ish, about 800px), or leave
     it empty for a monogram. link: a full profile URL (LinkedIn, GitHub…) and its label. */
  founder: {
    name: '',
    role: 'Founder & lead developer',
    bio: '',
    photo: '',
    link: '',
    linkLabel: 'LinkedIn'
  },

  /* Client testimonials. The section stays hidden while this list is empty. Only add words a
     client actually wrote and agreed to share, for example:
       { quote: 'They rebuilt our site in…', name: 'Nimal Perera', role: 'Owner',
         company: 'Example Café', source: 'Google review', url: 'https://…' }
     role, company, source and url are optional. */
  testimonials: [],

  social: {
    instagram: 'https://www.instagram.com/cobwebz.lk/', // full URLs only
    facebook: 'https://www.facebook.com/profile.php?id=61596432720722',
    tiktok: 'https://www.tiktok.com/@cobwebz.lk',
    linkedin: '',
    github: ''
  },

  /* Enquiry delivery. With contact.whatsapp set, the form opens WhatsApp with the
     enquiry, plan, add-ons and estimate written out, ready for the visitor to send.
     Clear contact.whatsapp to use a form service instead. Configure ONE of these:
       - web3formsKey: free access key from https://web3forms.com
       - formspreeEndpoint: e.g. 'https://formspree.io/f/abcdwxyz'
     With neither set, the form falls back to opening the visitor's email app
     (if contact.email is set) — it never claims an enquiry was delivered. */
  form: {
    web3formsKey: '',
    formspreeEndpoint: '',
    subject: 'New project enquiry — CobWebZ website'
  }
};

(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

  /* ---------- Config → DOM ---------- */
  function getConfig(path) {
    return path.split('.').reduce((obj, key) => (obj ? obj[key] : ''), CUBE_CONFIG) || '';
  }

  function hrefFor(path, value) {
    if (path === 'contact.email') return `mailto:${value}`;
    if (path === 'contact.phone') return `tel:${value.replace(/[^\d+]/g, '')}`;
    if (path === 'contact.whatsapp') return `https://wa.me/${value.replace(/\D/g, '')}`;
    return /^https?:\/\//i.test(value) ? value : ''; // social profiles: web addresses only
  }

  // How a value reads on the page: the WhatsApp number is shown like the phone number when
  // they're the same line, otherwise as +digits
  function displayFor(path, value) {
    if (path !== 'contact.whatsapp') return value;
    const digits = value.replace(/\D/g, '');
    const phone = getConfig('contact.phone');
    return phone && phone.replace(/\D/g, '') === digits ? phone : `+${digits}`;
  }

  // An item holding a link shows when its value makes a working address; an item holding
  // only text (e.g. the reply time) shows when its value is set
  function applyConfig() {
    $$('[data-config-item]').forEach((item) => {
      const path = item.dataset.configItem;
      const value = getConfig(path).trim();
      const links = $$(`[data-config-link="${path}"]`, item);
      const href = value && links.length ? hrefFor(path, value) : '';
      item.hidden = links.length ? !href : !value;
      if (!href) return;
      links.forEach((link) => {
        link.href = href;
        if (!link.textContent.trim()) link.textContent = displayFor(path, value);
      });
    });

    // Columns and groups built from config values hide when none of their values are set
    $$('[data-config-block]').forEach((block) => {
      block.hidden = !$$('[data-config-item]', block).some((li) => !li.hidden);
    });

    $$('[data-config-text]').forEach((el) => {
      const value = getConfig(el.dataset.configText);
      if (value) el.textContent = value;
    });
    $$('[data-config-value]').forEach((el) => {
      const path = el.dataset.configValue;
      const value = getConfig(path).trim();
      if (value) el.textContent = displayFor(path, value);
    });

    $$('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });
  }

  /* ---------- Copy buttons: [data-copy="contact.email"] copies that config value ---------- */
  function initCopy() {
    $$('[data-copy]').forEach((btn) => {
      const value = getConfig(btn.dataset.copy).trim();
      if (!value || !navigator.clipboard) { btn.hidden = true; return; }
      const label = btn.textContent;
      let timer = 0;
      btn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(value);
          btn.textContent = 'Copied';
          btn.classList.add('is-done');
        } catch (e) {
          btn.textContent = 'Not copied';
        }
        clearTimeout(timer);
        timer = setTimeout(() => { btn.textContent = label; btn.classList.remove('is-done'); }, 1800);
      });
    });
  }

  /* ---------- Active nav link ---------- */
  function initActiveNav() {
    const links = $$('[data-nav]');
    const linked = new Set(links.map((a) => (a.getAttribute('href') || '').split('#')[1]));
    // Only sections a link points to, so passing one without a link keeps the last one lit;
    // plus the hero, so being back at the top lights none
    const sections = $$('main > section[id]').filter((s) => linked.has(s.id) || s.id === 'overview');

    // The header's dot slides under the lit link (wide screens, where the links show)
    const nav = $('.site-nav');
    const dot = $('[data-nav-dot]');
    let placed = false;
    // Measured from the link's <li>: its offsets are relative to the nav and ignore the slide
    // and blur the links get while folded (which would otherwise make each <li> the link's
    // offset parent and throw the numbers off)
    const placeDot = () => {
      if (!nav || !dot) return;
      const link = $('.site-nav__link.is-active', nav);
      nav.classList.toggle('has-active', Boolean(link));
      const item = link && link.parentElement;
      if (!item || !item.offsetWidth) return;
      if (!placed) nav.classList.add('is-placing'); // first time: appear in place, no slide
      dot.style.setProperty('--x', `${(item.offsetLeft + item.offsetWidth / 2 - 2).toFixed(1)}px`);
      dot.style.setProperty('--y', `${(item.offsetTop + item.offsetHeight + 4).toFixed(1)}px`);
      if (!placed) requestAnimationFrame(() => requestAnimationFrame(() => nav.classList.remove('is-placing')));
      placed = true;
    };

    // Pages away from home (work.html) mark their own link in the HTML and have no sections
    // to follow: the dot just sits under that link
    if (!links.length || !sections.length) {
      window.addEventListener('resize', placeDot);
      document.fonts?.ready.then(placeDot);
      placeDot();
      return;
    }

    const setActive = (id) => {
      links.forEach((a) => {
        const href = a.getAttribute('href') || '';
        const targetId = href.includes('#') ? href.split('#')[1] : href;
        const active = targetId === id;
        a.classList.toggle('is-active', active);
        if (active) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
      placeDot();
    };
    window.addEventListener('resize', placeDot);
    document.fonts?.ready.then(placeDot); // link widths change once Geist has loaded

    setActive('overview');

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => { if (entry.isIntersecting) setActive(entry.target.id); });
    }, { rootMargin: '-30% 0px -50% 0px' });
    sections.forEach((s) => observer.observe(s));
  }

  /* ---------- Header: tightens up once the page scrolls ---------- */
  // On wide screens .is-folded tucks the links into the menu button (style.css): scrolling
  // down folds them away, scrolling back up brings them back on a pill. --i / --n stagger
  // the links as they go and come back.
  function initHeaderScroll() {
    const header = $('[data-header]') || $('.site-header');
    if (!header) return;
    const items = $$('.site-nav__list > li', header);
    items.forEach((li, i) => li.style.setProperty('--i', i));
    header.style.setProperty('--n', items.length);
    let queued = false;
    let lastY = window.scrollY; // where the scroll last moved far enough to count
    let folded = lastY > 30;
    const update = () => {
      queued = false;
      const y = window.scrollY;
      const scrolled = y > 30;
      header.classList.toggle('is-scrolled', scrolled);
      // A few pixels of give, so small jitters and momentum bounces don't flick them about
      if (!scrolled) folded = false;
      else if (y > lastY + 8) folded = true;
      else if (y < lastY - 8) folded = false;
      if (!scrolled || Math.abs(y - lastY) > 8) lastY = y;
      header.classList.toggle('is-folded', folded);
    };
    window.addEventListener('scroll', () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(update);
    }, { passive: true });
    update();
  }

  /* ---------- Input sanitiser ---------- */
  // Text from a visitor, made safe to pass on: control characters and the invisible
  // direction-override marks that can disguise text are removed, and the length is capped.
  // (It's only ever written into the page with textContent, never as HTML.)
  const clean = (value, max = 200) => String(value ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F​-‏‪-‮⁦-⁩]/g, '')
    .trim()
    .slice(0, max);

  /* ---------- Hero: the name, brought into focus letter by letter ---------- */
  // Focus Reveal, adapted from Originkit: each letter sharpens from a soft blur once, on
  // load, then sits still (no loop, no pointer tracking). The heading's own "CobWebZ" text
  // stays put (transparent) so it's read and indexed once. The visible letters are an
  // aria-hidden layer whose text comes from CSS (data-c), so it isn't part of the page's text.
  function initHeroBrand() {
    const brand = $('[data-hero-brand]');
    if (!brand) return;
    const text = brand.textContent.trim();
    const fx = document.createElement('span');
    fx.className = 'hero__brand-fx';
    fx.setAttribute('aria-hidden', 'true');
    const chars = [...text].map((c, i) => {
      const span = document.createElement('span');
      span.className = 'char';
      span.dataset.c = c;
      span.style.setProperty('--i', i);
      fx.append(span);
      return span;
    });
    brand.append(fx);
    brand.classList.add('has-fx');
    // Once every letter is sharp, drop the will-change hints so nothing stays on its own layer
    chars.at(-1)?.addEventListener('transitionend', () => {
      chars.forEach((c) => { c.style.willChange = 'auto'; });
    }, { once: true });
  }

  /* ---------- Menu (dropdown under the Menu pill) ---------- */
  function initMenu() {
    const toggle = $('[data-menu-toggle]');
    const panel = $('[data-menu]');
    if (!toggle || !panel) return;
    const root = toggle.parentElement;

    let closeTimer;
    const isOpen = () => toggle.getAttribute('aria-expanded') === 'true';

    function open() {
      clearTimeout(closeTimer);
      panel.hidden = false;
      void panel.offsetWidth; // commit the hidden→visible change before animating
      panel.classList.add('is-open');
      toggle.setAttribute('aria-expanded', 'true');
    }

    function close({ restoreFocus = false } = {}) {
      if (!isOpen()) return;
      panel.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
      closeTimer = setTimeout(() => { panel.hidden = true; }, reduceMotion.matches ? 0 : 250);
      if (restoreFocus) toggle.focus({ preventScroll: true });
    }

    toggle.addEventListener('click', () => (isOpen() ? close() : open()));
    $$('a', panel).forEach((link) => link.addEventListener('click', () => close()));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isOpen()) close({ restoreFocus: true });
    });
    // Close on a click outside, or once keyboard focus leaves the menu
    document.addEventListener('click', (e) => { if (!root.contains(e.target)) close(); });
    root.addEventListener('focusout', (e) => {
      if (e.relatedTarget && !root.contains(e.relatedTarget)) close();
    });
    // On wide screens the button folds away when the links come back (back at the top, or
    // on scrolling up); the menu goes with it
    const header = toggle.closest('.site-header');
    const wide = window.matchMedia('(min-width: 1100px)'); // the links bar breakpoint in style.css
    if (header) {
      new MutationObserver(() => {
        if (wide.matches && !header.classList.contains('is-folded')) close();
      }).observe(header, { attributes: true, attributeFilter: ['class'] });
    }
  }

  /* ---------- Split text into words or letters ---------- */
  // Wraps each word (unit 'word') or letter (unit 'char') in a span with --i = its position,
  // keeping inner elements such as .accent, and sets --n = the count on the element.
  // 'both' does the two at once, for text whose letters move on their own: the words are
  // still the spans the lines break between, so a word can never be broken apart, and the
  // letters sit inside them. The letters then carry the running count (--i, and --n on the
  // element) and the words their own (--w, and --words).
  function splitText(root, unit) {
    let i = 0;
    let w = 0;
    const walk = (node) => {
      [...node.childNodes].forEach((child) => {
        if (child.nodeType === Node.ELEMENT_NODE) { walk(child); return; }
        if (child.nodeType !== Node.TEXT_NODE) return;
        const frag = document.createDocumentFragment();
        const parts = unit === 'char' ? [...child.textContent] : child.textContent.split(/(\s+)/);
        parts.forEach((part) => {
          if (!part) return;
          if (!part.trim()) { frag.append(part); return; }
          const span = document.createElement('span');
          span.className = unit === 'both' ? 'word' : unit;
          if (unit === 'both') {
            span.style.setProperty('--w', w++);
            [...part].forEach((letter) => {
              const ch = document.createElement('span');
              ch.className = 'char';
              ch.style.setProperty('--i', i++);
              ch.textContent = letter;
              span.append(ch);
            });
          } else {
            span.style.setProperty('--i', i++);
            if (unit === 'word') span.style.setProperty('--w', w++);
            span.textContent = part;
          }
          frag.append(span);
        });
        child.replaceWith(frag);
      });
    };
    walk(root);
    root.style.setProperty('--n', i);
    if (unit !== 'char') root.style.setProperty('--words', w);
  }

  function initSplitText() {
    $$('[data-split-words]').forEach((el) => splitText(el, 'word'));
    // RevealText-style staggered blur & slide-up manifesto words
    $$('[data-reveal-text]').forEach((el) => splitText(el, 'word'));
    // Legacy scroll-lit attribute compatibility if present on inner pages
    $$('[data-scroll-lit]').forEach((el) => splitText(el, 'word'));
    $$('[data-split-letters]').forEach((el) => {
      splitText(el, 'char');
      el.classList.add('is-split');
    });
  }

  /* ---------- Motion: hero entrance, reveals ---------- */
  function initMotion() {
    $$('[data-hero-step]').forEach((el, i) => el.style.setProperty('--i', i));
    // Children of [data-stagger] reveal one after another
    $$('[data-stagger]').forEach((group) => [...group.children].forEach((el, i) => el.style.setProperty('--i', i)));
    requestAnimationFrame(() => document.body.classList.add('is-loaded'));

    const reveals = $$('.reveal');
    reveals.forEach((el) => {
      const siblings = [...el.parentElement.children].filter((c) => c.classList.contains('reveal'));
      el.style.setProperty('--delay', `${(siblings.indexOf(el) % 4) * 80}ms`);
    });
    // [data-reveal] & [data-reveal-text] get the same is-visible trigger without the default fade-up
    const extras = $$('[data-reveal]');
    const revealTexts = $$('[data-reveal-text]');

    if (!('IntersectionObserver' in window)) {
      [...reveals, ...extras, ...revealTexts].forEach((el) => el.classList.add('is-visible'));
      return;
    }
    const revealOn = (elements, options, onDone) => {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          if (onDone) onDone(entry.target);
          observer.unobserve(entry.target);
        });
      }, options);
      elements.forEach((el) => observer.observe(el));
    };
    revealOn(reveals, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    // Match RevealText's viewportMargin ("-10% 0px") & release will-change after reveal completes
    revealOn(revealTexts, { rootMargin: '0px 0px -10% 0px', threshold: 0.05 }, (el) => {
      const words = $$('.word', el);
      const last = words.at(-1);
      last?.addEventListener('transitionend', () => {
        words.forEach((w) => { w.style.willChange = 'auto'; });
      }, { once: true });
    });
    // The footer word sits flush with the bottom of the page, so any visible sliver counts
    revealOn(extras, { threshold: 0 });
  }

  /* ---------- Hero field: the drifting layer the hero and About scroll over ---------- */
  // The spheres are CSS alone (style.css, "Hero field"); this is only the drift of dots,
  // drawn by tsParticles into #hero-particles. Everything here
  // is decoration, so it gives up easily: no element, no library (the CDN blocked, offline,
  // or the integrity check refused the file), or reduced motion asked for, and the page is
  // simply itself without it.
  // It is kept cheap: the canvas is the only thing on the page running a frame loop, so it
  // runs only while one of the two sections it belongs to is on screen, the count is cut on
  // small screens, and the pointer is only followed where there is a real one to follow.
  // Pointer events are read from the window rather than the canvas, so the canvas can stay
  // pointer-events: none and everything underneath it stays clickable.
  /* ---------- Hero Field ---------- */
  function initHeroField() {
    const layer = $('.hero-field');
    if (!layer) return;
    layer.classList.add('is-live');
  }

  /* ---------- Smooth Scroll (Lenis + GSAP ScrollTrigger Sync) ---------- */
  let lenis = null;
  let stopLenisLoop = null;
  let lenisTickerAdded = false;

  function syncLenisWithGsap() {
    if (!lenis || !window.gsap || !window.ScrollTrigger || lenisTickerAdded) return;
    if (stopLenisLoop) {
      stopLenisLoop();
      stopLenisLoop = null;
    }
    lenisTickerAdded = true;
    lenis.on('scroll', window.ScrollTrigger.update);
    window.gsap.ticker.add((time) => {
      if (lenis) lenis.raf(time * 1000);
    });
    window.gsap.ticker.lagSmoothing(0);
  }

  function initSmoothScroll() {
    if (!window.Lenis || reduceMotion.matches) return;
    const smoothEase = (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t));
    lenis = new window.Lenis({
      lerp: 0.085,
      smoothWheel: true,
      wheelMultiplier: 0.95,
      touchMultiplier: 1.4,
      autoRaf: false
    });
    window.cobwebzLenis = lenis;

    // Pre-GSAP rAF loop; seamlessly hands off to gsap.ticker when ScrollTrigger loads
    let rafId = 0;
    const tick = (time) => {
      if (!lenis) return;
      lenis.raf(time);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    stopLenisLoop = () => cancelAnimationFrame(rafId);

    // Smooth anchor navigation with dynamic fixed-header clearance
    document.addEventListener('click', (e) => {
      if (!lenis || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = e.target.closest('a[href^="#"]');
      if (!link) return;
      const href = link.getAttribute('href') || '';
      const id = href.slice(1);
      if (!id) {
        e.preventDefault();
        lenis.scrollTo(0, { duration: 1.15, easing: smoothEase });
        return;
      }
      const target = document.getElementById(id);
      if (!target) return;
      e.preventDefault();
      const headerH = $('.site-header')?.offsetHeight || 72;
      const offset = id === 'overview' || id === 'main' ? 0 : -(headerH + 12);
      lenis.scrollTo(target, { offset, duration: 1.15, easing: smoothEase });
      if (id === 'main') {
        target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
      }
    });

    reduceMotion.addEventListener?.('change', () => {
      if (reduceMotion.matches && lenis) {
        if (stopLenisLoop) stopLenisLoop();
        lenis.destroy();
        lenis = null;
        window.cobwebzLenis = null;
      }
    });
  }

  /* ---------- Scroll Choreography: Parallax, Section Transitions & Reveals ---------- */
  function initHeroScroll() {
    const hero = $('.hero--home');

    const start = () => {
      if (!window.gsap || !window.ScrollTrigger) return;
      gsap.registerPlugin(ScrollTrigger);
      document.documentElement.classList.add('has-gsap');
      syncLenisWithGsap();
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        if (hero) {
          gsap.to($('.hero__inner', hero), {
            y: () => -window.innerHeight * 0.14,
            autoAlpha: 0,
            ease: 'none',
            immediateRender: false,
            scrollTrigger: { trigger: hero, start: 'top top', end: '46% top', scrub: true }
          });
          const cue = $('.scroll-cue', hero);
          if (cue) {
            gsap.to(cue, {
              autoAlpha: 0,
              ease: 'none',
              scrollTrigger: { trigger: hero, start: 'top top', end: '12% top', scrub: true }
            });
          }
        }

        // About Us hairline rule & ember key phrase reveal (once on enter — zero continuous scrub cost)
        const aboutBar = $('.about__bar');
        if (aboutBar) {
          gsap.fromTo(aboutBar, { '--bar-p': 0 }, {
            '--bar-p': 1,
            duration: 0.75,
            ease: 'power3.out',
            scrollTrigger: { trigger: '#about', start: 'top 84%', once: true }
          });
        }
        const aboutKeys = $$('#about .about__key');
        if (aboutKeys.length) {
          gsap.fromTo(aboutKeys, { '--key-p': 0.15 }, {
            '--key-p': 1,
            duration: 0.65,
            stagger: 0.12,
            ease: 'power2.out',
            scrollTrigger: { trigger: '#about .about__statement', start: 'top 80%', once: true }
          });
        }

        // Section boundaries & headers: trigger once on approach (pure compositor transforms)
        $$('main > section').forEach((sec) => {
          if (sec.classList.contains('hero')) return;

          ScrollTrigger.create({
            trigger: sec,
            start: 'top 56%',
            end: 'bottom 44%',
            toggleClass: 'is-section-active'
          });

          ScrollTrigger.create({
            trigger: sec,
            start: 'top 88%',
            once: true,
            onEnter: () => sec.style.setProperty('--seam-p', '1')
          });

          const head = $('.section-head, .estimator__head, .about__bar, .contact__hero', sec);
          if (head && !head.classList.contains('estimator__head')) {
            gsap.fromTo(head, { y: 20, opacity: 0 }, {
              y: 0,
              opacity: 1,
              duration: 0.55,
              ease: 'power3.out',
              onStart: () => head.classList.add('is-visible'),
              clearProps: 'transform,opacity',
              scrollTrigger: { trigger: sec, start: 'top 92%', once: true }
            });
          }
        });

        // Staggered card & case-study group entrances (keep estimator controls visible)
        $$('.card-container, .price-grid, .case-facts, .case-features').forEach((group) => {
          const items = [...group.children];
          if (!items.length) return;
          gsap.fromTo(items, { y: 18, opacity: 0 }, {
            y: 0,
            opacity: 1,
            duration: 0.48,
            stagger: 0.055,
            ease: 'power3.out',
            onStart: () => items.forEach((el) => el.classList.add('is-visible')),
            clearProps: 'transform,opacity',
            scrollTrigger: { trigger: group, start: 'top 94%', once: true }
          });
        });

        $$('.project, .case-section, .case-note, .case-previews > figure').forEach((block) => {
          gsap.fromTo(block, { y: 20, opacity: 0 }, {
            y: 0,
            opacity: 1,
            duration: 0.5,
            ease: 'power3.out',
            onStart: () => block.classList.add('is-visible'),
            clearProps: 'transform,opacity',
            scrollTrigger: { trigger: block, start: 'top 94%', once: true }
          });
        });

        // Estimator steps: keep controls opaque and mark focused step
        $$('.estimator__steps > .est-step').forEach((step) => {
          ScrollTrigger.create({
            trigger: step,
            start: 'top 62%',
            end: 'bottom 38%',
            toggleClass: 'is-step-focused'
          });
        });

        // FAQ staggered waterfall across list without double CSS keyframes
        const faqList = $('#faq .faq__list');
        const faqItems = $$('#faq .faq__item');
        if (faqList && faqItems.length) {
          gsap.fromTo(faqItems, { y: 14, opacity: 0 }, {
            y: 0,
            opacity: 1,
            duration: 0.42,
            stagger: 0.03,
            ease: 'power3.out',
            onStart: () => faqList.classList.add('is-visible'),
            clearProps: 'transform,opacity',
            scrollTrigger: { trigger: faqList, start: 'top 93%', once: true }
          });
        }

        // Contact panels & channels entrance (keep enquiry form immediately visible)
        const contactAside = $('#contact .contact__aside');
        if (contactAside) {
          gsap.fromTo(contactAside, { y: 18, opacity: 0 }, {
            y: 0,
            opacity: 1,
            duration: 0.5,
            ease: 'power3.out',
            onStart: () => contactAside.classList.add('is-visible'),
            clearProps: 'transform,opacity',
            scrollTrigger: { trigger: '#contact .contact__layout', start: 'top 96%', once: true }
          });
        }
        const contactEnquiry = $('#contact .enquiry');
        if (contactEnquiry) contactEnquiry.classList.add('is-visible');

        // Footer watermark lift (settled early inside viewport bounds)
        const footerWord = $('.footer__word');
        if (footerWord) {
          gsap.fromTo(footerWord, { yPercent: 14 }, {
            yPercent: 0,
            duration: 0.65,
            ease: 'power3.out',
            clearProps: 'transform',
            scrollTrigger: { trigger: '.footer', start: 'top 95%', once: true }
          });
        }
      });
      document.fonts?.ready.then(() => ScrollTrigger.refresh());
    };

    // Global top ember scroll-progress thread
    let scrollRaf = 0;
    const syncProgress = () => {
      scrollRaf = 0;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const p = Math.min(1, Math.max(0, window.scrollY / max));
      document.documentElement.style.setProperty('--scroll-p', p.toFixed(4));
    };
    window.addEventListener('scroll', () => {
      if (!scrollRaf) scrollRaf = requestAnimationFrame(syncProgress);
    }, { passive: true });
    window.addEventListener('resize', () => {
      if (!scrollRaf) scrollRaf = requestAnimationFrame(syncProgress);
    }, { passive: true });
    syncProgress();

    const tag = $('#gsap-scrolltrigger');
    if (window.gsap && window.ScrollTrigger) start();
    else if (tag) tag.addEventListener('load', start, { once: true });
  }

  /* ---------- Anchor Jump Seam Pulse ---------- */
  function initAnchorSeamFlash() {
    let flashTimer = 0;
    let flashed = null;
    document.addEventListener('click', (e) => {
      const link = e.target.closest?.('a[href^="#"]');
      if (!link) return;
      const hash = link.getAttribute('href');
      if (!hash || hash.length < 2) return;
      const target = document.getElementById(hash.slice(1));
      const sec = target?.closest?.('main > section[id]') || (target?.matches?.('main > section[id]') ? target : null);
      if (!sec) return;
      if (flashed) flashed.classList.remove('is-seam-flash');
      clearTimeout(flashTimer);
      void sec.offsetWidth;
      sec.classList.add('is-seam-flash');
      flashed = sec;
      flashTimer = setTimeout(() => {
        sec.classList.remove('is-seam-flash');
        if (flashed === sec) flashed = null;
      }, 1050);
    });
  }

  /* ---------- Scroll-linked: [data-scrub] ---------- */
  // Each [data-scrub] element gets --p from 0 (its top approaches the screen bottom) to
  // 1 (comfortably centered in view); CSS turns that into the effect. Once --p has run all
  // the way through, the element is also marked .is-settled, which is what style.css waits
  // on to play anything that belongs after the scrub has finished.
  function initScrollEffects() {
    const scrubs = $$('[data-scrub]');
    if (!scrubs.length) return;
    let queued = false;

    function update() {
      queued = false;
      const vh = window.innerHeight;
      scrubs.forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.bottom < -vh || r.top > vh * 2) return; // far off screen: nothing to update
        const p = Math.min(1, Math.max(0, (vh * 1.05 - r.top) / (vh * 0.32 + r.height)));
        el.style.setProperty('--p', p.toFixed(3));
        // Dropped again well short of the end, so scrolling back up and down plays it afresh
        // without it flickering on and off while you sit at the boundary
        if (p >= 1) el.classList.add('is-settled');
        else if (p < 0.9) el.classList.remove('is-settled');
      });
    }
    const queue = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(update);
    };
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    update();
  }

  /* ---------- Tech stack rows: drift, follow the scroll, slow under the pointer ---------- */
  function initMarquees() {
    const rows = $$('[data-marquee]').map((row) => ({
      row,
      track: $('.marquee__track', row),
      dir: row.dataset.marquee === 'reverse' ? -1 : 1,
      x: 0,
      loop: 0,
      hover: 0,
      hovered: false
    }));
    if (!rows.length) return;

    // Repeat the items until one copy spans the screen, then double that, so shifting the
    // track by half its width loops seamlessly. Copies are hidden from screen readers.
    rows.forEach((r) => {
      const items = [...r.track.children];
      const append = (nodes) => nodes.forEach((li) => {
        const copy = li.cloneNode(true);
        copy.classList.add('is-clone');
        copy.setAttribute('aria-hidden', 'true');
        r.track.append(copy);
      });
      // One measurement of a single set says how many copies fill the screen (measuring
      // after every copy would force a fresh layout of the whole page each time)
      const minWidth = Math.max(window.innerWidth, screen.width || 0);
      const copies = Math.min(8, Math.max(0, Math.ceil(minWidth / (r.track.scrollWidth || minWidth)) - 1));
      for (let n = 0; n < copies; n++) append(items);
      append([...r.track.children]);
      new ResizeObserver(() => { r.loop = r.track.scrollWidth / 2; }).observe(r.track);
      r.row.addEventListener('pointerenter', () => { r.hovered = true; });
      r.row.addEventListener('pointerleave', () => { r.hovered = false; });
    });

    const BASE_SPEED = 36; // px per second at rest
    let visible = false;
    let frame = 0;
    let last = 0;
    let lastY = 0;
    let velocity = 0; // smoothed scroll speed, px per second

    function tick(now) {
      frame = 0;
      if (!visible || reduceMotion.matches) return;
      const dt = Math.min(now - (last || now), 64) / 1000;
      last = now;
      velocity += ((dt ? (window.scrollY - lastY) / dt : 0) - velocity) * 0.12;
      lastY = window.scrollY;
      rows.forEach((r) => {
        if (!r.loop) return;
        r.hover += ((r.hovered ? 1 : 0) - r.hover) * 0.08;
        // Scrolling down speeds the rows up; scrolling up pushes them back the other way
        const speed = (BASE_SPEED + velocity * 0.35) * r.dir * (1 - 0.8 * r.hover);
        r.x = (((r.x + speed * dt) % r.loop) + r.loop) % r.loop;
        r.track.style.transform = `translate3d(${-r.x}px, 0, 0)`;
      });
      frame = requestAnimationFrame(tick);
    }
    function start() {
      if (frame || !visible || reduceMotion.matches) return;
      last = 0;
      lastY = window.scrollY;
      frame = requestAnimationFrame(tick);
    }

    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      start();
    }).observe(rows[0].row.parentElement);
    reduceMotion.addEventListener('change', () => {
      if (reduceMotion.matches) rows.forEach((r) => { r.track.style.transform = ''; });
      else start();
    });
  }

  /* ---------- "View" bubble that trails the pointer over [data-cursor] ---------- */
  function initCursorBadge() {
    const targets = $$('[data-cursor]');
    if (!targets.length || !finePointer.matches || reduceMotion.matches) return;

    const badge = document.createElement('div');
    badge.className = 'cursor-badge';
    badge.setAttribute('aria-hidden', 'true');
    document.body.append(badge);
    document.documentElement.classList.add('has-cursor-badge');

    let x = 0;
    let y = 0;
    let tx = 0;
    let ty = 0;
    let frame = 0;
    let shown = false;
    const follow = () => {
      x += (tx - x) * 0.22;
      y += (ty - y) * 0.22;
      badge.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      frame = Math.abs(tx - x) + Math.abs(ty - y) > 0.2 ? requestAnimationFrame(follow) : 0;
    };

    targets.forEach((el) => {
      el.addEventListener('pointerenter', (e) => {
        // ↗ for a site that opens in a new tab, → for a page on this site
        badge.textContent = `${el.dataset.cursor} ${el.target === '_blank' ? '↗' : '→'}`;
        if (!shown) { // appear under the pointer rather than flying in from the last spot
          x = tx = e.clientX;
          y = ty = e.clientY;
          follow();
        }
        shown = true;
        badge.classList.add('is-active');
      });
      el.addEventListener('pointermove', (e) => {
        tx = e.clientX;
        ty = e.clientY;
        if (!frame) frame = requestAnimationFrame(follow);
      });
      el.addEventListener('pointerleave', () => {
        shown = false;
        badge.classList.remove('is-active');
      });
    });
  }

  /* ---------- Magnetic buttons: lean toward the pointer ---------- */
  function initMagnetic() {
    if (!finePointer.matches) return;
    $$('[data-magnetic]').forEach((el) => {
      let rect = null;
      el.addEventListener('pointerenter', () => { rect = el.getBoundingClientRect(); });
      el.addEventListener('pointermove', (e) => {
        if (!rect || reduceMotion.matches) return;
        const dx = e.clientX - (rect.left + rect.width / 2);
        const dy = e.clientY - (rect.top + rect.height / 2);
        el.style.translate = `${dx * 0.25}px ${dy * 0.35}px`;
      });
      el.addEventListener('pointerleave', () => {
        rect = null;
        el.style.translate = '';
      });
    });
  }

  /* ---------- Our Work: scroll-down previews ---------- */
  // Marks each preview frame is-inview while it's on screen; style.css scrolls its
  // screenshot then (home cards, work page and case studies), restarting from the top
  // each time you come back to it.
  function initWorkPreviews() {
    const frames = $$('[data-preview]');
    if (!frames.length || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => entry.target.classList.toggle('is-inview', entry.isIntersecting));
    }, { threshold: 0.4 });
    frames.forEach((frame) => observer.observe(frame));
  }

  /* ---------- Enquiry selections: the plan dropdown ---------- */
  const form = $('[data-enquiry-form]');
  const packageSelect = $('[data-package-select]');

  function buildFormOptions() {
    $$('[data-package]').forEach((card) => {
      const name = card.dataset.package;
      const price = $('.price__price', card)?.textContent.replace(/\s+/g, ' ').trim() || '';
      packageSelect.add(new Option(price ? `${name} — ${price}` : name, name));
    });
  }

  function flash(el) {
    const target = el.closest('.field') || el;
    target.classList.remove('is-flash');
    void target.offsetWidth;
    target.classList.add('is-flash');
    setTimeout(() => target.classList.remove('is-flash'), 1300);
  }

  function setSelect(select, value, { quiet = false } = {}) {
    if (!select || ![...select.options].some((o) => o.value === value)) return false;
    if (select.value === value) return true;
    select.value = value;
    select.dispatchEvent(new Event('change', { bubbles: true }));
    if (!quiet) flash(select);
    return true;
  }

  function syncSelectedCards() {
    const value = packageSelect ? packageSelect.value : '';
    $$('[data-package]').forEach((c) => c.classList.toggle('is-selected', c.dataset.package === value));
  }

  /* ---------- Estimator ---------- */
  // Every price is read from the text on the page (see the comment above the estimator in
  // index.html), so the HTML stays the only place to edit them. "/ mo" makes a price
  // monthly; "Starting at" or "+" makes it a starting price; text with no number at all
  // ("Included", "Quoted") adds nothing to the total but still shows in the breakdown and
  // travels with the enquiry.
  const flatText = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
  const lkr = (text) => {
    const m = text.match(/\d[\d,]*/);
    return m ? Number(m[0].replace(/,/g, '')) : null;
  };
  const fmtLKR = (n) => `LKR ${n.toLocaleString('en-US')}`;

  const MAX_PAGES = 40;
  const est = {
    root: $('[data-estimator]'),
    types: [],
    options: [],
    pages: null,
    pagePrice: 0,
    autoPages: 5, // the page count a package last set (5 is the default in index.html)
    lastTotal: ''
  };

  function readOption(input) {
    const label = input.closest('label');
    const priceText = flatText($('.est-option__price, .est-choice__price', label));
    // data-est-percent: priced as a share of the one-time total (e.g. rush delivery)
    const percent = Number(input.dataset.estPercent) || 0;
    return {
      input,
      label,
      name: flatText($('.est-option__name, .est-choice__name', label)),
      priceText,
      price: percent ? null : lkr(priceText), // null when the price is words, not a number
      percent,
      perPage: input.hasAttribute('data-est-per-page'), // price × the number of pages
      monthly: /\/\s*mo\b/i.test(priceText),
      from: !percent && /starting|from|\+/i.test(priceText)
    };
  }

  function getEstimate() {
    const type = est.types.find((t) => t.input.checked) || null;
    const custom = Boolean(type) && type.price === null; // the retainer: quoted, not priced
    const included = type ? Number(type.input.dataset.pages) || 0 : 0;
    const pages = est.pages ? Math.max(1, Math.min(MAX_PAGES, parseInt(est.pages.value, 10) || 1)) : 0;
    const extraPages = included ? Math.max(0, pages - included) : 0;
    const pagesCost = extraPages * est.pagePrice;
    // Hosting is locked on (disabled but checked) for a web application, so it still counts
    const picked = est.options.filter((o) => o.input.checked
      && (!o.input.disabled || o.input.hasAttribute('data-est-hosting')));
    const cost = (o) => (o.price || 0) * (o.perPage ? pages : 1);
    const sum = (list) => list.reduce((total, o) => total + cost(o), 0);
    const onceBase = (type && !custom ? type.price : 0) + pagesCost + sum(picked.filter((o) => !o.monthly));
    // Percentage add-ons (rush delivery) are a share of everything else one-time
    const percents = picked.filter((o) => o.percent)
      .map((o) => ({ o, amount: Math.round((onceBase * o.percent) / 100) }));
    const once = onceBase + percents.reduce((total, p) => total + p.amount, 0);
    return {
      type,
      custom,
      included,
      pages,
      extraPages,
      pagesCost,
      picked,
      cost,
      percents,
      once,
      monthly: sum(picked.filter((o) => o.monthly)),
      from: Boolean(type && type.from) || picked.some((o) => o.from),
      any: Boolean(type || picked.length)
    };
  }

  // A package's saving against what its contents cost as add-ons (data-worth), or null
  function packageSaving(type) {
    const worth = type ? Number(type.input.dataset.worth) || 0 : 0;
    return type && type.price && worth > type.price ? { worth, saved: worth - type.price } : null;
  }

  // [label, price, class?] rows: the breakdown, the form's copy and the enquiry message.
  // The page leaves out the free extras to stay short; the PDF ({ full: true }) lists them
  // all, with the package's saving.
  function estimateLines(e, { full = false } = {}) {
    const rows = [];
    if (e.type) rows.push([e.type.name, e.type.priceText]);
    // What the type's price is made of (the hidden [data-est-includes] lists in index.html)
    if (e.type && e.type.includes.length) {
      const items = full ? e.type.includes : e.type.includes.filter(([, price]) => !/^free$/i.test(price));
      rows.push(['Included', '', 'is-group']);
      items.forEach(([name, price]) => rows.push([name, price, 'is-note']));
      const saving = packageSaving(e.type);
      if (full && saving) {
        rows.push(['Worth at our add-on prices', fmtLKR(saving.worth), 'is-note']);
        rows.push(['You save', fmtLKR(saving.saved), 'is-note']);
      }
    }
    if (e.custom) rows.push([`${e.pages} page${e.pages === 1 ? '' : 's'}`, 'Scoped on a call']);
    // Everything chosen on top. Free static hosting is already listed under Included.
    const addOns = e.picked.filter((o) => (o.price !== null || o.monthly) && !o.percent);
    if (e.extraPages || addOns.length || e.percents.length) rows.push(['Add-ons', '', 'is-group']);
    if (e.extraPages) {
      rows.push([`${e.extraPages} extra page${e.extraPages === 1 ? '' : 's'} × ${fmtLKR(est.pagePrice)}`,
        fmtLKR(e.pagesCost)]);
    }
    addOns.forEach((o) => rows.push(o.perPage
      ? [`${o.name} (${e.pages} page${e.pages === 1 ? '' : 's'} × ${fmtLKR(o.price)})`, fmtLKR(e.cost(o))]
      : [o.name, o.priceText]));
    e.percents.forEach(({ o, amount }) => rows.push([`${o.name} (+${o.percent}%)`, fmtLKR(amount)]));
    return rows;
  }

  // One line for the total, e.g. "LKR 55,000 one-time + LKR 5,000 / mo"
  function estimateText(e) {
    const parts = [];
    if (e.custom) parts.push('Custom retainer (quoted after a discovery call)');
    if (e.once) parts.push(`${fmtLKR(e.once)} one-time`);
    if (e.monthly) parts.push(`${fmtLKR(e.monthly)} / mo`);
    return parts.join(' + ');
  }

  const listRows = (ul, rows) => ul.replaceChildren(...rows.map(([name, price, cls]) => {
    const li = document.createElement('li');
    const n = document.createElement('span');
    const p = document.createElement('span');
    n.textContent = name;
    p.textContent = price;
    if (cls) li.className = cls;
    li.append(n, p);
    return li;
  }));

  let announceTimer = 0;
  function updateEstimate() {
    if (!est.root) return;

    // A web application runs on a server, so its hosting is added and locked on. Static sites
    // are hosted free on Cloudflare, and Managed Infrastructure covers hosting itself.
    const chosen = est.types.find((t) => t.input.checked);
    // Static sites get it too, priced "Free", so the estimate shows what hosting costs either way.
    const needsHosting = Boolean(chosen && chosen.input.value === 'Web Application');
    const freeHosting = Boolean(chosen && ['Static Website', 'Business Website'].includes(chosen.input.value));
    est.options.filter((o) => o.input.hasAttribute('data-est-hosting')).forEach((o) => {
      o.paid ||= { priceText: o.priceText, price: o.price, monthly: o.monthly, from: o.from };
      Object.assign(o, freeHosting ? { priceText: 'Free', price: null, monthly: false, from: false } : o.paid);
      const priceEl = $('.est-option__price', o.label);
      if (priceEl && priceEl.textContent !== o.priceText) priceEl.textContent = o.priceText;
      o.input.checked = needsHosting || freeHosting;
      o.input.disabled = true;
    });
    // Add-ons a package already includes (data-included-in): shown as "Included" and locked,
    // so they aren't charged twice
    est.options.filter((o) => o.input.dataset.includedIn).forEach((o) => {
      o.paid ||= { priceText: o.priceText, price: o.price, monthly: o.monthly, from: o.from };
      const inPackage = Boolean(chosen && chosen.input.value === o.input.dataset.includedIn);
      Object.assign(o, inPackage ? { priceText: 'Included', price: null, monthly: false, from: false } : o.paid);
      const priceEl = $('.est-option__price', o.label);
      if (priceEl && priceEl.textContent !== o.priceText) priceEl.textContent = o.priceText;
      if (inPackage) o.input.checked = true;
      else if (o.input.disabled) o.input.checked = false;
      o.input.disabled = inPackage;
    });
    const hostingHint = $('[data-est-hosting-hint]', est.root);
    if (hostingHint) {
      hostingHint.textContent = needsHosting
        ? 'Web applications run on a server, so hosting is added automatically.'
        : freeHosting ? 'Static and business websites are hosted free on Cloudflare.'
          : chosen ? 'Hosting is part of the Managed Infrastructure plan.'
            : 'Hosting is added automatically: free for a static or business website, LKR 5,000 a month for a web application.';
    }

    const e = getEstimate();

    // The retainer already covers basic maintenance
    const isRetainer = e.custom;
    est.options.filter((o) => o.input.hasAttribute('data-est-care')).forEach((o) => {
      o.input.disabled = isRetainer;
      if (isRetainer) o.input.checked = false;
    });
    const careHint = $('[data-est-care-hint]', est.root);
    if (careHint) careHint.hidden = !isRetainer;

    // The pages note says what this type includes
    const note = $('[data-est-pages-note]', est.root);
    if (note) {
      const price = fmtLKR(est.pagePrice);
      if (!e.type) {
        note.innerHTML = 'Static sites and web apps both include 5 pages. Each extra page is <b></b>.';
        $('b', note).textContent = `${price} / page`;
      } else if (e.custom) {
        note.textContent = 'Retainers are scoped on a call, so pages aren\'t priced here. We\'ll still note how many you have.';
      } else {
        note.innerHTML = '';
        const lead = `${e.type.name} includes ${e.included} page${e.included === 1 ? '' : 's'}. `;
        const b = document.createElement('b');
        b.textContent = e.extraPages ? `${e.extraPages} extra × ${price} = ${fmtLKR(e.pagesCost)}` : `Extra pages are ${price} each`;
        note.append(lead, b, '.');
      }
    }

    // The summary card
    let total = '—';
    let sub = 'Choose a website type to start';
    if (e.custom) {
      total = e.once ? `Custom + ${fmtLKR(e.once)}` : 'Custom';
      sub = e.once ? 'retainer quoted on a call, plus one-time work' : 'retainer, quoted after a call';
    } else if (e.once) {
      total = fmtLKR(e.once);
      sub = e.from ? 'one-time, starting at' : 'one-time';
    } else if (e.monthly) {
      total = fmtLKR(e.monthly);
      sub = 'per month';
    } else if (e.any) {
      sub = 'no priced items yet';
    }
    const totalEl = $('[data-estimate-total]', est.root);
    const shown = totalEl && (totalEl.dataset.value ?? totalEl.textContent);
    if (totalEl && shown !== total) {
      // Digits roll like an odometer once originkit.js has loaded (CobwebzKit.roll)
      if (window.CobwebzKit) window.CobwebzKit.roll(totalEl, total);
      else totalEl.textContent = total;
      if (!reduceMotion.matches) {
        totalEl.classList.remove('is-bump');
        void totalEl.offsetWidth;
        totalEl.classList.add('is-bump');
      }
    }
    const subEl = $('[data-estimate-note]', est.root);
    if (subEl) subEl.textContent = sub;
    const monthlyEl = $('[data-estimate-monthly]', est.root);
    if (monthlyEl) {
      monthlyEl.hidden = !(e.monthly && (e.once || e.custom));
      monthlyEl.textContent = `plus ${fmtLKR(e.monthly)} / month`;
    }
    // The package's saving, highlighted under the total
    const saveEl = $('[data-est-save]', est.root);
    if (saveEl) {
      const saving = packageSaving(e.type);
      saveEl.hidden = !saving;
      if (saving) {
        $('[data-est-save-amount]', saveEl).textContent = `You save ${fmtLKR(saving.saved)}`;
        const vs = $('[data-est-save-vs]', saveEl);
        vs.replaceChildren('Everything included is worth ', Object.assign(document.createElement('s'),
          { textContent: fmtLKR(saving.worth) }), ' at our add-on prices');
      }
    }
    updateBusinessTip(e);
    const rows = estimateLines(e);
    const lines = $('[data-estimate-lines]', est.root);
    if (lines) {
      if (rows.length) listRows(lines, rows);
      else lines.innerHTML = '<li class="is-empty"><span>Nothing chosen yet</span><span></span></li>';
    }
    // Screen readers hear the new total once the visitor pauses
    const status = $('[data-estimate-status]', est.root);
    const said = estimateText(e);
    if (status && said !== est.lastTotal) {
      clearTimeout(announceTimer);
      announceTimer = setTimeout(() => { status.textContent = said ? `Estimate: ${said}` : ''; }, 700);
      est.lastTotal = said;
    }

    // The enquiry form's copy of it
    syncSelectedCards();
    const field = $('[data-estimate-field]');
    if (field) {
      field.hidden = !e.any;
      const formLines = $('[data-estimate-form-lines]', field);
      if (formLines) listRows(formLines, rows);
      const sumEl = $('[data-estimate-sum]', field);
      if (sumEl) sumEl.textContent = said || 'Quoted after a call';
    }
    const pdfBtn = $('[data-estimate-pdf]', est.root);
    if (pdfBtn) pdfBtn.hidden = !e.any;
  }

  /* "Download PDF": this estimate as an A4 PDF with the logo. The writer (estimate-pdf.js) is
     only fetched on the first click. The client's name, business and email are included when
     they've already been typed into the enquiry form. */
  let pdfWriter = null;
  const loadPdfWriter = () => (pdfWriter ||= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'estimate-pdf.js';
    script.onload = () => (window.CobwebzEstimatePdf ? resolve(window.CobwebzEstimatePdf) : reject(new Error('no writer')));
    script.onerror = () => { pdfWriter = null; reject(new Error('estimate-pdf.js did not load')); };
    document.head.append(script);
  }));

  function estimatePdfData(e) {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const number = `CW-${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`;
    const { email, phone } = CUBE_CONFIG.contact;
    const field = (id) => ($(`#${id}`)?.value || '').trim();
    const to = [field('f-name'), field('f-business'), field('f-email')].filter(Boolean);
    const totals = [];
    if (e.custom) totals.push(['Managed Infrastructure', 'Custom', 'Quoted after a discovery call']);
    if (e.once) {
      totals.push([`One-time total${e.from ? ', starting at' : ''}`, fmtLKR(e.once), '']);
      const down = Math.round(e.once * 0.3);
      totals.push([`Down payment (30%)${e.from ? ', starting at' : ''}`, fmtLKR(down),
        `Remaining ${fmtLKR(e.once - down)} due on completion`]);
    }
    if (e.monthly) totals.push(['Monthly', `${fmtLKR(e.monthly)} / mo`, '']);
    const saving = packageSaving(e.type);
    if (saving) {
      totals.push(['You save', fmtLKR(saving.saved),
        `Everything included is worth ${fmtLKR(saving.worth)} at our add-on prices`, 'save']);
    }
    return {
      number,
      date: now.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }),
      from: ['CobWebZ', 'Colombo, Sri Lanka', email, phone, 'www.cobwebz.lk'].filter(Boolean),
      to: to.length ? to : null,
      rows: estimateLines(e, { full: true }),
      totals,
      notes: [
        'This is a starting estimate, not a quote. Every project starts with a short discovery call, and your fixed, written quote follows it.',
        'A 30% down payment is included to get started, with the balance due on completion.',
        'Prices are in Sri Lankan rupees (LKR). Items marked "starting at" can cost more once scoped. Third-party fees, such as payment gateways, are billed by their providers.',
        `To go ahead or ask a question, message or call us on ${phone}, or email ${email}, quoting estimate ${number}.`
      ],
      footer: ['CobWebZ', 'www.cobwebz.lk', email, phone].filter(Boolean).join('  ·  '),
      logo: 'assets/logo.png'
    };
  }

  async function downloadEstimatePdf(btn = $('[data-estimate-pdf]', est.root)) {
    const e = getEstimate();
    if (!e.any || btn?.getAttribute('aria-busy') === 'true') return;
    const label = btn ? ($('[data-estimate-pdf-label]', btn) || btn) : null;
    const status = $('[data-estimate-status]', est.root);
    btn?.setAttribute('aria-busy', 'true');
    if (label) label.textContent = 'Preparing PDF…';
    try {
      const writer = await loadPdfWriter();
      const data = estimatePdfData(e);
      const blob = await writer.make(data);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `CobWebZ-estimate-${data.number}.pdf`;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      if (label) label.textContent = 'Download PDF';
      if (status) status.textContent = 'Your estimate PDF has been downloaded.';
    } catch {
      if (label) label.textContent = 'Couldn\'t make the PDF. Try again';
      if (status) status.textContent = 'The estimate PDF couldn\'t be created. Please try again.';
    } finally {
      btn?.removeAttribute('aria-busy');
    }
  }

  function setType(value) {
    est.types.forEach((t) => { t.input.checked = t.input.value === value; });
    fitPagesToType();
    updateEstimate();
  }

  // The note above the breakdown that says why the Business website is worth it: its saving
  // when it's chosen, or what it adds when a static site or a web app is chosen instead.
  function updateBusinessTip(e) {
    const tip = $('[data-est-tip]', est.root);
    const biz = est.types.find((t) => t.input.value === 'Business Website');
    if (!tip || !biz || !biz.price) return;
    const text = $('[data-est-tip-text]', tip);
    const switchBtn = $('[data-est-tip-switch]', tip);
    const price = `<b>${fmtLKR(biz.price)}</b>`;
    const chosen = e.type ? e.type.input.value : '';
    let html = '';
    // With the Business website chosen, its saving shows under the total instead ([data-est-save])
    if (chosen === 'Business Website') {
      html = '';
    } else if (chosen === 'Static Website') {
      html = e.onceFull >= biz.price - 15000
        ? `Your static site is already <b>${fmtLKR(e.onceFull)}</b>. For ${price}, the <b>Business website</b> includes 8 pages, a blog you can update yourself, a product catalogue with WhatsApp ordering and advanced SEO.`
        : `Need more pages, a blog or an online catalogue? For ${price}, the <b>Business website</b> includes 8 pages, a blog you update yourself and a product catalogue with WhatsApp ordering, with free hosting.`;
    } else if (chosen === 'Web Application') {
      html = `No logins or database needed? The <b>Business website</b> is ${price} with free hosting, so there is no LKR 5,000 monthly fee.`;
    }
    tip.hidden = !html;
    if (text) text.innerHTML = html;
    if (switchBtn) switchBtn.hidden = !html || chosen === 'Business Website';
  }

  // Set the page count to what the chosen package includes (e.g. 8 for a business website), so
  // its included pages don't look like extras. A count the visitor typed is only ever raised.
  function fitPagesToType() {
    const type = est.types.find((t) => t.input.checked);
    const included = type ? Number(type.input.dataset.pages) || 0 : 0;
    if (!est.pages || !included) return;
    const current = parseInt(est.pages.value, 10) || 0;
    const untouched = current === est.autoPages; // still the count a package set
    if (current < included || (untouched && current !== included)) {
      est.pages.value = String(included);
      est.autoPages = included;
    }
  }

  function resetEstimate() {
    est.types.forEach((t) => { t.input.checked = false; });
    est.options.forEach((o) => { o.input.checked = false; });
    if (est.pages) est.pages.value = '5';
    est.autoPages = 5;
    setSelect(packageSelect, '', { quiet: true });
    updateEstimate();
  }

  function initEstimator() {
    if (!est.root) return;
    est.types = $$('[data-est-type]', est.root).map((input) => ({
      ...readOption(input),
      includes: $$(`[data-est-includes="${input.value}"] li`, est.root)
        .map((li) => [...li.children].map((cell) => flatText(cell)))
    }));
    est.options = $$('[data-est-option]', est.root).map(readOption);
    est.pages = $('[data-est-pages]', est.root);
    est.pagePrice = lkr(flatText($('[data-est-page-price]', est.root))) || 0;

    est.root.addEventListener('change', (e) => {
      if (e.target.matches('[data-est-type]')) {
        setSelect(packageSelect, e.target.value, { quiet: true });
        fitPagesToType();
      }
      if (e.target === est.pages) est.pages.value = String(getEstimate().pages); // tidy into 1…40
      updateEstimate();
    });
    est.pages?.addEventListener('input', updateEstimate);
    $('[data-est-tip-switch]', est.root)?.addEventListener('click', () => {
      setSelect(packageSelect, 'Business Website', { quiet: true });
      setType('Business Website');
    });
    $$('[data-est-pages-step]', est.root).forEach((btn) => btn.addEventListener('click', () => {
      const next = (parseInt(est.pages.value, 10) || 1) + Number(btn.dataset.estPagesStep);
      est.pages.value = String(Math.max(1, Math.min(MAX_PAGES, next)));
      updateEstimate();
    }));
    $('[data-estimate-reset]', est.root)?.addEventListener('click', resetEstimate);
    const pdfBtn = $('[data-estimate-pdf]', est.root);
    pdfBtn?.addEventListener('click', () => downloadEstimatePdf(pdfBtn));

    // Narrow screens: the breakdown opens and closes under the total
    const summary = $('[data-estimate]', est.root);
    // Wide screens: style.css pins the card by its height (--est-sum-h), so a tall breakdown
    // shows in full and its buttons stay reachable
    if (summary && 'ResizeObserver' in window) {
      new ResizeObserver(([entry]) => {
        summary.style.setProperty('--est-sum-h', `${Math.ceil(entry.borderBoxSize?.[0]?.blockSize ?? summary.offsetHeight)}px`);
      }).observe(summary);
    }
    const toggle = $('[data-estimate-toggle]', est.root);
    toggle?.addEventListener('click', () => {
      const open = toggle.getAttribute('aria-expanded') !== 'true';
      toggle.setAttribute('aria-expanded', String(open));
      toggle.textContent = open ? 'Hide' : 'Details';
      summary.classList.toggle('is-expanded', open);
    });

    // "Send with my enquiry" scrolls to the form (its own href) and points out the estimate
    $('[data-estimate-add]', est.root)?.addEventListener('click', () => {
      const field = $('[data-estimate-field]');
      if (field && !field.hidden) setTimeout(() => flash($('.estimate-box', field)), 450);
    });
    updateEstimate();
  }

  function initSelections() {
    if (!form || !packageSelect) return;
    buildFormOptions();
    initEstimator();

    // A package card's "Get started" picks that type in the estimator (its href scrolls there)
    document.addEventListener('click', (e) => {
      const trigger = e.target.closest('[data-select-package]');
      if (!trigger) return;
      setSelect(packageSelect, trigger.dataset.selectPackage, { quiet: true });
    });

    packageSelect.addEventListener('change', () => {
      if (est.types.length) setType(packageSelect.value);
      else syncSelectedCards();
    });

    // Deep links, e.g. ?package=Dynamic%20Applications#contact
    const params = new URLSearchParams(window.location.search);
    if (params.get('package')) setSelect(packageSelect, params.get('package'));
  }

  /* ---------- Enquiry form: validation + submission ---------- */
  function initForm() {
    if (!form) return;
    const status = $('[data-form-status]', form);
    const submitBtn = $('[data-submit]', form);
    const submitLabel = $('[data-submit-label]', form);
    const message = $('#f-message', form);
    const counter = $('[data-char-count]', form);
    const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    const waNumber = CUBE_CONFIG.contact.whatsapp.replace(/\D/g, '');
    const defaultLabel = waNumber ? 'Send on WhatsApp' : 'Send enquiry';
    submitLabel.textContent = defaultLabel;

    const rules = {
      name: (v) => (v.trim().length < 2 ? 'Please enter your name.' : ''),
      email: (v) => (!v.trim() ? 'Please enter your email address.' : !EMAIL_RE.test(v.trim()) ? 'Please enter a valid email address, e.g. name@example.com.' : '')
    };

    function validateField(field) {
      const rule = rules[field.name];
      if (!rule) return true;
      const error = rule(field.value);
      const errorEl = document.getElementById(`${field.id}-err`);
      if (errorEl) errorEl.textContent = error;
      field.setAttribute('aria-invalid', error ? 'true' : 'false');
      return !error;
    }

    Object.keys(rules).forEach((name) => {
      const field = form.elements[name];
      field.addEventListener('blur', () => { if (field.value) validateField(field); });
      field.addEventListener('input', () => { if (field.getAttribute('aria-invalid') === 'true') validateField(field); });
      field.addEventListener('change', () => { if (field.getAttribute('aria-invalid') === 'true') validateField(field); });
    });

    const updateCount = () => { counter.textContent = message.value.length; };
    message.addEventListener('input', updateCount);

    // Where enquiries go decides what the privacy line under the button says
    const { web3formsKey: w3fKey, formspreeEndpoint: fsEndpoint } = CUBE_CONFIG.form;
    const privacy = $('[data-privacy-note]', form);
    if (privacy && !waNumber) {
      const service = w3fKey.trim() ? 'Web3Forms' : fsEndpoint.trim() ? 'Formspree' : '';
      privacy.textContent = service
        ? `We use your details only to reply to this enquiry. It is delivered to our inbox by ${service}, a form-delivery service; this website itself stores nothing.`
        : 'We use your details only to reply to this enquiry. Pressing send opens your email app with your message filled in; nothing is sent until you press Send there.';
    }

    // Spam: a hidden field bots fill in (botcheck), and a time check. People take a few
    // seconds to fill in a form; a submit faster than that gets one polite "please check"
    // instead of being sent, and goes through when pressed again.
    let startedAt = 0;
    form.addEventListener('focusin', () => { startedAt ||= performance.now(); });
    let warnedFast = false;

    function showStatus(type, heading, body = '') {
      status.className = `form-status form-status--${type}`;
      status.innerHTML = `<div><strong></strong>${body ? '<p></p>' : ''}</div>`;
      $('strong', status).textContent = heading;
      if (body) {
        const p = $('p', status);
        if (typeof body === 'string') p.textContent = body;
        else p.append(...body);
      }
      status.hidden = false;
      status.focus({ preventScroll: true });
      status.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'nearest' });
    }

    function emailFallbackNodes(prefix) {
      const email = CUBE_CONFIG.contact.email.trim();
      if (!email) return ['Please try again in a moment.'];
      const link = document.createElement('a');
      link.href = `mailto:${email}`;
      link.textContent = email;
      return [`${prefix} `, link, '.'];
    }

    // The form's fields (cleaned) and the itemised estimate
    function collect() {
      const limits = { name: 100, email: 150, business: 120, message: 3000 };
      const data = {};
      new FormData(form).forEach((value, key) => {
        if (key !== 'botcheck') data[key] = clean(value, limits[key] || 200);
      });
      const e = getEstimate();
      if (e.type) data.package = `${e.type.input.value} — ${e.type.priceText}`;
      const rows = estimateLines(e);
      if (rows.length) {
        data.estimate_items = rows.map(([name, price, cls]) => (cls === 'is-group' ? `${name}:`
          : cls === 'is-note' ? `  ${name} — ${price}` : `${name} — ${price}`)).join('\n');
      }
      if (e.any) data.estimate = estimateText(e) || 'Quoted after a call';
      // For the WhatsApp message: just the plan and the add-ons' names, no prices or breakdown
      data.plan = e.type ? `${e.type.name}${e.custom ? ' (custom)' : ''}` : '';
      data.addons = [
        ...(e.extraPages ? [`${e.extraPages} extra page${e.extraPages === 1 ? '' : 's'}`] : []),
        ...e.picked.filter((o) => o.price !== null || o.monthly || o.percent)
          .map((o) => (o.input.hasAttribute('data-est-hosting') ? 'Hosting' : o.name))
      ].join('\n');
      // ...and the total, add-ons included, e.g. "LKR 123,000+ one-time + LKR 10,000 / mo"
      data.total = e.any ? estimateText(e) || 'Quoted after a call' : '';
      return data;
    }

    // The WhatsApp (or email app) message. Form services get the full itemised estimate instead.
    function summary(data) {
      return [
        `Name: ${data.name}`,
        `Email: ${data.email}`,
        `Business: ${data.business || '—'}`,
        `Plan: ${data.plan || 'Not sure yet'}`,
        ...(data.addons ? ['Add-ons:', ...data.addons.split('\n').map((name) => `• ${name}`)] : []),
        ...(data.total ? [`Estimated total: ${data.total}`] : []),
        `Timeline: ${data.timeline || 'No fixed date'}`,
        ...(data.message ? ['', data.message] : [])
      ].join('\n');
    }

    async function send(data) {
      const { web3formsKey, formspreeEndpoint, subject } = CUBE_CONFIG.form;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);
      try {
        let res;
        if (web3formsKey.trim()) {
          res = await fetch('https://api.web3forms.com/submit', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({ ...data, access_key: web3formsKey.trim(), subject, from_name: 'CobWebZ website', replyto: data.email }),
            signal: controller.signal
          });
        } else {
          res = await fetch(formspreeEndpoint.trim(), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({ ...data, _subject: subject, _replyto: data.email }),
            signal: controller.signal
          });
        }
        const json = await res.json().catch(() => ({}));
        if (!res.ok || json.success === false) throw new Error(json.message || `HTTP ${res.status}`);
      } finally {
        clearTimeout(timeout);
      }
    }

    function resetForm() {
      form.reset();
      resetEstimate();
      updateCount();
      startedAt = 0;
      warnedFast = false;
      $$('[aria-invalid]', form).forEach((f) => f.removeAttribute('aria-invalid'));
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      const fields = Object.keys(rules).map((name) => form.elements[name]);
      const invalid = fields.filter((f) => !validateField(f));
      if (invalid.length) {
        showStatus('error', `Please check ${invalid.length === 1 ? '1 field' : `${invalid.length} fields`} highlighted above.`);
        invalid[0].focus();
        return;
      }

      // Bots fill the hidden field; quietly drop the submission
      if (form.elements.botcheck.value) { resetForm(); return; }

      // Filled in faster than a person types? Ask once; a real visitor just presses again
      if (!warnedFast && (!startedAt || performance.now() - startedAt < 2500)) {
        warnedFast = true;
        showStatus('info', 'Quick check before we send', 'Please make sure your name and email are right, then press the button again.');
        return;
      }

      const data = collect();
      const { web3formsKey, formspreeEndpoint } = CUBE_CONFIG.form;

      // WhatsApp: open a chat with the enquiry written out. Nothing is sent until the visitor
      // presses Send there, so the form keeps its contents in case they need to try again.
      if (waNumber) {
        const text = `*${CUBE_CONFIG.form.subject}*\n\n${summary(data)}`;
        const url = `https://wa.me/${waNumber}?text=${encodeURIComponent(text)}`;
        window.open(url, '_blank', 'noopener');
        downloadEstimatePdf();
        const link = document.createElement('a');
        link.href = url;
        link.target = '_blank';
        link.rel = 'noopener';
        link.textContent = 'Open WhatsApp';
        showStatus('info', 'WhatsApp should now open with your enquiry filled in.',
          ['It has not been sent yet — press Send in WhatsApp to deliver it. Nothing opened? ', link, '.']);
        return;
      }

      if (!web3formsKey.trim() && !formspreeEndpoint.trim()) {
        const email = CUBE_CONFIG.contact.email.trim();
        if (email) {
          const subject = encodeURIComponent(CUBE_CONFIG.form.subject);
          window.location.href = `mailto:${email}?subject=${subject}&body=${encodeURIComponent(summary(data))}`;
          downloadEstimatePdf();
          showStatus('info', 'Your email app should now open with your enquiry filled in.',
            'It has not been sent yet — please press Send in your email app to deliver it.');
        } else {
          console.warn('[CobWebZ] Enquiry form is not connected. Set CUBE_CONFIG.form.web3formsKey or formspreeEndpoint in script.js.');
          showStatus('error', 'Online enquiries are not connected yet.',
            CUBE_CONFIG.contact.phone.trim() || CUBE_CONFIG.contact.whatsapp.trim()
              ? 'Your message was not sent. Please contact us directly using the details on this page.'
              : 'Your message was not sent. Please try again later.');
        }
        return;
      }

      submitBtn.disabled = true;
      submitLabel.textContent = 'Sending…';
      try {
        await send(data);
        await downloadEstimatePdf();
        showStatus('success', `Thanks, ${data.name.split(' ')[0]} — your enquiry has been sent.`,
          `We'll reply to ${data.email} as soon as possible.`);
        resetForm();
      } catch (err) {
        console.error('[CobWebZ] Enquiry failed:', err);
        showStatus('error', 'Sorry, your enquiry could not be sent.',
          emailFallbackNodes('Please try again in a moment, or email us directly at'));
      } finally {
        submitBtn.disabled = false;
        submitLabel.textContent = defaultLabel;
      }
    });
  }

  /* ---------- How we work: one line climbs through the five steps ---------- */
  // Wide screens: the intro sits top left and the steps rise from bottom left to top right.
  // One line runs through their markers: in from the left edge of the screen, dipping into
  // step 1, then an S-curve up to each step after it (flat at every marker, like a stair),
  // and out at the right edge. Narrow screens stack the steps and the line snakes down past
  // them. The path is built from the markers' real positions, so it always runs through
  // them. As you scroll it draws itself in, with a soft glow under it and a bright tip at its
  // end, and each step lights up as the line reaches it. How the scroll drives it:
  //  - pin (wide and tall enough): the section holds still (CSS sticky) while scrolling
  //    draws the line, then lets go a little after it's done
  //  - read (stacked): the tip follows a reading line 70% of the way down the screen
  //  - play (wide but too short to hold still): it draws itself in once it's in view
  //  - still (reduced motion): drawn in full from the start
  // The drawn amount eases toward its goal, so the line glides instead of stepping with the
  // wheel. --p (0…1, how much is drawn) on the section and each step's --at (where the line
  // reaches its marker, on the same scale) drive the rest in style.css.
  function initProcess() {
    const stage = $('[data-process]');
    const pin = stage?.closest('.process__pin');
    const section = stage?.closest('.section');
    if (!stage || !pin || !section) return;
    const steps = $$('.process__step', stage);
    const nodes = steps.map((s) => $('.process__node', s));
    const ink = $('.process__ink', pin);
    const glow = $('.process__glow', pin);
    const guide = $('.process__guide', pin);
    const tip = $('.process__tip', pin);
    const grad = $('#process-grad', pin);
    if (!steps.length || nodes.some((n) => !n) || !ink || !tip) return;
    const svgs = $$('svg.process__line', pin);
    const wide = window.matchMedia('(min-width: 1100px)');
    const clamp01 = (v) => Math.min(1, Math.max(0, v));
    // Where an element sits inside the pinned box, ignoring transforms
    const offsetIn = (el) => {
      let x = 0;
      let y = 0;
      for (let n = el; n && n !== pin; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; }
      return { x, y };
    };

    let mode = 'read';
    let line = null; // samples along the path: x, y and the length up to each
    let at = []; // the length at which the line reaches each marker
    let shown = 0;
    let played = 0; // play mode's goal, which holds until the steps leave the screen
    let drawn = -1;

    // Finds where v falls in a rising list: the two samples either side and how far between
    const search = (arr, v) => {
      let lo = 0;
      let hi = arr.length - 1;
      if (v <= arr[lo]) return [lo, lo, 0];
      if (v >= arr[hi]) return [hi, hi, 0];
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (arr[mid] < v) lo = mid; else hi = mid;
      }
      return [lo, hi, (v - arr[lo]) / (arr[hi] - arr[lo] || 1)];
    };
    const pointAt = (l) => {
      const [i, j, f] = search(line.ls, l);
      return [line.xs[i] + (line.xs[j] - line.xs[i]) * f, line.ys[i] + (line.ys[j] - line.ys[i]) * f];
    };
    const lengthAtY = (y) => {
      const [i, j, f] = search(line.ys, y);
      return line.ls[i] + (line.ls[j] - line.ls[i]) * f;
    };

    function measure() {
      const W = pin.clientWidth;
      const H = pin.clientHeight;
      if (!W || !H) return;
      mode = reduceMotion.matches ? 'still'
        : getComputedStyle(pin).position === 'sticky' ? 'pin'
          : wide.matches ? 'play' : 'read';
      svgs.forEach((svg) => svg.setAttribute('viewBox', `0 0 ${W} ${H}`));
      const pts = nodes.map((n) => {
        const o = offsetIn(n);
        return [o.x + n.offsetWidth / 2, o.y + n.offsetHeight / 2];
      });

      // Each stretch is a cubic Bézier, as [x0, y0, cx1, cy1, cx2, cy2, x1, y1]
      const segs = [];
      if (wide.matches) {
        // flat at every marker, so each climb between them is an S
        const route = [[0, pts[0][1] - 90], ...pts, [W, pts[pts.length - 1][1] - 36]];
        for (let i = 1; i < route.length; i++) {
          const [ax, ay] = route[i - 1];
          const [bx, by] = route[i];
          const k = (bx - ax) / 2;
          segs.push([ax, ay, ax + k, ay, bx - k, by, bx, by]);
        }
      } else {
        // down past the markers, each stretch bowing out to the other side from the last
        const x = pts[0][0];
        const lastStep = steps[steps.length - 1];
        const end = offsetIn(lastStep).y + lastStep.offsetHeight;
        const route = [[x, pts[0][1] - 64], ...pts, [x, Math.max(end, pts[pts.length - 1][1] + 64)]];
        for (let i = 1; i < route.length; i++) {
          const [ax, ay] = route[i - 1];
          const [bx, by] = route[i];
          const bow = i % 2 ? 15 : -15;
          const k = (by - ay) * 0.36;
          segs.push([ax, ay, ax + bow, ay + k, bx + bow, by - k, bx, by]);
        }
      }

      // The path, plus samples along it to place the tip and find where each marker falls
      const r = (n) => Math.round(n * 10) / 10;
      let d = `M${r(segs[0][0])} ${r(segs[0][1])}`;
      const xs = [];
      const ys = [];
      const ls = [];
      let len = 0;
      at = [];
      segs.forEach((s, si) => {
        d += `C${s.slice(2).map(r).join(' ')}`;
        for (let j = si ? 1 : 0; j <= 40; j++) {
          const t = j / 40;
          const u = 1 - t;
          const a = u * u * u;
          const b = 3 * u * u * t;
          const c = 3 * u * t * t;
          const e = t * t * t;
          const x = a * s[0] + b * s[2] + c * s[4] + e * s[6];
          const y = a * s[1] + b * s[3] + c * s[5] + e * s[7];
          if (xs.length) len += Math.hypot(x - xs[xs.length - 1], y - ys[ys.length - 1]);
          xs.push(x);
          ys.push(y);
          ls.push(len);
        }
        if (si < nodes.length) at.push(len); // stretch si ends at marker si
      });
      line = { xs, ys, ls, len: len || 1 };
      [ink, glow, guide].forEach((p) => p?.setAttribute('d', d));
      if (grad) {
        // the colour runs along the line: left to right, or top to bottom when stacked
        const [x1, y1, x2, y2] = wide.matches ? [0, 0, W, 0] : [0, ys[0], 0, ys[ys.length - 1]];
        grad.setAttribute('x1', x1);
        grad.setAttribute('y1', y1);
        grad.setAttribute('x2', x2);
        grad.setAttribute('y2', y2);
      }
      steps.forEach((step, i) => step.style.setProperty('--at', (at[i] / line.len).toFixed(4)));
      drawn = -1;
      wake();
    }

    // How much of the line the scroll position asks for
    function goal() {
      if (mode === 'still') return 1;
      const vh = window.innerHeight;
      if (mode === 'pin') {
        // from just before the section sticks to most of the way through its hold
        const box = section.getBoundingClientRect();
        const run = Math.max(1, box.height - vh);
        return clamp01((vh * 0.2 - box.top) / (vh * 0.2 + run * 0.85));
      }
      if (mode === 'play') {
        const box = stage.getBoundingClientRect();
        if (box.top > vh) played = 0; // back below the screen: ready to play again
        else if (box.top < vh * 0.5) played = 1;
        return played;
      }
      // read: the tip sits where the line crosses 70% of the way down the screen
      return lengthAtY(vh * 0.7 - pin.getBoundingClientRect().top) / line.len;
    }

    function render() {
      const v = Math.round(shown * 10000) / 10000;
      if (v === drawn) return;
      drawn = v;
      const off = (1 - v).toFixed(4);
      ink.style.strokeDashoffset = off;
      if (glow) glow.style.strokeDashoffset = off;
      section.style.setProperty('--p', v.toFixed(4));
      const l = v * line.len;
      const [x, y] = pointAt(l);
      tip.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
      tip.classList.toggle('is-on', v > 0.002 && v < 0.998);
      steps.forEach((step, i) => step.classList.toggle('is-reached', l >= at[i] - 1));
    }

    let frame = 0;
    let last = 0;
    function tick(now) {
      frame = 0;
      if (!line) return;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      const target = goal();
      if (mode === 'play') {
        // drawn at an even pace, about two and a half seconds end to end
        const step = dt / 2.4;
        shown = Math.abs(target - shown) <= step ? target : shown + Math.sign(target - shown) * step;
      } else {
        shown += (target - shown) * (1 - Math.exp(-dt * 4.5));
        if (mode === 'still' || Math.abs(target - shown) < 0.0005) shown = target;
      }
      render();
      if (shown !== target) frame = requestAnimationFrame(tick);
      else last = 0;
    }
    function wake() { if (!frame) frame = requestAnimationFrame(tick); }

    measure();
    window.addEventListener('scroll', wake, { passive: true });
    new ResizeObserver(measure).observe(pin);
    wide.addEventListener('change', measure);
    reduceMotion.addEventListener('change', measure);
    document.fonts?.ready.then(measure);
  }

  /* ---------- The studio: the founder card, from CUBE_CONFIG.founder ---------- */
  function initFounder() {
    const card = $('[data-founder]');
    const f = CUBE_CONFIG.founder || {};
    const name = (f.name || '').trim();
    if (!card || !name) return;
    $('[data-founder-name]', card).textContent = name;
    $('[data-founder-role]', card).textContent = (f.role || '').trim();
    $('[data-founder-bio]', card).textContent = (f.bio || '').trim();
    const photo = $('[data-founder-photo]', card);
    if (f.photo && /^[\w./-]+\.(webp|jpe?g|png|avif)$/i.test(f.photo)) {
      const img = document.createElement('img');
      img.src = f.photo;
      img.alt = '';
      img.loading = 'lazy';
      img.decoding = 'async';
      photo.append(img);
    } else {
      const mono = document.createElement('span');
      mono.className = 'founder__monogram';
      mono.textContent = name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
      photo.append(mono);
    }
    const link = $('[data-founder-link]', card);
    if (link && /^https:\/\//i.test(f.link || '')) {
      link.href = f.link;
      $('[data-founder-link-label]', link).textContent = f.linkLabel || 'Profile';
      link.hidden = false;
    }
    card.hidden = false;
  }

  /* ---------- The studio: the story lights up as it scrolls past ---------- */
  // On wide screens the heading and chapter index stay put (CSS sticky) while the story
  // scrolls beside them. On each scroll frame, while the section is near the screen:
  //  - the active chapter is the last one whose top has risen past 45% of the way down the
  //    screen (is-active, and aria-current on its index link); a chapter gets is-seen once
  //    its top comes up past 85%, which draws its icon
  //  - --sp: how far that 45% line is through the chapters, for the index rail
  //  - --m: each marked phrase of the opening statement, 0 at 85% down the screen to 1 at 55%
  //  - --pp: where the principle row's middle is, -1 (a screen below the middle) to 1 (above)
  // The numbers ease toward those goals, so they glide instead of stepping with the wheel.
  // With reduced motion they're set straight to their goals, and the phrases show done.
  function initStudio() {
    const root = $('[data-studio]');
    if (!root) return;
    const chapters = $$('[data-chapter]', root);
    const links = $$('[data-chapter-link]', root);
    const index = $('[data-studio-index]', root);
    const marks = $$('[data-mark]', root);
    const row = $('[data-principles]', root);
    const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
    const now = { sp: 0, pp: 0, m: marks.map(() => 0) };
    let active = -2;
    let near = false;
    let frame = 0;
    let last = 0;

    function setActive(i) {
      if (i === active) return;
      active = i;
      chapters.forEach((c, j) => c.classList.toggle('is-active', j === i));
      links.forEach((a, j) => {
        if (j === i) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
    }

    function tick(t) {
      frame = 0;
      const dt = last ? Math.min(0.05, (t - last) / 1000) : 1 / 60;
      last = t;
      const vh = window.innerHeight;
      const focus = vh * 0.45;
      const still = reduceMotion.matches;
      // Read everything first, then write, so the browser lays the page out once per frame
      const boxes = chapters.map((c) => c.getBoundingClientRect());
      const tops = marks.map((m) => m.getBoundingClientRect().top);
      const band = row?.getBoundingClientRect();
      let i = -1;
      boxes.forEach((b, j) => { if (b.top <= focus) i = j; });
      const goal = {
        sp: boxes.length ? clamp((focus - boxes[0].top) / Math.max(1, boxes[boxes.length - 1].bottom - boxes[0].top), 0, 1) : 0,
        pp: band ? clamp((vh / 2 - (band.top + band.height / 2)) / vh, -1, 1) : 0,
        m: tops.map((top) => (still ? 1 : clamp((vh * 0.85 - top) / (vh * 0.3), 0, 1)))
      };
      const k = still ? 1 : 1 - Math.exp(-dt * 8);
      let moving = false;
      const ease = (from, to) => {
        const v = from + (to - from) * k;
        if (Math.abs(to - v) < 0.0005) return to;
        moving = true;
        return v;
      };
      now.sp = ease(now.sp, goal.sp);
      now.pp = ease(now.pp, goal.pp);
      now.m = now.m.map((v, j) => ease(v, goal.m[j]));

      setActive(i);
      boxes.forEach((b, j) => { if (b.top < vh * 0.85) chapters[j].classList.add('is-seen'); });
      index?.style.setProperty('--sp', now.sp.toFixed(4));
      row?.style.setProperty('--pp', now.pp.toFixed(4));
      marks.forEach((m, j) => m.style.setProperty('--m', now.m[j].toFixed(3)));
      if (moving) frame = requestAnimationFrame(tick);
      else last = 0;
    }
    const wake = () => { if (near && !frame) frame = requestAnimationFrame(tick); };

    // Only works while the section is within half a screen of being visible
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => { near = entry.isIntersecting; wake(); }, { rootMargin: '50% 0px' }).observe(root);
    } else {
      near = true;
    }
    window.addEventListener('scroll', wake, { passive: true });
    window.addEventListener('resize', wake);
    reduceMotion.addEventListener('change', wake);
    wake();
  }

  /* ---------- Testimonials: real ones only, from CUBE_CONFIG.testimonials ---------- */
  function initTestimonials() {
    const section = $('[data-testimonials]');
    const list = $('[data-testimonials-list]');
    if (!section || !list) return;
    const items = (CUBE_CONFIG.testimonials || []).filter((t) => t && t.quote && t.name);
    if (!items.length) return;
    list.replaceChildren(...items.map((t, i) => {
      const fig = document.createElement('figure');
      fig.className = 'testimonial reveal';
      fig.style.setProperty('--delay', `${(i % 3) * 90}ms`);
      const quote = document.createElement('blockquote');
      const p = document.createElement('p');
      p.textContent = String(t.quote).trim();
      quote.append(p);
      const cap = document.createElement('figcaption');
      const avatar = document.createElement('span');
      avatar.className = 'testimonial__avatar';
      avatar.setAttribute('aria-hidden', 'true');
      avatar.textContent = String(t.name).trim()[0].toUpperCase();
      const who = document.createElement('span');
      const name = document.createElement('span');
      name.className = 'testimonial__name';
      name.textContent = String(t.name).trim();
      who.append(name, [t.role, t.company].filter(Boolean).join(', '));
      cap.append(avatar, who);
      if (t.source) {
        const src = document.createElement('span');
        src.className = 'testimonial__source';
        if (/^https:\/\//i.test(t.url || '')) {
          const a = document.createElement('a');
          a.href = t.url;
          a.target = '_blank';
          a.rel = 'noopener';
          a.textContent = t.source;
          src.append(a);
        } else src.textContent = t.source;
        cap.append(src);
      }
      fig.append(quote, cap);
      return fig;
    }));
    section.hidden = false;
  }

  // First, only what the first screen needs, so the hero starts animating (and paints) as
  // soon as possible.
  applyConfig();
  initFounder();
  initTestimonials(); // before initSplitText and initMotion, so a filled section animates in like the rest
  initHeroBrand();
  initSplitText(); // before initMotion, so the words exist when the hero starts animating
  initActiveNav();
  initHeaderScroll();
  initMenu();
  initMotion();
  initAnchorSeamFlash();
  initSmoothScroll();

  // Then everything further down the page, a few at a time in short separate tasks, so the
  // browser can paint and respond in between (one long start-up task would block both).
  const later = [
    initHeroField, initHeroScroll, initScrollEffects, initWorkPreviews, initMarquees,
    initCursorBadge, initMagnetic, initProcess, initStudio, initSelections, initForm, initCopy
  ];
  const nextTask = (fn) => (window.scheduler?.postTask ? scheduler.postTask(fn, { priority: 'user-visible' }) : setTimeout(fn, 0));
  const runLater = () => {
    const start = performance.now();
    while (later.length && performance.now() - start < 12) later.shift()();
    if (later.length) nextTask(runLater);
  };
  nextTask(runLater);
})();
