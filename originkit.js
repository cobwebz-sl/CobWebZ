/* =========================================================================
   CobWebZ × Originkit — motion primitives (Obsidian Studio Edition)
   Plain-JavaScript ports with zero third-party dependencies, tailored for
   obsidian surfaces, glass refraction, and restrained motion:
     [data-glow-border]  subtle specular light arc tracking element perimeter
     [data-scramble]     editorial glyph decode on view / pointer focus
     [data-tilt]         physical 3D card press and rim light reflection
     [data-dot-tabs]     ballistic dot indicator across interactive groups
     [data-spotlight]    pointer-tracked obsidian surface luminescence
     window.CobwebzKit.roll(el, text)  odometer digit strips
   ========================================================================= */
(() => {
  'use strict';

  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  /* ---------- Obsidian Surface Spotlight ---------- */
  // Pointer-tracked radial luminance baked directly via custom CSS variables
  // (--sx, --sy) on dark panels — zero pseudo-element collisions with Tilt.
  function initSpotlight(el) {
    if (!finePointer.matches || reduceMotion.matches) return;
    if (el.classList.contains('price--featured')) return;
    el.classList.add('has-spotlight');
    let raf = 0;
    let cx = '50%';
    let cy = '50%';
    const apply = () => {
      raf = 0;
      el.style.setProperty('--sx', cx);
      el.style.setProperty('--sy', cy);
    };
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      cx = `${(((e.clientX - r.left) / Math.max(1, r.width)) * 100).toFixed(1)}%`;
      cy = `${(((e.clientY - r.top) / Math.max(1, r.height)) * 100).toFixed(1)}%`;
      el.classList.add('is-lit');
      if (!raf) raf = requestAnimationFrame(apply);
    }, { passive: true });
    el.addEventListener('pointerleave', () => {
      el.classList.remove('is-lit');
    }, { passive: true });
  }

  /* ---------- Scramble Text ---------- */
  const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const LOWER = 'abcdefghijklmnopqrstuvwxyz';
  function initScramble(el) {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.textContent.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP),
    });
    let node = null;
    for (let n = walker.nextNode(); n; n = walker.nextNode()) node = n;
    if (!node) return;
    let running = false;
    const play = () => {
      if (running || reduceMotion.matches) return;
      const final = node.textContent;
      running = true;
      el.style.width = `${el.getBoundingClientRect().width}px`;
      const chars = [...final];
      const settle = chars.map((ch, i) => 160 + i * (400 / Math.max(1, chars.length)) + Math.random() * 110);
      const t0 = performance.now();
      let lastSwap = 0;
      const step = (now) => {
        const t = now - t0;
        if (now - lastSwap > 45) {
          lastSwap = now;
          node.textContent = chars.map((ch, i) => {
            if (t >= settle[i] || !/[A-Za-z]/.test(ch)) return ch;
            const pool = ch === ch.toLowerCase() ? LOWER : UPPER;
            return pool[Math.floor(Math.random() * pool.length)];
          }).join('');
        }
        if (t < Math.max(...settle) + 20) { requestAnimationFrame(step); return; }
        node.textContent = final;
        el.style.width = '';
        running = false;
      };
      requestAnimationFrame(step);
    };
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        setTimeout(play, 220);
      }, { threshold: 0.6 });
      io.observe(el);
    }
    if (finePointer.matches) el.addEventListener('pointerenter', play);
  }

  /* ---------- Tilt ---------- */
  function initTilt(card) {
    if (!finePointer.matches || reduceMotion.matches) return;
    card.classList.add('ok-tilt');
    const MAX = Number(card.dataset.tilt) || 5;
    const pos = { x: 0, y: 0, vx: 0, vy: 0, lit: 0, vl: 0 };
    const goal = { x: 0, y: 0, lit: 0 };
    let frame = 0;
    const tick = () => {
      frame = 0;
      for (const [k, v] of [['x', 'vx'], ['y', 'vy'], ['lit', 'vl']]) {
        pos[v] = (pos[v] + (goal[k] - pos[k]) * 0.14) * 0.72;
        pos[k] += pos[v];
      }
      const rx = (-pos.y * MAX).toFixed(3);
      const ry = (pos.x * MAX).toFixed(3);
      card.style.transform = `perspective(960px) translateZ(${(-6 * pos.lit).toFixed(2)}px) rotateX(${rx}deg) rotateY(${ry}deg)`;
      card.style.setProperty('--tx', `${((pos.x + 1) * 50).toFixed(1)}%`);
      card.style.setProperty('--ty', `${((pos.y + 1) * 50).toFixed(1)}%`);
      card.style.setProperty('--tl', pos.lit.toFixed(3));
      const still = Math.abs(goal.x - pos.x) + Math.abs(goal.y - pos.y) + Math.abs(goal.lit - pos.lit) < 0.002 &&
        Math.abs(pos.vx) + Math.abs(pos.vy) + Math.abs(pos.vl) < 0.002;
      if (!still) frame = requestAnimationFrame(tick);
      else if (!goal.lit) card.style.transform = '';
    };
    const wake = () => { if (!frame) frame = requestAnimationFrame(tick); };
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      goal.x = clamp(((e.clientX - r.left) / Math.max(1, r.width)) * 2 - 1, -1, 1);
      goal.y = clamp(((e.clientY - r.top) / Math.max(1, r.height)) * 2 - 1, -1, 1);
      goal.lit = 1;
      wake();
    });
    card.addEventListener('pointerleave', () => { goal.x = goal.y = goal.lit = 0; wake(); });
  }

  /* ---------- Bouncing Dot Tabs ---------- */
  function initDotTabs(group) {
    const tabs = $$('[aria-pressed]', group);
    if (!tabs.length) return;
    group.classList.add('ok-dot-tabs');
    const dot = document.createElement('span');
    dot.className = 'ok-dot';
    dot.setAttribute('aria-hidden', 'true');
    group.append(dot);
    let current = null;
    const spot = (tab) => ({ x: tab.offsetLeft + 13, y: tab.offsetTop + tab.offsetHeight / 2 });
    const place = (p) => { dot.style.translate = `${p.x.toFixed(1)}px ${p.y.toFixed(1)}px`; };
    function go(tab, animate) {
      if (!tab) return;
      const to = spot(tab);
      const from = current ? spot(current) : to;
      current = tab;
      dot.getAnimations().forEach((a) => a.cancel());
      place(to);
      if (!animate || reduceMotion.matches || (from.x === to.x && from.y === to.y)) return;
      const dist = Math.hypot(to.x - from.x, to.y - from.y);
      const H = clamp(22 + dist * 0.16, 22, 70);
      const N = 16;
      const frames = [];
      for (let i = 0; i <= N; i++) {
        const t = i / N;
        const x = from.x + (to.x - from.x) * t;
        const y = from.y + (to.y - from.y) * t - H * 4 * t * (1 - t);
        const air = Math.sin(t * Math.PI);
        const sy = i === 0 || i === N ? 1 : 1 + 0.3 * air;
        const sx = 1 / sy;
        frames.push({ translate: `${x.toFixed(1)}px ${y.toFixed(1)}px`, scale: `${sx.toFixed(3)} ${sy.toFixed(3)}`, offset: t });
      }
      dot.animate(frames, { duration: clamp(380 + dist * 0.6, 420, 640), easing: 'linear' }).finished.then(() => {
        dot.animate([{ scale: '1.25 0.75' }, { scale: '0.92 1.08' }, { scale: '1 1' }], { duration: 220, easing: 'ease-out' });
      }).catch(() => {});
    }
    const active = () => tabs.find((t) => t.getAttribute('aria-pressed') === 'true');
    go(active(), false);
    new MutationObserver(() => { const t = active(); if (t !== current) go(t, true); })
      .observe(group, { attributes: true, subtree: true, attributeFilter: ['aria-pressed'] });
    if ('ResizeObserver' in window) {
      new ResizeObserver(() => { if (current) place(spot(current)); }).observe(group);
    }
    document.fonts?.ready.then(() => { if (current) place(spot(current)); });
  }

  /* ---------- Rolling Counter ---------- */
  function roll(el, text) {
    el.dataset.value = text;
    let sr = el.querySelector(':scope > .sr-only');
    let vis = el.querySelector(':scope > .ok-roll');
    if (!sr || !vis) {
      el.textContent = '';
      sr = document.createElement('span');
      sr.className = 'sr-only';
      vis = document.createElement('span');
      vis.className = 'ok-roll';
      vis.setAttribute('aria-hidden', 'true');
      el.append(sr, vis);
    }
    sr.textContent = text;
    const chars = [...text];
    const old = [...vis.children];
    const cells = chars.map((ch, i) => {
      const fromRight = chars.length - 1 - i;
      const prev = old[old.length - 1 - fromRight];
      const digit = /\d/.test(ch);
      if (prev && digit && prev.classList.contains('ok-roll__d')) return prev;
      const span = document.createElement('span');
      if (digit) {
        span.className = 'ok-roll__d';
        span.style.setProperty('--d', '0');
        span.append(document.createElement('i'));
      } else {
        span.className = 'ok-roll__c';
        span.dataset.c = ch;
      }
      return span;
    });
    vis.replaceChildren(...cells);
    cells.forEach((span, i) => {
      if (!span.classList.contains('ok-roll__d')) return;
      span.style.setProperty('--delay', `${(cells.length - 1 - i) * 45}ms`);
      const d = chars[i];
      if (span.style.getPropertyValue('--d') !== d) {
        void span.offsetWidth;
        span.style.setProperty('--d', d);
      }
    });
  }
  window.CobwebzKit = { roll };

  $$('[data-scramble]').forEach(initScramble);
  $$('[data-tilt]').forEach(initTilt);
  $$('[data-dot-tabs]').forEach(initDotTabs);
  $$('[data-spotlight], .work-card, .project, .estimator, .est-step, .studio__chapter, .contact__aside, .enquiry, .case-feature, .price:not(.price--featured), .faq__item, .channel').forEach(initSpotlight);

  const total = document.querySelector('[data-estimate-total]');
  if (total && total.dataset.value === undefined) roll(total, total.textContent.trim());
})();
