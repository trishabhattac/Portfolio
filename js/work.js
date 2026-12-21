// Section 3 · Work: me at my laptop, and what's on it.
// On big screens the section pins and scrolling drives one story: the lid opens, the
// laptop screen grows until it fills the window, the Zifo windows pop up one by one
// (their numbers counting), the desktop swaps to the thesis and certifications, and
// then the screen shrinks back into the laptop and the page carries on.
// On phones, small windows and reduced motion the screen is simply a dark block in
// the page under me, and its windows pop in as they scroll into view.
// Clicking a window opens its story in a little app window (a <dialog>).

import { svgNode, part, fillDoodles, fillSVG } from './inline-svg.js';

// the laptop screen inside trisha-laptop.svg (viewBox 0 0 480 700)
const VB = { w: 480, h: 700 };
const SCREEN = { left: 198, top: 400, right: 294, bottom: 468, hinge: '246 468' };
const LID = { shut: 0.04, crack: 0.35, peek: 0.6, open: 1 };
const BIG = '(min-width: 900px) and (min-height: 600px)';
const SVGNS = 'http://www.w3.org/2000/svg';
const BIG_CURSOR = { x: 330, y: 160 }; // where the single cursor sits in l7-39-clicks.svg
const rand = (a, b) => a + Math.random() * (b - a);
const fmt = (v) => Math.round(v).toLocaleString('en-GB');

