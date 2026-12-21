// Section 1 · Hero
// eyes follow the pointer, blinks, click/tap to wave, and floating thought
// clouds you can click to ask me about.

import { svgNode, fillDoodles, part, drawable } from './inline-svg.js';

// each thought is a question you can ask me: click it and I answer
const WORK = { href: '#tech', label: 'see what I built ↓' };
const ROOTS = { href: '#education', label: 'where I started ↓' };
const CLOUDS = [
  // how I work, on my left
  { w: 'biology', x: 0.17, y: 0.12, a: 'MSc at Imperial, BTech in biotech. Science is where I started.', go: ROOTS, pose: 'microscope' },
  { w: 'clients', x: 0.07, y: 0.3, a: 'I sit with clients, work out what they actually need, then turn it into a plan the team can build.', go: WORK, pose: 'point' },
  { w: 'curious', x: 0.22, y: 0.45, a: 'I like knowing how things work, from cells to code.', pose: 'curious' },
  { w: 'implementation', x: 0.09, y: 0.6, a: 'Configure it, test it, go live, train the people using it. I see a system all the way through.', go: WORK, pose: 'laptop' },
  { w: 'creative', x: 0.21, y: 0.74, a: 'Off the screen, I write, paint and do theatre.', pose: 'paint' },
  // what I build, on my right
  { w: 'systems', x: 0.83, y: 0.14, a: '3 years at Zifo as a System Analyst, fitting software to real teams.', go: WORK, pose: 'laptop' },
  { w: 'code', x: 0.93, y: 0.34, a: 'Python, JavaScript, YAML, Docker. Enough to build it, not just spec it.', go: WORK, pose: 'laptop' },
  { w: 'data', x: 0.8, y: 0.52, a: 'Built Power BI dashboards from HPLC data that covered 40% more of the client’s reporting needs.', go: WORK, pose: 'point' },
  { w: 'workflows', x: 0.91, y: 0.71, a: 'Moved a whole lab’s workflows into Camunda: 85% more efficient.', go: WORK, pose: 'point' },
  { w: 'automation', x: 0.77, y: 0.89, a: 'A 39-step lab workflow, down to one click.', go: WORK, pose: 'scanner' },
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
  // one speech bubble above my head: hellos and answers both come out of it
  const answer = hero.querySelector('.answer');
  const answerText = answer.querySelector('.answer__text');
  const answerGo = answer.querySelector('.answer__go');
  let hideAnswer = null;
  let rest = () => {}; // back to my plain pose (set once the art is in)
  const quiet = () => {
    rest();
    answer.classList.remove('is-on');
    hero.querySelectorAll('.pill.is-on').forEach((p) => p.classList.remove('is-on'));
  };
  const speak = (text, go, ms) => {
    answerText.textContent = text;
    answerGo.hidden = !go;
    if (go) { answerGo.href = go.href; answerGo.textContent = go.label; }
    answer.classList.remove('is-on');
    void answer.offsetWidth; // restart the pop
    answer.classList.add('is-on');
    clearTimeout(hideAnswer);
    hideAnswer = setTimeout(quiet, ms);
  };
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
  charBtn.replaceChildren(neutral, wave, charBtn.querySelector('.dizzy'));
  const poses = [neutral, wave];

  // the pose that goes with each thought (microscope, laptop, paint…), loaded on first use
  const dizzy = charBtn.querySelector('.dizzy');
  const showPose = (node) => charBtn.querySelectorAll(':scope > svg').forEach((n) => n.classList.toggle('is-off', n !== node));
  const extraPoses = {};
  const loadPose = (name) => (extraPoses[name] ??= svgNode(`assets/character/trisha-${name}.svg`).then((n) => {
    n.classList.add('is-off');
    charBtn.insertBefore(n, dizzy);
    return n;
  }));
  setTimeout(() => new Set(CLOUDS.map((c) => c.pose)).forEach(loadPose), 2500);

  // ---- visibility (pause everything when the hero is off screen) ----
  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(hero);

  // ---- eyes + head ----
  const eyes = ['l', 'r'].map((s) => ({
    s,
    // the pose on show; a thought pose (microscope, laptop…) has its eyes in the same place as neutral
    ellipse: () => part(poses.find((p) => !p.classList.contains('is-off')) ?? neutral, `eye-${s}`).querySelector('ellipse'),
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
  // hovering a cloud: I look at it and tilt my head towards it, thinking about that word
  let thinkingOf = null;
  const lookAtCloud = () => {
    const r = thinkingOf.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    lookAt(cx, r.top + r.height / 2);
    const c = charBtn.getBoundingClientRect();
    headT = cx > c.left + c.width / 2 ? 7 : -7;
  };
  const onPointer = (ev) => {
    lastPointer = performance.now();
    if (thinkingOf) lookAtCloud(); else lookAt(ev.clientX, ev.clientY);
  };
  addEventListener('pointermove', onPointer, { passive: true });
  addEventListener('pointerdown', onPointer, { passive: true });

  // idle: glance around when nobody's moving (this is what phones mostly see)
  let nextGlance = 0;
  function idle(now) {
    if (thinkingOf || now - lastPointer < 3500 || now < nextGlance) return;
    nextGlance = now + rand(1400, 3200);
    if (Math.random() < 0.3) { eyes.forEach((e) => { e.tx = -7; e.ty = -1; }); headT = 0; return; }
    const a = rand(0, Math.PI * 2), d = rand(0.4, 0.9);
    eyes.forEach((e) => { e.tx = Math.cos(a) * 14 * d - 7; e.ty = Math.sin(a) * 10 * d - 1; });
    headT = Math.cos(a) * d * 2.5;
  }

  function blink() {
    if (visible && !waving) { // no blinking mid-wave or mid-faint (eyes stay shut on the floor)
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
    showPose(wave);
    speak(HELLOS[Math.floor(Math.random() * HELLOS.length)], null, 1600);
    if (gsap && !reduce) {
      gsap.fromTo(part(wave, 'arm-r'), { rotation: 0 },
        { rotation: -16, svgOrigin: '276 398', duration: 0.17, ease: 'sine.inOut', yoyo: true, repeat: 7 });
      gsap.fromTo(charBtn, { y: 0 }, { y: -10, duration: 0.18, ease: 'power2.out', yoyo: true, repeat: 1 });
    }
    setTimeout(() => {
      showPose(neutral);
      waving = false;
    }, 1500);
  }
  charBtn.addEventListener('click', sayHi);
  rest = () => { if (!waving) showPose(neutral); };

  // ---- thought clouds: lab words on my left, code words on my right ----
  // x, y = where each cloud floats, as a fraction of the stage
  const pills = CLOUDS.map(({ w, x, y }, i) => {
    const li = document.createElement('li');
    li.className = 'pill';
    li.innerHTML = `<svg class="pill__cloud" aria-hidden="true" focusable="false"><g filter="url(#boil)"><path class="pill__shadow"/><path class="pill__fill"/></g></svg><span>${w}</span><button class="pill__hit" type="button" aria-label="Ask me about ${w}"></button>`;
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

  pills.forEach((p) => {
    p.el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { thinkingOf = p.el; lastPointer = performance.now(); lookAtCloud(); } });
    p.el.addEventListener('pointerleave', () => { thinkingOf = null; });
  });

  // ---- click a thought, I answer it ----
  let asked = false;
  pills.forEach((p, i) => {
    const { a, go, pose } = CLOUDS[i];
    p.el.querySelector('.pill__hit').addEventListener('click', () => {
      asked = true;
      pills.forEach((q) => q.el.classList.toggle('is-on', q === p));
      speak(a, go, 9000);
      if (pose) loadPose(pose).then((n) => { if (!waving && p.el.classList.contains('is-on')) showPose(n); });
      if (gsap && !reduce) gsap.fromTo(charBtn, { y: 0 }, { y: -8, duration: 0.16, ease: 'power2.out', yoyo: true, repeat: 1 });
    });
  });
  document.addEventListener('pointerdown', (e) => { if (!e.target.closest('.pill, .answer, .char')) quiet(); });

  // ---- easter egg: whip the mouse across the clouds and I faint ----
  if (gsap && !reduce) {
    let speed = 0;
    let lastMove = { t: 0, x: 0, y: 0 };
    let hits = []; // [{ el, t }] clouds the mouse ran into lately
    let fainted = false;
    addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const t = performance.now();
      const dt = t - lastMove.t;
      speed = dt > 0 && dt < 120 ? Math.hypot(e.clientX - lastMove.x, e.clientY - lastMove.y) / dt : 0;
      lastMove = { t, x: e.clientX, y: e.clientY };
    }, { passive: true });
    const eyesShut = (shut) => poses.forEach((p) => ['l', 'r'].forEach((s) => {
      part(p, `eye-${s}`).style.transform = shut ? 'scaleY(.08)' : '';
    }));
    const faint = () => {
      fainted = true;
      quiet();
      waving = true; // no waving from the floor
      showPose(neutral);
      const legs = part(neutral, 'legs');
      hits = [];
      charBtn.classList.add('is-dizzy');
      gsap.timeline({
        onComplete: () => {
          charBtn.classList.remove('is-dizzy');
          waving = false;
          fainted = false;
          speak('whoa. not so fast.', null, 2200);
        },
      })
        .to(charBtn, { rotation: 6, duration: 0.1, yoyo: true, repeat: 3, ease: 'sine.inOut', transformOrigin: '50% 100%' })
        .call(() => eyesShut(true))
        // knees give way, then over to the right with my legs folding up
        .to(charBtn, { rotation: 84, y: 6, duration: 0.7, ease: 'bounce.out', transformOrigin: '58% 99%' }, '>')
        .to(legs, { rotation: 70, svgOrigin: '240 545', duration: 0.5, ease: 'back.out(2)' }, '<0.15')
        .to(orbit, { scatter: 1, duration: 0.3, ease: 'back.in(2)' }, '<-0.15') // poof, out of the way
        .to({}, { duration: 1.8 })
        .call(() => eyesShut(false))
        .to(legs, { rotation: 0, duration: 0.4, ease: 'power2.out' })
        .to(charBtn, { rotation: 0, y: 0, duration: 0.8, ease: 'back.out(1.5)' }, '<')
        .to(orbit, { scatter: 0, duration: 1.2, ease: 'elastic.out(1, 0.5)' }, '<0.3'); // and pop back
    };
    pills.forEach((p) => p.el.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse' || fainted || speed < 1.5) return;
      const t = performance.now();
      hits = hits.filter((h) => t - h.t < 900 && h.el !== p.el);
      hits.push({ el: p.el, t });
      if (hits.length >= 3) faint(); // three clouds in under a second, at speed
    }));
  }

  // until someone asks, a thought puffs up now and then to say "I'm clickable"
  if (gsap && !reduce) {
    const nudge = () => {
      if (asked) return;
      if (visible && orbit.spread === 1) {
        const p = pills[Math.floor(Math.random() * pills.length)];
        gsap.fromTo(p.el.querySelector('.pill__cloud'), { scale: 1 }, { scale: 1.14, duration: 0.22, yoyo: true, repeat: 3, ease: 'sine.inOut', transformOrigin: '50% 50%' });
      }
      setTimeout(nudge, 2600);
    };
    setTimeout(nudge, 4200);
  }

  let W = 0, H = 0;
  new ResizeObserver(() => { W = stage.clientWidth; H = stage.clientHeight; drawClouds(); }).observe(stage);

  // spread: 0 = all tucked above my head, 1 = floating in place (intro animates it)
  // scatter: 0 = all clouds out, 1 = the ones where I land have popped (faint)
  const orbit = { spread: reduce || !gsap ? 1 : 0, scatter: 0 };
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
      // clouds where I'm about to land go poof, and pop back when I'm up
      const inFall = sx > W / 2 && sx < W / 2 + 0.95 * H && sy > 0.55 * H;
      const there = inFall ? 1 - orbit.scatter : 1;
      const r = Math.sin(t * p.fx * 0.8 + p.phase) * 2.5 * drift;
      p.el.style.transform = `translate(-50%,-50%) translate(${(x - W / 2).toFixed(1)}px,${(y - H / 2).toFixed(1)}px) rotate(${r.toFixed(2)}deg) scale(${((0.4 + 0.6 * k) * there).toFixed(3)})`;
      p.el.style.opacity = (Math.min(1, k * 2.5) * Math.min(1, there * 1.5)).toFixed(2);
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

  // ---- intro ----
  return intro({ hero, charBtn, ring, orbit, reduce, gsap });
}

