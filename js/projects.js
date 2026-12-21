// Section 4 · Projects: my laptop
// Projects never sit in the page scroll. They live in a full-screen "laptop" (a <dialog>)
// that only opens from the laptop in tech mode: it switches on, the windows pop up and
// their numbers count, and "close laptop" (or Esc) puts you back where you were.
// Inside: a menu bar with a London clock, five project windows (a story "maximises"
// out of each), a dock of everyday apps, and certification stickers on the deck.
// Without JS the dialog simply stays open in the page, so everything is still readable.

import { fillSVG } from './inline-svg.js';

const SVGNS = 'http://www.w3.org/2000/svg';
const BIG_CURSOR = { x: 330, y: 160 }; // where the single cursor sits in l7-39-clicks.svg

export async function initProjects({ reduce, gsap }) {
  const view = document.querySelector('.laptop-view');
  const desk = view.querySelector('.desk');
  const black = view.querySelector('.laptop-view__black');
  const cards = [...view.querySelectorAll('.proj')];

  view.close?.(); // JS is here, so it becomes a pop-up laptop rather than a page section
  setUpWindow(view, { reduce, gsap });
  startClock(view.querySelector('.menubar__clock'));

  // the zifo folder opens on hover (CSS) or on a tap/click, for touch screens and keyboards
  view.querySelectorAll('button.folder__btn').forEach((btn) => {
    const folder = btn.closest('.folder');
    const set = (on) => { folder.classList.toggle('is-open', on); btn.setAttribute('aria-expanded', String(on)); };
    btn.addEventListener('click', () => set(!folder.classList.contains('is-open')));
    view.addEventListener('click', (e) => { if (!folder.contains(e.target)) set(false); });
  });

  // ---- menu-bar tabs: experience | projects ----
  const tabs = [...view.querySelectorAll('[role="tab"]')];
  const pick = (tab, focus) => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
    desk.scrollTop = 0;
    if (focus) tab.focus();
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => pick(t));
    t.addEventListener('keydown', (e) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (step) { e.preventDefault(); pick(tabs[(i + step + tabs.length) % tabs.length], true); }
    });
  });
  pick(tabs[0]);

  // ---- open / close ----
  let intro = () => {};
  const open = ({ dive } = {}) => {
    if (view.open) return;
    view.classList.add('is-modal');
    document.documentElement.classList.add('laptop-open');
    view.showModal();
    pick(tabs[0]);
    view.querySelector('#proj-title').focus({ preventScroll: true });
    if (gsap && !reduce) {
      // the screen switches on: black lifts, the desktop brightens and settles
      if (dive) gsap.fromTo(black, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.7, ease: 'power2.out' });
      gsap.fromTo(desk, { filter: 'brightness(.35) saturate(.6)', scale: 1.03 },
        { filter: 'brightness(1) saturate(1)', scale: 1, duration: 0.9, ease: 'power2.out', clearProps: 'filter,transform' });
    }
    intro();
  };
  const finish = () => {
    view.close();
    view.classList.remove('is-modal');
    document.documentElement.classList.remove('laptop-open');
    document.dispatchEvent(new CustomEvent('laptop:closed'));
  };
  const shut = () => {
    if (!view.open) return;
    if (gsap && !reduce) gsap.to(view, { opacity: 0, scale: 0.97, duration: 0.3, ease: 'power2.in', onComplete: () => { finish(); gsap.set(view, { clearProps: 'opacity,transform' }); } });
    else finish();
  };
  view.querySelector('.laptop-view__close').addEventListener('click', shut);
  view.addEventListener('cancel', (e) => { e.preventDefault(); shut(); }); // Esc
  document.addEventListener('laptop:open', (e) => open(e.detail || {}));

  await Promise.all([
    ...[...view.querySelectorAll('[data-art]')].map((el) => fillSVG(el, `assets/projects/${el.dataset.art}.svg`)),
    ...[...document.querySelectorAll('[data-cameo]')].map((el) => fillSVG(el, `assets/character/${el.dataset.cameo}.svg`)),
    ...[...view.querySelectorAll('[data-dock-icon]')].map((el) => fillSVG(el, `assets/dock/${el.dataset.dockIcon}.svg`)),
    ...[...view.querySelectorAll('[data-badge]')].map((el) => fillSVG(el, 'assets/badges/cert-badge.svg')),
  ]);

  if (!gsap || reduce) return; // numbers already read their final values in the HTML

  // ---- each window pops up and counts when it scrolls into view on the desk (fresh every time the laptop opens) ----
  const runs = new Map(cards.map((card) => {
    const num = card.querySelector('.proj__num');
    const to = Number(num.dataset.to);
    const from = Number(num.dataset.from || 0);
    const fmt = (v) => Math.round(v).toLocaleString('en-GB');
    const l7 = card.dataset.proj === 'l7' ? cursorCollapse(card, gsap) : null;
    const hide = () => { gsap.set(card, { y: 40, opacity: 0 }); num.textContent = fmt(from); l7?.pause(0); };
    const run = (delay) => {
      gsap.to(card, { y: 0, opacity: 1, delay, duration: 0.6, ease: 'back.out(1.4)', clearProps: 'transform,opacity' });
      if (Math.abs(to - from) < 10) { // "1 weeks" mid-count reads wrong: small numbers just pop in
        num.textContent = fmt(to);
        gsap.fromTo(num, { scale: 0.3, opacity: 0, display: 'inline-block' }, { scale: 1, opacity: 1, delay: delay + 0.3, duration: 0.6, ease: 'back.out(2.5)' });
      } else {
        const counter = { v: from };
        gsap.to(counter, {
          v: to, delay: delay + 0.3, duration: Math.abs(to - from) > 1000 ? 2.2 : 1.4, ease: 'power2.out',
          onUpdate: () => { num.textContent = fmt(counter.v); },
        });
      }
      l7?.restart(true);
    };
    return [card, { hide, run }];
  }));

  let seen;
  const io = new IntersectionObserver((entries) => {
    const fresh = entries.filter((e) => e.isIntersecting && !seen.has(e.target));
    fresh.forEach((e, i) => {
      seen.add(e.target);
      io.unobserve(e.target);
      runs.get(e.target).run((seen.size === fresh.length ? 0.35 : 0.05) + i * 0.09);
    });
  }, { root: desk, threshold: 0.35 });

  intro = () => {
    seen = new Set();
    cards.forEach((card) => { gsap.killTweensOf(card); runs.get(card).hide(); io.observe(card); });
  };
  document.addEventListener('laptop:closed', () => io.disconnect());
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
  const tl = gsap.timeline({ paused: true, delay: 0.6 });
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
  return tl;
}

