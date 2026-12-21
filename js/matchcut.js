// Section 3 · Tech mode: the doorway into projects
// Me with my laptop. Scroll in and the lid opens a crack; hover and it opens a bit
// more; click and it swings open, the page dives into the screen, and the laptop view
// (js/projects.js) switches on. This is the only way into the projects.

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

  const openLaptop = (dive) => document.dispatchEvent(new CustomEvent('laptop:open', { detail: { dive } }));

  // ---- no GSAP or reduced motion: open the lid, and the click just opens the laptop ----
  if (!gsap || reduce) {
    lidState.open = LID.peek; drawLid();
    charBox.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); openLaptop(false); });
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
  // back from the laptop: lid settles to a crack, ready to be clicked again
  document.addEventListener('laptop:closed', () => {
    busy = false;
    lidTo(LID.crack, 0.6);
    charBox.focus({ preventScroll: true });
  });
  charBox.addEventListener('pointerenter', () => { if (!busy) lidTo(LID.peek); });
  charBox.addEventListener('pointerleave', () => { if (!busy) lidTo(LID.crack); });

  // ---- the dive ----
  charBox.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation(); // not the page-wide anchor scroll: the projects only open from here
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

    gsap.timeline()
      .to(lidState, { open: LID.open, duration: 0.45, ease: 'power2.out', onUpdate: drawLid })
      .to(charBox, { x: innerWidth / 2 - sx, y: innerHeight / 2 - sy, scale, duration: 0.9, ease: 'power3.in' }, 0.3)
      .to(portal, { autoAlpha: 1, duration: 0.2 }, 1.0)
      .add(() => {
        // fully dark: the laptop view takes over (its own black cover lifts as it switches on),
        // and behind it the page quietly resets
        openLaptop(true);
        gsap.set(portal, { autoAlpha: 0 });
        gsap.set(charBox, { x: 0, y: 0, scale: 1 });
        charBox.classList.remove('is-zooming');
      }, 1.25);
  });
}