export async function initWork({ reduce, gsap, ScrollTrigger }) {
  const sec = document.querySelector('.mc');
  const charBox = sec.querySelector('.mc__char');
  const noteText = sec.querySelector('.mc__note-text');
  const screen = sec.querySelector('.screen');
  const cards = [...screen.querySelectorAll('.proj')];
  const tabs = [...screen.querySelectorAll('.menubar__tab')];
  const panels = tabs.map((t) => screen.querySelector(t.getAttribute('href')));

  fillDoodles(sec.querySelector('.mc__note'));
  setUpStoryWindow({ reduce, gsap });
  startClock(screen.querySelector('.menubar__clock'));
  setUpFolders(screen);

  const mark = (i) => tabs.forEach((t, k) => (k === i ? t.setAttribute('aria-current', 'true') : t.removeAttribute('aria-current')));

  // ---- me, with the laptop lid split out so it can open and close ----
  const svg = await svgNode('assets/character/trisha-laptop.svg');
  const prop = part(svg, 'prop');
  const lid = document.createElementNS(SVGNS, 'g');
  lid.setAttribute('data-part', 'screen');
  [...prop.children].slice(2).forEach((n) => lid.append(n)); // [0,1] = keyboard base
  // solid backing: the pencil filter leaves the screen see-through
  const backing = document.createElementNS(SVGNS, 'path');
  backing.setAttribute('d', 'M206 400 L290 400 L296 468 L196 468 Z');
  backing.setAttribute('fill', '#231C1C');
  lid.prepend(backing);
  prop.append(lid);
  charBox.querySelector('noscript')?.remove();
  charBox.append(svg);
  // the lid hinges on its bottom edge (plain CSS: GSAP's SVG origin maths misfires on a runtime group)
  lid.style.transformOrigin = SCREEN.hinge.replace(' ', 'px ') + 'px';
  const lidState = { open: LID.peek };
  const drawLid = () => { lid.style.transform = `scaleY(${lidState.open})`; };
  drawLid();

  // eyes on the laptop, and the odd blink
  ['l', 'r'].forEach((s) => { part(svg, `pupil-${s}`).style.transform = 'translate(-8px, 7px)'; });
  (function blink() {
    ['l', 'r'].forEach((s) => {
      const g = part(svg, `eye-${s}`);
      g.style.transition = 'transform .08s';
      g.style.transform = 'scaleY(.08)';
      setTimeout(() => { g.style.transform = ''; }, 110);
    });
    setTimeout(blink, rand(2800, 6000));
  })();

  await Promise.all([
    ...[...screen.querySelectorAll('[data-art]')].map((el) => fillSVG(el, `assets/projects/${el.dataset.art}.svg`)),
    ...[...screen.querySelectorAll('[data-dock-icon]')].map((el) => fillSVG(el, `assets/dock/${el.dataset.dockIcon}.svg`)),
    ...[...screen.querySelectorAll('[data-badge]')].map((el) => fillSVG(el, 'assets/badges/cert-badge.svg')),
  ]);

  // in the page: the menu bar marks whichever folder you're looking at
  const markInView = () => {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) mark(panels.indexOf(e.target)); });
    }, { rootMargin: '-45% 0px -45% 0px' });
    panels.forEach((p) => io.observe(p));
    return () => io.disconnect();
  };

  if (!gsap || !ScrollTrigger || reduce) { markInView(); return; } // numbers already read their final values

  const counters = new Map(cards.map((card) => [card, counter(card, gsap)]));
  const l7 = cards.find((c) => c.dataset.proj === 'l7');

  const mm = gsap.matchMedia();
  mm.add({ big: BIG, small: `not all and ${BIG}` }, (ctx) => {
    if (ctx.conditions.big) return pinned();
    // ---- in the page: each window pops up and counts as it scrolls into view ----
    const stopMarking = markInView();
    lidState.open = LID.peek; drawLid();
    cards.forEach((card) => gsap.set(card, { y: 40, opacity: 0 }));
    const collapse = l7 ? cursorCollapse(l7, gsap) : null;
    const io = new IntersectionObserver((entries) => {
      entries.filter((e) => e.isIntersecting).forEach((e, i) => {
        io.unobserve(e.target);
        const delay = i * 0.1;
        gsap.to(e.target, { y: 0, opacity: 1, delay, duration: 0.6, ease: 'back.out(1.4)', clearProps: 'transform,opacity' });
        counters.get(e.target).play(delay + 0.3);
        if (e.target === l7) collapse.restart(true);
      });
    }, { threshold: 0.3 });
    cards.forEach((card) => io.observe(card));
    return () => { io.disconnect(); stopMarking(); collapse?.progress(1).kill(); };
  });

  // ---- big screens: the scroll story ----
  function pinned() {
    sec.classList.add('is-pinned');
    noteText.innerHTML = 'keep scrolling<br><small>I’ll open it up</small>';
    const desk = screen.querySelector('.desk');
    const chrome = [screen.querySelector('.menubar'), screen.querySelector('.desk__hint'), screen.querySelector('.dock')];
    const [exp, proj] = panels;
    const folder = (p) => p.querySelector('.folder');
    const badges = [...proj.querySelectorAll('.badge, .certs .folder__name')];
    const around = [sec.querySelector('.work__head'), sec.querySelector('.mc__note'), sec.querySelector('.orns')];
    lidState.open = LID.crack; drawLid();

    // where the laptop screen sits, in section (= window, while pinned) coordinates.
    // Offsets ignore transforms, so this is right whatever the zoom is doing.
    let G;
    const measure = () => {
      const stage = charBox.offsetParent;
      const k = charBox.offsetHeight / VB.h;
      const x0 = stage.offsetLeft + charBox.offsetLeft;
      const y0 = stage.offsetTop + charBox.offsetTop;
      const box = { l: x0 + SCREEN.left * k, t: y0 + SCREEN.top * k, r: x0 + SCREEN.right * k, b: y0 + SCREEN.bottom * k };
      const vw = sec.clientWidth;
      const vh = sec.clientHeight;
      const ox = (box.l + box.r) / 2;
      const oy = (box.t + box.b) / 2;
      G = { ...box, vw, vh, ox, oy, S: Math.max(vw / (box.r - box.l), vh / (box.b - box.t)) * 1.04 };
      gsap.set(charBox, { transformOrigin: `${ox - x0}px ${oy - y0}px` });
    };

    // one number, p, drives both me zooming in and the screen growing, so the drawn laptop
    // and the real screen stay glued together
    const zoom = { p: 0 };
    const drawZoom = () => {
      const { p } = zoom;
      const S = 1 + (G.S - 1) * p;
      const tx = (G.vw / 2 - G.ox) * p;
      const ty = (G.vh / 2 - G.oy) * p;
      charBox.style.transform = p ? `translate(${tx}px, ${ty}px) scale(${S})` : '';
      charBox.classList.toggle('is-zooming', p > 0);
      const at = (v, o) => o + (v - o) * S;
      const L = at(G.l, G.ox) + tx; const R = at(G.r, G.ox) + tx;
      const T = at(G.t, G.oy) + ty; const B = at(G.b, G.oy) + ty;
      const round = 6 * (1 - p) * S;
      screen.style.clipPath = `inset(${Math.max(0, T)}px ${Math.max(0, G.vw - R)}px ${Math.max(0, G.vh - B)}px ${Math.max(0, L)}px round ${round}px)`;
      screen.style.visibility = p > 0.002 ? 'visible' : 'hidden';
    };
    measure(); drawZoom();

    gsap.set(chrome, { autoAlpha: 0 });
    gsap.set(proj, { autoAlpha: 0, y: 30 });
    gsap.set([folder(exp), folder(proj), ...badges], { autoAlpha: 0, y: 16 });
    gsap.set(cards, { autoAlpha: 0, y: 60, scale: 0.92 });
    cards.forEach((c) => counters.get(c).reset());
    const collapse = l7 ? cursorCollapse(l7, gsap) : null;

    // The windows, numbers and stickers don't follow the scroll bar: once you scroll past their
    // spot they play out in full on their own, so stopping mid-way never leaves a number half-counted.
    // Scroll back above the spot and they tuck away again, ready to replay.
    const beats = [];
    const beat = (t, show, hide) => beats.push({ t, show, hide, on: false });
    const windowBeat = (card, t) => beat(t, () => {
      gsap.to(card, { autoAlpha: 1, y: 0, scale: 1, duration: 0.5, ease: 'back.out(1.5)', overwrite: true });
      counters.get(card).play(0.25);
      if (card === l7) collapse.delay(0.5).restart(true);
    }, () => {
      gsap.to(card, { autoAlpha: 0, y: 60, scale: 0.92, duration: 0.25, overwrite: true });
      counters.get(card).reset();
      if (card === l7) collapse.pause(0);
    });
    const playBeats = (time) => beats.forEach((b) => {
      const on = time >= b.t;
      if (on !== b.on) { b.on = on; (on ? b.show : b.hide)(); }
    });
    const tl = gsap.timeline({ defaults: { ease: 'none' } });
    tl.to(lidState, { open: LID.open, duration: 0.5, ease: 'power1.out', onUpdate: drawLid })
      .to(around, { autoAlpha: 0, duration: 0.3 }, 0.3) // the heading and doodles step aside
      .to(zoom, { p: 1, duration: 1.2, ease: 'power2.in', onUpdate: drawZoom }, 0.3)
      .to(chrome, { autoAlpha: 1, duration: 0.3 }, 1.35)
      .addLabel('open', 1.5)
      .to(folder(exp), { autoAlpha: 1, y: 0, duration: 0.3 }, 1.55);
    // the four Zifo windows, one after another
    const zifo = cards.filter((c) => exp.contains(c));
    zifo.forEach((card, i) => {
      const t = 1.75 + i * 0.55;
      windowBeat(card, t);
    });
    // swap the desktop: the thesis and the certifications
    const swap = 1.75 + zifo.length * 0.55 + 0.5;
    tl.to(exp, { autoAlpha: 0, y: -30, duration: 0.35 }, swap)
      .to(proj, { autoAlpha: 1, y: 0, duration: 0.35 }, swap + 0.2)
      .addLabel('projects', swap + 0.3)
      .to(folder(proj), { autoAlpha: 1, y: 0, duration: 0.3 }, swap + 0.4);
    cards.filter((c) => proj.contains(c)).forEach((card) => {
      windowBeat(card, swap + 0.55);
    });
    beat(swap + 1.0,
      () => gsap.to(badges, { autoAlpha: 1, y: 0, duration: 0.4, stagger: 0.15, ease: 'back.out(2)', overwrite: true }),
      () => gsap.to(badges, { autoAlpha: 0, y: 16, duration: 0.2, overwrite: true }));
    // and close it all back into the laptop
    const out = swap + 2.4;
    tl.to(chrome.concat(proj), { autoAlpha: 0, duration: 0.25 }, out)
      .to(zoom, { p: 0, duration: 1.1, ease: 'power2.out', onUpdate: drawZoom }, out + 0.1)
      .to(around.filter((el) => !el.matches('.mc__note')), { autoAlpha: 1, duration: 0.3 }, out + 0.9) // the "keep scrolling" note stays gone: you've seen it
      .to(lidState, { open: LID.crack, duration: 0.4, onUpdate: drawLid }, out + 1.1);

    const st = ScrollTrigger.create({
      trigger: sec, start: 'top top', end: () => `+=${innerHeight * 3.4}`,
      pin: true, scrub: 0.6, animation: tl, invalidateOnRefresh: true,
      onRefreshInit: measure,
      onRefresh: (self) => { drawZoom(); playBeats(self.progress * tl.duration()); },
      onUpdate: (self) => {
        const time = self.progress * tl.duration(); // where your scroll is, not where the smoothing has got to
        mark(time >= swap + 0.2 ? 1 : 0);
        playBeats(time);
      },
    });
    ScrollTrigger.addEventListener('refreshInit', measure);

    // the menu bar and my laptop take you to that point of the story
    const goTo = (label) => (e) => {
      e.preventDefault();
      e.stopPropagation(); // not main.js's anchor glide: these spots live inside the pin
      const y = st.start + (st.end - st.start) * (tl.labels[label] / tl.duration());
      scrollTo({ top: y + 2, behavior: 'smooth' });
    };
    const handlers = [[tabs[0], goTo('open')], [tabs[1], goTo('projects')], [charBox, goTo('open')]];
    handlers.forEach(([el, fn]) => el.addEventListener('click', fn));

    return () => {
      handlers.forEach(([el, fn]) => el.removeEventListener('click', fn));
      ScrollTrigger.removeEventListener('refreshInit', measure);
      sec.classList.remove('is-pinned');
      noteText.innerHTML = 'my work’s on the screen below<br><small>scroll on down</small>';
      charBox.style.transform = ''; charBox.classList.remove('is-zooming');
      screen.style.clipPath = ''; screen.style.visibility = '';
      cards.forEach((c) => counters.get(c).finish());
      collapse?.progress(1).kill();
    };
  }
}