function intro({ hero, charBtn, ring, orbit, reduce, gsap }) {
  if (!gsap || reduce) return;
  const q = (s) => hero.querySelectorAll(s);
  const underline = drawable(hero.querySelector('.underline svg'));
  const circle = drawable(hero.querySelector('.circled__ring svg'));

  const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
  tl.fromTo('.hello', { opacity: 0, y: 12, rotation: -9 }, { opacity: 1, y: 0, rotation: -3, duration: 0.6 }, 0)
    .fromTo('h1 .line', { opacity: 0, y: 28 }, { opacity: 1, y: 0, duration: 0.8, stagger: 0.12 }, 0.1)
    .to(underline, { strokeDashoffset: 0, duration: 0.9, ease: 'power2.inOut' }, 0.55)
    .fromTo('.tagline', { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.6 }, 0.7)
    .fromTo('.hero__plain', { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.6 }, 0.95)
    .to(circle, { strokeDashoffset: 0, duration: 0.9, ease: 'power1.inOut' }, 1.1)
    .fromTo(charBtn, { opacity: 0, y: 40, scale: 0.94 }, { opacity: 1, y: 0, scale: 1, duration: 1, ease: 'back.out(1.6)' }, 0.45)
    .set(ring, { opacity: 1 }, 1.4)
    .to(orbit, { spread: 1, duration: 1.6, ease: 'back.out(1.2)' }, 1.2) // thoughts pop out of my head
    .from(q('.stars svg path'), { scale: 0, opacity: 0, transformOrigin: '50% 50%', duration: 0.5, stagger: 0.08, ease: 'back.out(3)' }, 1.3)
    .fromTo('.note', { opacity: 0 }, { opacity: 1, duration: 0.4 }, 1.9);
  return tl;
}
