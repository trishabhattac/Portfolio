// Section 1 · Hero
// eyes follow the pointer, blinks, click/tap to wave, orbiting word pills,
// and a tiny walking me who crosses the page now and then.

import { svgNode, fillDoodles, part, drawable } from './inline-svg.js';
import { initBrain } from './brain.js';

const WORDS = ['genes', 'systems', 'code', 'workflows', 'lab', 'data', 'paint', 'curious', 'automation', 'biology'];
const HELLOS = ['hi!', 'hello!', 'oh, hey!', 'hiya!'];

const rand = (a, b) => a + Math.random() * (b - a);

export async function initHero({ reduce, gsap }) {
  const hero = document.querySelector('.hero');
  const stage = hero.querySelector('.stage');
  const charBtn = hero.querySelector('.char');
  const bubble = hero.querySelector('.bubble');
  const ring = hero.querySelector('.ring');

  const circled = hero.querySelector('.circled');
  const circleBox = document.createElement('span');
  circleBox.className = 'circled__ring';
  circleBox.dataset.doodle = 'doodle-squiggle-circle';
  circleBox.dataset.par = 'none';
  circled.append(circleBox);

  // ---- load art ----
  const [neutral, wave] = await Promise.all([
    svgNode('assets/character/trisha-neutral.svg'),
    svgNode('assets/character/trisha-wave.svg'),
    fillDoodles(hero),
  ]);
  wave.classList.add('is-off');
  charBtn.replaceChildren(neutral, wave);
  const poses = [neutral, wave];
  initBrain(hero.querySelector('.brain'), { gsap, reduce });

  // ---- visibility (pause everything when the hero is off screen) ----
  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(hero);

  // ---- eyes + head ----
  const eyes = ['l', 'r'].map((s) => ({
    s,
    ellipse: () => part(poses.find((p) => !p.classList.contains('is-off')), `eye-${s}`).querySelector('ellipse'),
    pupils: poses.map((p) => part(p, `pupil-${s}`)),
    x: -7, y: -1, tx: -7, ty: -1,
  }));
  const heads = poses.map((p) => part(p, 'head'));
  let head = 0, headT = 0, lastPointer = -1e9;

  function lookAt(cx, cy) {
    for (const e of eyes) {
      const r = e.ellipse().getBoundingClientRect();
      const dx = cx - (r.left + r.width / 2), dy = cy - (r.top + r.height / 2);
      const a = Math.atan2(dy, dx), d = Math.min(1, Math.hypot(dx, dy) / 250);
      // pupils are drawn looking right by (7, 1): subtract that to centre
      e.tx = Math.cos(a) * 14 * d - 7;
      e.ty = Math.sin(a) * 10 * d - 1;
    }
    const c = charBtn.getBoundingClientRect();
    headT = Math.max(-4, Math.min(4, ((cx - (c.left + c.width / 2)) / innerWidth) * 8));
  }
  const onPointer = (ev) => { lastPointer = performance.now(); lookAt(ev.clientX, ev.clientY); };
  addEventListener('pointermove', onPointer, { passive: true });
  addEventListener('pointerdown', onPointer, { passive: true });

  // idle: glance around when nobody's moving (this is what phones mostly see)
  let nextGlance = 0;
  function idle(now) {
    if (now - lastPointer < 3500 || now < nextGlance) return;
    nextGlance = now + rand(1400, 3200);
    if (Math.random() < 0.3) { eyes.forEach((e) => { e.tx = -7; e.ty = -1; }); headT = 0; return; }
    const a = rand(0, Math.PI * 2), d = rand(0.4, 0.9);
    eyes.forEach((e) => { e.tx = Math.cos(a) * 14 * d - 7; e.ty = Math.sin(a) * 10 * d - 1; });
    headT = Math.cos(a) * d * 2.5;
  }

  function blink() {
    if (visible) {
      poses.forEach((p) => ['l', 'r'].forEach((s) => {
        const g = part(p, `eye-${s}`);
        g.style.transform = 'scaleY(.08)';
        setTimeout(() => { g.style.transform = ''; }, 110);
      }));
      // sometimes a double blink
      if (Math.random() < 0.2) { setTimeout(blink, 260); return; }
    }
    setTimeout(blink, rand(2500, 5500));
  }
  setTimeout(blink, 1800);

  // ---- wave on click / tap / Enter ----
  let waving = false;
  function sayHi() {
    if (waving) return;
    waving = true;
    neutral.classList.add('is-off');
    wave.classList.remove('is-off');
    bubble.textContent = HELLOS[Math.floor(Math.random() * HELLOS.length)];
    bubble.classList.add('is-on');
    if (gsap && !reduce) {
      gsap.fromTo(part(wave, 'arm-r'), { rotation: 0 },
        { rotation: -16, svgOrigin: '276 398', duration: 0.17, ease: 'sine.inOut', yoyo: true, repeat: 7 });
      gsap.fromTo(charBtn, { y: 0 }, { y: -10, duration: 0.18, ease: 'power2.out', yoyo: true, repeat: 1 });
    }
    setTimeout(() => {
      wave.classList.add('is-off');
      neutral.classList.remove('is-off');
      bubble.classList.remove('is-on');
      waving = false;
    }, 1500);
  }
  charBtn.addEventListener('click', sayHi);

  // ---- orbiting pills ----
  const pills = WORDS.map((w) => {
    const li = document.createElement('li');
    li.className = 'pill';
    li.textContent = w;
    ring.append(li);
    return li;
  });
  // phones have no hover: tap a pill to light it up
  ring.addEventListener('pointerdown', (ev) => {
    const p = ev.target.closest('.pill');
    if (!p || ev.pointerType === 'mouse') return;
    p.classList.add('is-on');
    setTimeout(() => p.classList.remove('is-on'), 1400);
  });
  // hovering a pill gently stops the orbit so it's easy to catch
  let speedT = 1;
  ring.addEventListener('pointerover', (ev) => { if (ev.pointerType === 'mouse' && ev.target.closest('.pill')) speedT = 0; });
  ring.addEventListener('pointerout', (ev) => { if (ev.pointerType === 'mouse' && ev.target.closest('.pill')) speedT = 1; });

  let W = 0, H = 0;
  new ResizeObserver(() => { W = stage.clientWidth; H = stage.clientHeight; }).observe(stage);

  const orbit = { angle: -Math.PI / 2, speed: reduce ? 0 : 1, spread: reduce || !gsap ? 1 : 0 };
  const PERIOD = 70; // seconds per lap: slow

  function placePills(dt) {
    orbit.speed += (speedT * (reduce ? 0 : 1) - orbit.speed) * 0.08;
    orbit.angle += (dt / 1000) * ((Math.PI * 2) / PERIOD) * orbit.speed;
    const narrow = W < 520;
    // keep the widest pill (~90px) on screen on phones
    const rx = (narrow ? Math.max(0, W / 2 - 46) : W * 0.46) * orbit.spread;
    const ry = H * (narrow ? 0.40 : 0.38) * orbit.spread;
    const cy = H * 0.08; // ring centre sits a bit low, around my head and shoulders
    pills.forEach((el, i) => {
      const a = orbit.angle + (i / pills.length) * Math.PI * 2;
      const depth = Math.sin(a); // -1 = far side (top), 1 = near side (bottom)
      const s = 0.86 + 0.14 * (depth + 1) / 2;
      el.style.transform = `translate(-50%,-50%) translate(${(Math.cos(a) * rx).toFixed(1)}px,${(cy + depth * ry).toFixed(1)}px) scale(${s.toFixed(3)})`;
      // far-side pills slip behind me, so it reads as a ring around me
      el.style.zIndex = !reduce && depth < -0.3 ? '1' : '3';
    });
  }

  // ---- main loop ----
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(64, now - last); last = now;
    if (visible) {
      idle(now);
      for (const e of eyes) {
        e.x += (e.tx - e.x) * 0.2; e.y += (e.ty - e.y) * 0.2;
        const t = `translate(${e.x.toFixed(2)}px,${e.y.toFixed(2)}px)`;
        e.pupils.forEach((p) => { p.style.transform = t; });
      }
      head += (headT - head) * 0.06;
      if (!reduce) heads.forEach((h) => { h.style.transform = `rotate(${head.toFixed(2)}deg)`; });
      placePills(dt);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // ---- walking me ----
  if (gsap && !reduce) startWalker(hero, () => visible, gsap);

  // ---- intro ----
  return intro({ hero, charBtn, ring, orbit, reduce, gsap });
}

function startWalker(hero, isVisible, gsap) {
  const walker = hero.querySelector('.walker');
  function walk() {
    if (!isVisible() || document.hidden) return later(4000);
    const w = hero.clientWidth, ww = walker.offsetWidth;
    const dir = Math.random() < 0.5 ? 1 : -1;
    const from = dir > 0 ? -ww - 20 : w + 20, to = dir > 0 ? w + 20 : -ww - 20;
    const steps = setInterval(() => walker.classList.toggle('step'), 200);
    const bob = gsap.fromTo(walker, { y: 0 }, { y: -3, duration: 0.2, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    gsap.fromTo(walker, { x: from, autoAlpha: 1 }, {
      x: to, duration: (w + ww) / 85, ease: 'none',
      onComplete() { clearInterval(steps); bob.kill(); gsap.set(walker, { autoAlpha: 0 }); later(rand(14000, 28000)); },
    });
  }
  function later(ms) { setTimeout(walk, ms); }
  later(3800);
}

function intro({ hero, charBtn, ring, orbit, reduce, gsap }) {
  if (!gsap || reduce) return;
  const q = (s) => hero.querySelectorAll(s);
  const underline = drawable(hero.querySelector('.underline svg'));
  const circle = drawable(hero.querySelector('.circled__ring svg'));
  const arrow = drawable(hero.querySelector('.note__arrow svg'));

  const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
  tl.fromTo('.hello', { opacity: 0, y: 12, rotation: -9 }, { opacity: 1, y: 0, rotation: -3, duration: 0.6 }, 0)
    .fromTo('h1 .line', { opacity: 0, y: 28 }, { opacity: 1, y: 0, duration: 0.8, stagger: 0.12 }, 0.1)
    .to(underline, { strokeDashoffset: 0, duration: 0.9, ease: 'power2.inOut' }, 0.55)
    .fromTo('.tagline', { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.6 }, 0.7)
    .to(circle, { strokeDashoffset: 0, duration: 0.9, ease: 'power1.inOut' }, 1.1)
    .fromTo(charBtn, { opacity: 0, y: 40, scale: 0.94 }, { opacity: 1, y: 0, scale: 1, duration: 1, ease: 'back.out(1.6)' }, 0.45)
    .fromTo('.brain', { opacity: 0, scale: 0.3, y: 40 }, { opacity: 1, scale: 1, y: 0, duration: 0.9, ease: 'back.out(1.8)' }, 1.0)
    .fromTo(ring, { opacity: 0 }, { opacity: 1, duration: 0.4 }, 0.85)
    .to(orbit, { spread: 1, duration: 1.8, ease: 'expo.out' }, 0.85)
    .from(q('.stars svg path'), { scale: 0, opacity: 0, transformOrigin: '50% 50%', duration: 0.5, stagger: 0.08, ease: 'back.out(3)' }, 1.3)
    .fromTo('.note', { opacity: 0 }, { opacity: 1, duration: 0.4 }, 1.9)
    .to(arrow, { strokeDashoffset: 0, duration: 0.6, ease: 'power2.inOut' }, 2.0);
  return tl;
}