// a window's big number: counts up (or down, for 39 → 1). Small numbers just pop.
function counter(card, gsap) {
  const num = card.querySelector('.proj__num');
  const to = Number(num.dataset.to);
  const from = Number(num.dataset.from || 0);
  const small = Math.abs(to - from) < 10; // "1 weeks" mid-count reads wrong
  const state = { v: from };
  const draw = () => { num.textContent = fmt(state.v); };
  return {
    reset() { gsap.killTweensOf([state, num]); state.v = from; num.textContent = fmt(small ? to : from); },
    finish() { gsap.killTweensOf([state, num]); state.v = to; draw(); gsap.set(num, { clearProps: 'all' }); },
    play(delay) {
      if (small) {
        num.textContent = fmt(to);
        gsap.fromTo(num, { scale: 0.3, opacity: 0, display: 'inline-block' }, { scale: 1, opacity: 1, delay, duration: 0.6, ease: 'back.out(2.5)' });
        return;
      }
      gsap.fromTo(state, { v: from }, { v: to, delay, duration: Math.abs(to - from) > 1000 ? 2.2 : 1.4, ease: 'power2.out', onUpdate: draw });
    },
  };
}

// the L7 illustration: 39 little cursors in a grid, an arrow, one big button with one big cursor.
// Wrap each little cursor so it can fly into the big one without losing its own position.
function cursorCollapse(card, gsap) {
  const svg = card.querySelector('.proj__art svg');
  const root = svg.querySelector('g');
  const cursors = [...root.children].filter((g) => /^translate\([\d.]+ [\d.]+\) rotate/.test(g.getAttribute('transform') || ''));
  const moves = cursors.map((g) => {
    const [, x, y] = g.getAttribute('transform').match(/translate\(([\d.]+) ([\d.]+)\)/).map(Number);
    const wrap = document.createElementNS(SVGNS, 'g');
    g.replaceWith(wrap);
    wrap.append(g);
    return { wrap, dx: BIG_CURSOR.x - x, dy: BIG_CURSOR.y - y };
  });
  const tl = gsap.timeline({ paused: true });
  moves.forEach(({ wrap, dx, dy }, i) => {
    const p = { t: 0 };
    tl.to(p, {
      t: 1, duration: 0.7, ease: 'power3.in',
      onUpdate: () => {
        wrap.style.transform = `translate(${dx * p.t}px, ${dy * p.t}px)`;
        wrap.style.opacity = String(1 - p.t);
      },
    }, i * 0.035);
  });
  // the big button gets a satisfying single click
  const button = root.querySelector('path[d^="M252 116"]');
  if (button) {
    button.style.transformOrigin = '315px 150px';
    const b = { s: 1 };
    tl.to(b, { s: 0.92, duration: 0.12, yoyo: true, repeat: 1, onUpdate: () => { button.style.transform = `scale(${b.s})`; } });
  }
  // unwrap again when thrown away, so the next run starts from a clean drawing
  const kill = tl.kill.bind(tl);
  tl.kill = () => { moves.forEach(({ wrap }) => { wrap.replaceWith(wrap.firstChild); }); return kill(); };
  return tl;
}

