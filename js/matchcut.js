// Section 2 · Match cut ("tech mode")
// Scroll: I open my laptop → the page zooms into the screen → the screen becomes
// a pinned video panel → scroll on and it zooms back out, the lid shuts, cream again.

import { svgNode, part } from './inline-svg.js';

// the laptop screen inside trisha-laptop.svg (viewBox 0 0 480 700)
const SCREEN = { cx: 246, cy: 434, w: 95, h: 68, hinge: '246 468' };
const VB = { w: 480, h: 700 };
const rand = (a, b) => a + Math.random() * (b - a);

export async function initMatchcut({ reduce, gsap, ScrollTrigger }) {
  const sec = document.querySelector('.mc');
  const charBox = sec.querySelector('.mc__char');
  const screen = sec.querySelector('.mc__screen');
  const video = sec.querySelector('.mc__video');
  const tabs = [...sec.querySelectorAll('[role="tab"]')];
  const lights = sec.querySelector('.mc__lights');

  // ---- the character, with the laptop screen split out so it can open/close ----
  const svg = await svgNode('assets/character/trisha-laptop.svg');
  const prop = part(svg, 'prop');
  const lid = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  lid.setAttribute('data-part', 'screen');
  [...prop.children].slice(2).forEach((n) => lid.append(n)); // [0,1] = keyboard base
  // solid backing: the pencil filter leaves the screen see-through, and we're about to zoom into it
  const backing = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  backing.setAttribute('d', 'M206 400 L290 400 L296 468 L196 468 Z');
  backing.setAttribute('fill', '#231C1C');
  lid.prepend(backing);
  prop.append(lid);
  charBox.append(svg);
  // the lid hinges on its bottom edge. Plain CSS scaleY here: GSAP's SVG origin
  // maths misfires on a group built at runtime.
  lid.style.transformOrigin = SCREEN.hinge.replace(' ', 'px ') + 'px';
  const lidState = { open: 0.04 };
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

  // ---- video: word tabs + lights (terminal / paper) ----
  let word = 'automated';
  let wantPlay = false;
  const src = () => `assets/videos/matchcut-${word}-${sec.dataset.mode}.mp4`;
  const load = () => {
    if (video.getAttribute('src') === src()) return;
    video.src = src();
    if (wantPlay) video.play().catch(() => {});
  };
  tabs.forEach((t) => t.addEventListener('click', () => {
    word = t.dataset.word;
    tabs.forEach((x) => x.setAttribute('aria-selected', String(x === t)));
    load();
  }));
  lights.addEventListener('click', () => {
    const paper = sec.dataset.mode === 'terminal';
    sec.dataset.mode = paper ? 'paper' : 'terminal';
    lights.setAttribute('aria-pressed', String(paper));
    lights.textContent = paper ? 'lights off' : 'lights on';
    load();
  });
  const setPlaying = (on) => {
    wantPlay = on;
    if (on) { load(); video.play().catch(() => {}); } else video.pause();
  };

  // ---- no GSAP or reduced motion: a still, readable version ----
  if (!gsap || !ScrollTrigger || reduce) {
    sec.classList.add('mc--static');
    video.controls = true;
    video.preload = 'metadata';
    load();
    return;
  }

  // start fetching the first video a screen before we arrive
  ScrollTrigger.create({ trigger: sec, start: 'top bottom+=50%', once: true, onEnter: () => { video.preload = 'auto'; load(); } });

  // zoom maths: scale around the screen centre until it covers the viewport,
  // and slide that point to the middle of the screen
  const k = () => charBox.offsetHeight / VB.h;
  const zoom = () => Math.max(innerWidth / (SCREEN.w * k()), innerHeight / (SCREEN.h * k())) * 1.1;
  gsap.set(charBox, { transformOrigin: `${(SCREEN.cx / VB.w) * 100}% ${(SCREEN.cy / VB.h) * 100}%` });

  const OPEN = [0.31, 0.69]; // timeline progress while the video panel is showing
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: sec,
      pin: true,
      start: 'top top',
      end: () => `+=${innerHeight * 3.6}`,
      scrub: 0.6,
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        const on = self.progress > OPEN[0] && self.progress < OPEN[1];
        if (on !== wantPlay) setPlaying(on);
      },
    },
  });

  tl.fromTo(lidState, { open: 0.04 }, { open: 1, duration: 1.4, ease: 'power2.out', onUpdate: drawLid }, 0.1)
    .to('.mc__cue', { opacity: 0, y: -30, duration: 0.9 }, 1.7)
    .to(charBox, {
      x: () => -(SCREEN.cx - VB.w / 2) * k(),
      y: () => -(SCREEN.cy - VB.h / 2) * k(),
      scale: zoom,
      duration: 2.4,
      ease: 'power2.in',
    }, 1.6)
    .fromTo(screen, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.7 }, 3.6)
    .fromTo('.mc__bar, .mc__note', { y: 16 }, { y: 0, duration: 0.6, ease: 'power2.out' }, 3.8)
    // …hold here while the video plays…
    .to(screen, { autoAlpha: 0, duration: 0.7 }, 7.4)
    .to(charBox, { x: 0, y: 0, scale: 1, duration: 2.3, ease: 'power2.out' }, 7.7)
    .to(lidState, { open: 0.04, duration: 1.2, ease: 'power2.in', onUpdate: drawLid }, 9.9)
    .fromTo('.mc__back', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.7 }, 10.4)
    .to({}, { duration: 0.6 }, 11.1);

  // the screen is a flat dark shape, so skip re-painting the filters while zooming
  tl.eventCallback('onUpdate', () => charBox.classList.toggle('is-zooming', tl.time() > 1.6 && tl.time() < 10));
}