// the menu-bar clock, in London time wherever you're reading from
function startClock(el) {
  if (!el) return;
  const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit' });
  const tick = () => { el.textContent = `London ${fmt.format(new Date())}`; };
  tick();
  setInterval(tick, 20000);
}

function setUpWindow(view, { reduce, gsap }) {
  const win = view.querySelector('.win');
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
    // "maximise": grow the story window out of the card that opened it
    if (gsap && !reduce) {
      const r = win.getBoundingClientRect();
      const c = from.closest('.proj').getBoundingClientRect();
      gsap.fromTo(win, {
        x: c.left + c.width / 2 - (r.left + r.width / 2),
        y: c.top + c.height / 2 - (r.top + r.height / 2),
        scaleX: c.width / r.width, scaleY: c.height / r.height, opacity: 0.3,
      }, { x: 0, y: 0, scaleX: 1, scaleY: 1, opacity: 1, duration: 0.42, ease: 'power3.out', clearProps: 'transform,opacity' });
    }
  };

  view.querySelectorAll('.proj__open').forEach((btn) => btn.addEventListener('click', () => open(btn.closest('.proj'), btn)));

  const close = () => { if (win.close) win.close(); else win.removeAttribute('open'); };
  win.querySelector('.win__close').addEventListener('click', close);
  // a click on the dimmed backdrop (the dialog itself, outside its box) closes it too
  win.addEventListener('click', (e) => {
    const r = win.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close();
  });
  win.addEventListener('cancel', (e) => e.stopPropagation());
  win.addEventListener('close', () => opener?.focus());
}