// the zifo folder opens on hover (CSS) or on a tap/click, for touch screens and keyboards
function setUpFolders(screen) {
  screen.querySelectorAll('button.folder__btn').forEach((btn) => {
    const folder = btn.closest('.folder');
    const set = (on) => { folder.classList.toggle('is-open', on); btn.setAttribute('aria-expanded', String(on)); };
    btn.addEventListener('click', () => set(!folder.classList.contains('is-open')));
    document.addEventListener('click', (e) => { if (!folder.contains(e.target)) set(false); });
  });
}

// the menu-bar clock, in London time wherever you're reading from
function startClock(el) {
  if (!el) return;
  const f = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit' });
  const tick = () => { el.textContent = `London ${f.format(new Date())}`; };
  tick();
  setInterval(tick, 20000);
}

// "read the story": the window "maximises" out of the card that opened it
function setUpStoryWindow({ reduce, gsap }) {
  const win = document.querySelector('.win');
  const title = win.querySelector('.win__title');
  const path = win.querySelector('.win__path');
  const content = win.querySelector('.win__content');
  let opener = null;

  const open = (card, from) => {
    opener = from;
    title.textContent = card.querySelector('.proj__title').textContent;
    path.textContent = card.querySelector('.proj__file').textContent;
    content.innerHTML = card.querySelector('.proj__more').innerHTML;
    if (win.showModal) win.showModal(); else win.setAttribute('open', '');
    win.querySelector('.win__body').scrollTop = 0;
    if (gsap && !reduce) {
      const r = win.getBoundingClientRect();
      const c = card.getBoundingClientRect();
      gsap.fromTo(win, {
        x: c.left + c.width / 2 - (r.left + r.width / 2),
        y: c.top + c.height / 2 - (r.top + r.height / 2),
        scaleX: c.width / r.width, scaleY: c.height / r.height, opacity: 0.3,
      }, { x: 0, y: 0, scaleX: 1, scaleY: 1, opacity: 1, duration: 0.42, ease: 'power3.out', clearProps: 'transform,opacity' });
    }
  };

  document.querySelectorAll('.proj__open').forEach((btn) => btn.addEventListener('click', () => open(btn.closest('.proj'), btn)));

  const close = () => { if (win.close) win.close(); else win.removeAttribute('open'); };
  win.querySelector('.win__close').addEventListener('click', close);
  // a click on the dimmed backdrop (the dialog itself, outside its box) closes it too
  win.addEventListener('click', (e) => {
    const r = win.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close();
  });
  win.addEventListener('close', () => opener?.focus({ preventScroll: true }));
}
