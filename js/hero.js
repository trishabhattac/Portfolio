// Section 1 · Hero
// eyes follow the pointer, blinks, click/tap to wave, floating thought clouds,
// and a tiny walking me who crosses the page now and then.

import { svgNode, fillDoodles, part, drawable } from './inline-svg.js';
import { initBrain } from './brain.js';

const CLOUDS = [
  // lab side
  { w: 'biology', x: 0.17, y: 0.12 }, { w: 'genes', x: 0.07, y: 0.3 }, { w: 'lab', x: 0.22, y: 0.45 },
  { w: 'curious', x: 0.08, y: 0.6 }, { w: 'paint', x: 0.21, y: 0.74 },
  // code side
  { w: 'systems', x: 0.83, y: 0.14 }, { w: 'code', x: 0.93, y: 0.34 }, { w: 'data', x: 0.8, y: 0.52 },
  { w: 'workflows', x: 0.91, y: 0.71 }, { w: 'automation', x: 0.77, y: 0.89 },
];

/** A scalloped thought-cloud outline that fits a w×h box. */
function cloudPath(w, h) {
  const cx = w / 2, cy = h / 2, rx = w / 2 - 4, ry = h / 2 - 4;
  const n = Math.max(6, Math.round(w / 24));
  const pt = (a, k) => [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k];
  let d = '';
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const [x, y] = pt(a, 0.9);
    if (i === 0) { d = `M${x.toFixed(1)} ${y.toFixed(1)}`; continue; }
    const [qx, qy] = pt(a - Math.PI / n, 1.3); // the bulge between two dips
    d += ` Q${qx.toFixed(1)} ${qy.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return d + 'Z';
}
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

  // ---- thought clouds: lab words on my left, code words on my right ----
  // x, y = where each cloud floats, as a fraction of the stage
  const pills = CLOUDS.map(({ w, x, y }, i) => {
    const li = document.createElement('li');
    li.className = 'pill';
    li.innerHTML = `<svg class="pill__cloud" aria-hidden="true" focusable="false"><g filter="url(#boil)"><path class="pill__shadow"/><path class="pill__fill"/></g></svg><span>${w}</span>`;
    ring.append(li);
    return { el: li, x, y, phase: rand(0, Math.PI * 2), fx: rand(0.35, 0.6), fy: rand(0.45, 0.8), i };
  });
  const drawClouds = () => pills.forEach(({ el }) => {
    const w = el.offsetWidth, h = el.offsetHeight;
    const svg = el.querySelector('svg');
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    const d = cloudPath(w, h);
    el.querySelector('.pill__fill').setAttribute('d', d);
    const sh = el.querySelector('.pill__shadow');
    sh.setAttribute('d', d);
    sh.setAttribute('transform', 'translate(2.5 2.5)');
  });
  document.fonts?.ready.then(drawClouds);
  drawClouds();

  // phones have no hover: tap a cloud to light it up
  ring.addEventListener('pointerdown', (ev) => {
    const p = ev.target.closest('.pill');
    if (!p || ev.pointerType === 'mouse') return;
    p.classList.add('is-on');
    setTimeout(() => p.classList.remove('is-on'), 1400);
  });

  let W = 0, H = 0;
  new ResizeObserver(() => { W = stage.clientWidth; H = stage.clientHeight; drawClouds(); }).observe(stage);

  // spread: 0 = all tucked inside the brain, 1 = floating in place (intro animates it)
  const orbit = { spread: reduce || !gsap ? 1 : 0 };
  const BRAIN = { x: 0.5, y: 0.13 };

  function placePills(now) {
    const t = now / 1000;
    for (const p of pills) {
      const pw = p.el.offsetWidth, ph = p.el.offsetHeight;
      // on narrow screens pull the clouds in so they stay fully on screen
      const sx = Math.min(Math.max(p.x * W, pw / 2 + 4), W - pw / 2 - 4);
      const sy = p.y * H;
      const bx = BRAIN.x * W, by = BRAIN.y * H;
      const k = orbit.spread;
      const drift = reduce ? 0 : 1;
      const x = bx + (sx - bx) * k + Math.sin(t * p.fx + p.phase) * 9 * drift;
      const y = by + (sy - by) * k + Math.cos(t * p.fy + p.phase) * 7 * drift;
      const r = Math.sin(t * p.fx * 0.8 + p.phase) * 2.5 * drift;
      p.el.style.transform = `translate(-50%,-50%) translate(${(x - W / 2).toFixed(1)}px,${(y - H / 2).toFixed(1)}px) rotate(${r.toFixed(2)}deg) scale(${(0.4 + 0.6 * k).toFixed(3)})`;
      p.el.style.opacity = Math.min(1, k * 2.5).toFixed(2);
    }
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
      placePills(now);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // ---- walking me ----
  if (gsap && !reduce) startWalker(hero, () => visible, gsap);

  // ---- intro ----
  return intro({ hero, charBtn, ring, orbit, reduce, gsap });
}

// little me strolls across now and then. She's a guide: hover or tap and she stops
// to say "follow me", click and she takes you down to the education section.
function startWalker(hero, isVisible, gsap) {
  const walker = hero.querySelector('.walker');
  let tween = null;
  let steps = null;
  let bob = null;
  const stepping = (on) => {
    clearInterval(steps);
    bob?.pause();
    if (on) { steps = setInterval(() => walker.classList.toggle('step'), 200); bob?.resume(); }
  };
  function walk() {
    if (!isVisible() || document.hidden) return later(4000);
    const w = hero.clientWidth, ww = walker.offsetWidth;
    const dir = Math.random() < 0.5 ? 1 : -1;
    const from = dir > 0 ? -ww - 20 : w + 20, to = dir > 0 ? w + 20 : -ww - 20;
    walker.style.scale = dir > 0 ? '1 1' : '-1 1'; // face the way she walks
    walker.querySelector('.walker__say').style.scale = '';
    walker.querySelector('.walker__say').style.transform = dir > 0 ? '' : 'scaleX(-1)'; // keep the words readable
    bob = gsap.fromTo(walker, { y: 0 }, { y: -3, duration: 0.2, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    stepping(true);
    walker.tabIndex = 0;
    tween = gsap.fromTo(walker, { x: from, autoAlpha: 1 }, {
      x: to, duration: (w + ww) / 85, ease: 'none',
      onComplete() {
        stepping(false); bob.kill(); tween = null;
        walker.tabIndex = -1;
        gsap.set(walker, { autoAlpha: 0 });
        later(rand(14000, 28000));
      },
    });
  }
  function later(ms) { setTimeout(walk, ms); }

  const pause = () => { if (!tween) return; tween.pause(); stepping(false); walker.classList.add('is-talking'); };
  const resume = () => { if (!tween) return; walker.classList.remove('is-talking'); tween.resume(); stepping(true); };
  walker.addEventListener('pointerenter', pause);
  walker.addEventListener('pointerleave', resume);
  walker.addEventListener('focus', pause);
  walker.addEventListener('blur', resume);
  walker.addEventListener('click', () => {
    walker.classList.add('is-talking');
    document.querySelector('#education')?.scrollIntoView({ behavior: 'smooth' });
    setTimeout(resume, 900);
  });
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
    .set(ring, { opacity: 1 }, 1.4)
    .to(orbit, { spread: 1, duration: 1.6, ease: 'back.out(1.2)' }, 1.4) // thoughts pop out of the brain
    .from(q('.stars svg path'), { scale: 0, opacity: 0, transformOrigin: '50% 50%', duration: 0.5, stagger: 0.08, ease: 'back.out(3)' }, 1.3)
    .fromTo('.note', { opacity: 0 }, { opacity: 1, duration: 0.4 }, 1.9)
    .to(arrow, { strokeDashoffset: 0, duration: 0.6, ease: 'power2.inOut' }, 2.0);
  return tl;
}
