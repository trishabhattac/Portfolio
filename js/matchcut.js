// Section 3 · Tech mode: the doorway into projects
// Me with my laptop. Scroll in and the lid opens a crack; hover and it opens a bit
// more; click and it swings open, the page dives into the screen, and the screen
// switches on: you're on my laptop's desktop, where the projects live.

import { svgNode, part, fillDoodles } from './inline-svg.js';

// the laptop screen inside trisha-laptop.svg (viewBox 0 0 480 700)
const SCREEN = { cx: 246, cy: 434, w: 95, h: 68, hinge: '246 468' };
const VB = { w: 480, h: 700 };
const LID = { shut: 0.04, crack: 0.35, peek: 0.6, open: 1 };
const rand = (a, b) => a + Math.random() * (b - a);

export async function initMatchcut({ reduce, gsap, ScrollTrigger }) {
  const sec = document.querySelector('.mc');
  const charBox = sec.querySelector('.mc__char');
  const portal = document.querySelector('.portal');
  const target = document.querySelector('#projects');
  const heading = target.querySelector('h2');

  // ---- the character, with the laptop lid split out so it can open and close ----
  fillDoodles(sec.querySelector('.mc__note'));
  const svg = await svgNode('assets/character/trisha-laptop.svg');
  const prop = part(svg, 'prop');
  const lid = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  lid.setAttribute('data-part', 'screen');
  [...prop.children].slice(2).forEach((n) => lid.append(n)); // [0,1] = keyboard base
  // solid backing: the pencil filter leaves the screen see-through, and we zoom into it
  const backing = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  backing.setAttribute('d', 'M206 400 L290 400 L296 468 L196 468 Z');
  backing.setAttribute('fill', '#231C1C');
  lid.prepend(backing);
  prop.append(lid);
  charBox.querySelector('noscript')?.remove();
  charBox.append(svg);
  // the lid hinges on its bottom edge. Plain CSS scaleY: GSAP's SVG origin maths
  // misfires on a group built at runtime.
  lid.style.transformOrigin = SCREEN.hinge.replace(' ', 'px ') + 'px';
  const lidState = { open: LID.shut };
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

  const land = () => {
    const screenTop = target.querySelector('.laptop').getBoundingClientRect().top + scrollY;
    window.scrollTo({ top: screenTop - 10, behavior: 'auto' });
    heading.focus({ preventScroll: true });
  };

  // ---- no GSAP or reduced motion: open the lid, and the click just goes to projects ----
  if (!gsap || reduce) {
    lidState.open = LID.peek; drawLid();
    charBox.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); land(); });
    return;
  }

  const lidTo = (open, duration = 0.45) => gsap.to(lidState, { open, duration, ease: 'back.out(1.6)', onUpdate: drawLid, overwrite: true });

  // scroll in: the lid opens a crack, as if I've just sat down
  ScrollTrigger?.create({
    trigger: charBox, start: 'top 75%', end: 'bottom top',
    onEnter: () => lidTo(LID.crack, 0.9), onEnterBack: () => lidTo(LID.crack, 0.6),
    onLeaveBack: () => lidTo(LID.shut, 0.5),
  });

  let busy = false;
  charBox.addEventListener('pointerenter', () => { if (!busy) lidTo(LID.peek); });
  charBox.addEventListener('pointerleave', () => { if (!busy) lidTo(LID.crack); });

  // ---- the dive ----
  charBox.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation(); // not the page-wide smooth anchor scroll: we're taking the scenic route
    if (busy) return;
    busy = true;

    // the dive is centred on the laptop screen, wherever it sits in the viewport right now
    const box = charBox.getBoundingClientRect();
    const k = box.height / VB.h;
    const sx = box.left + SCREEN.cx * k;
    const sy = box.top + SCREEN.cy * k;
    const scale = Math.max(innerWidth / (SCREEN.w * k), innerHeight / (SCREEN.h * k)) * 1.15;
    gsap.set(charBox, { transformOrigin: `${(SCREEN.cx / VB.w) * 100}% ${(SCREEN.cy / VB.h) * 100}%` });
    charBox.classList.add('is-zooming');

    const desk = target.querySelector('.desk');

    gsap.timeline({ onComplete: () => { busy = false; } })
      .to(lidState, { open: LID.open, duration: 0.45, ease: 'power2.out', onUpdate: drawLid })
      .to(charBox, { x: innerWidth / 2 - sx, y: innerHeight / 2 - sy, scale, duration: 0.9, ease: 'power3.in' }, 0.3)
      .to(portal, { autoAlpha: 1, duration: 0.2 }, 1.0)
      .add(() => {
        // behind the dark screen: reset the laptop and jump to the projects desktop
        gsap.set(charBox, { x: 0, y: 0, scale: 1 });
        charBox.classList.remove('is-zooming');
        lidState.open = LID.crack; drawLid();
        land();
      }, 1.25)
      // …and the screen switches on: black lifts, the desktop brightens and settles
      .to(portal, { autoAlpha: 0, duration: 0.7, ease: 'power2.out' }, 1.35)
      .fromTo(desk, { filter: 'brightness(.35) saturate(.6)', scale: 1.03 }, { filter: 'brightness(1) saturate(1)', scale: 1, duration: 0.9, ease: 'power2.out', clearProps: 'filter,transform' }, 1.35);
  });
}
