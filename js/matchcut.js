// Section 3 · Match cut ("tech mode")
// Scroll: I open my laptop → the page zooms into the screen → inside, one word stays
// put while the sentence around it changes with each scroll step (the match cut) →
// then it zooms back out, the lid shuts, cream again.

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
  const chapters = [...sec.querySelectorAll('.mc__chapters button')];
  const before = sec.querySelector('.mc__before');
  const wordEl = sec.querySelector('.mc__word');
  const after = sec.querySelector('.mc__after');
  const dots = [...sec.querySelectorAll('.mc__dots i')];

  // the sentences live in the readable list in the HTML: split each around its <b> word
  const lines = [...sec.querySelectorAll('.mc__list section')].flatMap((s, ch) =>
    [...s.querySelectorAll('li')].map((li, i) => {
      const b = li.querySelector('b');
      const nodes = [...li.childNodes];
      const at = nodes.indexOf(b);
      const text = (list) => list.map((n) => n.textContent).join('').trim();
      return {
        ch, i,
        before: text(nodes.slice(0, at)),
        word: b.textContent.trim(),
        after: text(nodes.slice(at + 1)).replace(/^,\s*/, ''), // a comma can't start a line
      };
    }));
  const VIDEOS = ['automated', 'data', 'systems'];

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

  // ---- the background video: one per chapter, dimmed and slowed ----
  let vidCh = -1;
  let wantPlay = false;
  const setVideo = (ch) => {
    if (ch === vidCh) return;
    vidCh = ch;
    video.classList.add('is-swapping');
    setTimeout(() => {
      video.src = `assets/videos/matchcut-${VIDEOS[ch]}-terminal.mp4`;
      video.playbackRate = 0.5;
      video.addEventListener('loadeddata', () => { video.playbackRate = 0.5; video.classList.remove('is-swapping'); }, { once: true });
      if (wantPlay) video.play().catch(() => {});
    }, video.getAttribute('src') ? 300 : 0);
  };
  const setPlaying = (on) => {
    wantPlay = on;
    if (on) { video.playbackRate = 0.5; video.play().catch(() => {}); } else video.pause();
  };

  // ---- no GSAP or reduced motion: the plain readable list, no video ----
  if (!gsap || !ScrollTrigger || reduce) {
    sec.classList.add('mc--static');
    return;
  }

  // ---- the match cut itself ----
  let shown = -1;
  const show = (n, instant) => {
    if (n === shown) return;
    const line = lines[n];
    const prev = lines[shown];
    const dir = n > shown ? 1 : -1;
    shown = n;
    chapters.forEach((c, i) => c.setAttribute('aria-current', String(i === line.ch)));
    dots.forEach((d, i) => d.classList.toggle('is-on', i === line.i));
    setVideo(line.ch);
    const swap = () => {
      before.textContent = line.before;
      after.textContent = line.after;
      wordEl.textContent = line.word;
    };
    if (instant) { swap(); return; }
    const sameWord = prev && prev.word === line.word;
    const parts = sameWord ? [before, after] : [before, after, wordEl];
    gsap.killTweensOf([before, after, wordEl]);
    gsap.to(parts, {
      opacity: 0, y: -12 * dir, duration: 0.16, ease: 'power1.in',
      onComplete: () => {
        swap();
        gsap.fromTo(parts, { opacity: 0, y: 12 * dir }, { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out', stagger: 0.04 });
      },
    });
    // the word that stays put gets a tiny nudge so you notice it didn't move
    if (sameWord) gsap.fromTo(wordEl, { scale: 1.06, opacity: 1, y: 0 }, { scale: 1, duration: 0.35, ease: 'power2.out' });
  };
  show(0, true);

  // start fetching the first video a screen before we arrive
  ScrollTrigger.create({ trigger: sec, start: 'top bottom+=50%', once: true, onEnter: () => { video.preload = 'auto'; } });

  // zoom maths: scale around the screen centre until it covers the viewport,
  // and slide that point to the middle of the screen
  const k = () => charBox.offsetHeight / VB.h;
  const zoom = () => Math.max(innerWidth / (SCREEN.w * k()), innerHeight / (SCREEN.h * k())) * 1.1;
  gsap.set(charBox, { transformOrigin: `${(SCREEN.cx / VB.w) * 100}% ${(SCREEN.cy / VB.h) * 100}%` });

  // timeline (in its own time units): open + zoom 0–4.3, then one STEP per sentence, then back out
  const IN = 4.3;
  const STEP = 1.2;
  const OUT = IN + lines.length * STEP;
  const END = OUT + 4.3;
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: sec,
      pin: true,
      start: 'top top',
      end: () => `+=${innerHeight * (END / 3.2)}`,
      scrub: 0.6,
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        const t = self.progress * END;
        const on = t > IN - 0.6 && t < OUT + 0.4;
        if (on !== wantPlay) setPlaying(on);
        if (t >= IN - 0.6) show(Math.max(0, Math.min(lines.length - 1, Math.floor((t - IN) / STEP))));
        else show(0);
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
    // the doodles around me fly outwards as we dive into the screen
    .to('.mc__pin > .orns', { scale: 1.5, opacity: 0, duration: 2, ease: 'power2.in' }, 1.6)
    .fromTo(screen, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6 }, 3.6)
    .fromTo('.mc__chapters, .mc__cut, .mc__dots, .mc__note', { y: 16 }, { y: 0, duration: 0.6, ease: 'power2.out' }, 3.7)
    // …the nine sentences play out here, driven by onUpdate above…
    .to(screen, { autoAlpha: 0, duration: 0.6 }, OUT)
    .to(charBox, { x: 0, y: 0, scale: 1, duration: 2.3, ease: 'power2.out' }, OUT + 0.3)
    .to('.mc__pin > .orns', { scale: 1, opacity: 1, duration: 2, ease: 'power2.out' }, OUT + 0.5)
    .to(lidState, { open: 0.04, duration: 1.2, ease: 'power2.in', onUpdate: drawLid }, OUT + 2.5)
    .fromTo('.mc__back', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.7 }, OUT + 3.0)
    .to({}, { duration: 0.6 }, END - 0.6);

  // tap a chapter to jump to its first sentence
  chapters.forEach((c, ch) => c.addEventListener('click', () => {
    const st = tl.scrollTrigger;
    const t = IN + (ch * 3 + 0.5) * STEP;
    window.scrollTo({ top: st.start + (t / tl.duration()) * (st.end - st.start), behavior: 'smooth' });
  }));

  // the screen is a flat dark shape, so skip re-painting the filters while zooming
  tl.eventCallback('onUpdate', () => charBox.classList.toggle('is-zooming', tl.time() > 1.6 && tl.time() < OUT + 2.6));
}
