// Section 4 · Projects
// Five cards: illustration, one big number that counts up when it scrolls into view,
// and a "read the story" window. Little me cameos on two of them, and on the L7 card
// the 39 cursors collapse into the one big button.

import { fillSVG } from './inline-svg.js';

const SVGNS = 'http://www.w3.org/2000/svg';
const BIG_CURSOR = { x: 330, y: 160 }; // where the single cursor sits in l7-39-clicks.svg

export async function initProjects({ reduce, gsap, ScrollTrigger }) {
  const sec = document.querySelector('.projects');
  const cards = [...sec.querySelectorAll('.proj')];

  setUpWindow(sec);

  await Promise.all([
    ...[...sec.querySelectorAll('[data-art]')].map((el) => fillSVG(el, `assets/projects/${el.dataset.art}.svg`)),
    ...[...sec.querySelectorAll('[data-cameo]')].map((el) => fillSVG(el, `assets/character/${el.dataset.cameo}.svg`)),
    // the certification rosettes on the shelf just below
    ...[...document.querySelectorAll('[data-badge]')].map((el) => fillSVG(el, 'assets/badges/cert-badge.svg')),
  ]);

  if (!gsap || !ScrollTrigger || reduce) return; // numbers already read their final values in the HTML

  cards.forEach((card) => {
    const num = card.querySelector('.proj__num');
    const to = Number(num.dataset.to);
    const from = Number(num.dataset.from || 0);
    const fmt = (v) => Math.round(v).toLocaleString('en-GB');
    const counter = { v: from };
    num.textContent = fmt(from);

    gsap.set(card, { opacity: 0 });
    const l7 = card.dataset.proj === 'l7' ? cursorCollapse(card, gsap) : null;

    ScrollTrigger.create({
      trigger: card,
      start: 'top 82%',
      once: true,
      onEnter: () => {
        gsap.fromTo(card, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: 'power3.out', clearProps: 'transform,opacity' });
        gsap.to(counter, {
          v: to, delay: 0.3, duration: Math.abs(to - from) > 1000 ? 2.2 : 1.4, ease: 'power2.out',
          onUpdate: () => { num.textContent = fmt(counter.v); },
        });
        l7?.play();
      },
    });
  });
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

function setUpWindow(sec) {
  const win = sec.querySelector('.win');
  const title = win.querySelector('.win__title');
  const path = win.querySelector('.win__path');
  const content = win.querySelector('.win__content');
  let opener = null;

  sec.querySelectorAll('.proj__open').forEach((btn) => btn.addEventListener('click', () => {
    const card = btn.closest('.proj');
    opener = btn;
    title.textContent = card.querySelector('.proj__title').textContent;
    path.textContent = `~/projects/${card.dataset.proj}/story.md`;
    content.innerHTML = card.querySelector('.proj__more').innerHTML;
    if (win.showModal) win.showModal(); else win.setAttribute('open', '');
    win.querySelector('.win__body').scrollTop = 0;
  }));

  const close = () => { if (win.close) win.close(); else win.removeAttribute('open'); };
  win.querySelector('.win__close').addEventListener('click', close);
  // a click on the dimmed backdrop (the dialog itself, outside its box) closes it too
  win.addEventListener('click', (e) => {
    const r = win.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close();
  });
  win.addEventListener('close', () => opener?.focus());
}
