// The trail: one dotted, hand-drawn line from the hero down through every stop
// (① the lab, ② the code, ③ say hi). It draws itself as you scroll, with a little
// walking me at its tip. The stops are real elements in each section (.stop b),
// so the line is rebuilt whenever the layout moves.

const NS = 'http://www.w3.org/2000/svg';

export function initTrail({ reduce }) {
  const main = document.querySelector('main');
  const hero = document.querySelector('.hero');
  const stops = [...document.querySelectorAll('.stop b')];
  if (!main || !hero || !stops.length) return;

  const layer = document.createElement('div');
  layer.className = 'trail';
  layer.setAttribute('aria-hidden', 'true');
  layer.innerHTML = `
    <svg>
      <defs><mask id="trail-reveal" maskUnits="userSpaceOnUse"><path class="trail__reveal" /></mask></defs>
      <path class="trail__line" mask="url(#trail-reveal)" />
    </svg>
    <span class="trail__walker"><img src="assets/character/trisha-walk-1.svg" alt=""><img src="assets/character/trisha-walk-2.svg" alt=""></span>`;
  main.prepend(layer);

  const svg = layer.querySelector('svg');
  const line = layer.querySelector('.trail__line');
  const reveal = layer.querySelector('.trail__reveal');
  const walker = layer.querySelector('.trail__walker');

  let total = 0;
  let keys = []; // [{ y, l }]: the start and each stop

  // a fixed wobble, so the line looks hand-drawn but doesn't jitter on every rebuild
  const wobble = (i) => Math.sin(i * 12.9898) * 43758.5453 % 1 * 16;

  const build = () => {
    const box = main.getBoundingClientRect();
    const w = main.clientWidth;
    const h = main.offsetHeight; // not scrollHeight: that would include this very svg and grow forever
    svg.setAttribute('width', w);
    svg.setAttribute('height', h);
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);

    const at = (el) => {
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top };
    };
    const heroBox = hero.getBoundingClientRect();
    const start = { x: w / 2, y: heroBox.bottom - box.top - 40 };
    const pins = stops.map(at);
    const margin = w < 700 ? 12 : Math.max(28, w * 0.04);
    const sides = [margin, margin, margin]; // each leg drops down the left edge (the right side is busy with the laptop note)

    // waypoints: start → stop 1 directly, then each leg drops down a side margin
    const pts = [start];
    pins.forEach((p, i) => {
      const a = pts[pts.length - 1];
      if (i > 0 && p.y - a.y > 260) {
        const side = sides[i] ?? margin;
        const top = a.y + 110;
        const bottom = p.y - 110;
        pts.push({ x: side, y: top });
        for (let y = top + 240, k = 0; y < bottom - 120; y += 240, k++) {
          pts.push({ x: side + (side < w / 2 ? 1 : -1) * wobble(i * 10 + k), y });
        }
        pts.push({ x: side, y: bottom });
      } else {
        pts.push({ x: (a.x + p.x) / 2 - 40, y: (a.y + p.y) / 2 });
      }
      pts.push(p);
    });

    // smooth curve through the points (Catmull-Rom → cubic Béziers)
    let d = `M${pts[0].x},${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[i + 2] || p2;
      d += ` C${p1.x + (p2.x - p0.x) / 6},${p1.y + (p2.y - p0.y) / 6} ${p2.x - (p3.x - p1.x) / 6},${p2.y - (p3.y - p1.y) / 6} ${p2.x},${p2.y}`;
    }
    line.setAttribute('d', d);
    reveal.setAttribute('d', d);
    total = line.getTotalLength();
    reveal.style.strokeDasharray = `${total} ${total}`;

    // keyframes: where along the line each stop sits, and how far down the page it is.
    // Between two stops the line draws at an even pace, however much it wanders sideways.
    const lengthAt = (pt) => {
      let best = 0;
      let dist = Infinity;
      for (let l = 0; l <= total; l += 4) {
        const q = line.getPointAtLength(l);
        const d = (q.x - pt.x) ** 2 + (q.y - pt.y) ** 2;
        if (d < dist) { dist = d; best = l; }
      }
      return best;
    };
    keys = [{ y: start.y, l: 0 }, ...pins.map((p) => ({ y: p.y, l: lengthAt(p) }))];
    keys[keys.length - 1].l = total;
    update();
  };

  let lastX = 0;
  const update = () => {
    if (!total) return;
    if (reduce) { reveal.style.strokeDashoffset = 0; stops.forEach((b) => b.parentElement.classList.add('is-reached')); return; } // just show the whole trail
    // the tip follows a line a bit below the middle of the screen
    // …sliding down to the bottom edge near the end of the page, so the last stop is always reached
    const left = document.documentElement.scrollHeight - innerHeight - scrollY;
    const near = Math.max(0, 1 - left / innerHeight);
    const target = scrollY + innerHeight * (0.62 + 0.38 * near) - (main.getBoundingClientRect().top + scrollY);
    let l = total;
    for (let i = 0; i < keys.length; i++) {
      if (target < keys[i].y) {
        const a = keys[i - 1];
        const b = keys[i];
        l = a ? a.l + (b.l - a.l) * ((target - a.y) / (b.y - a.y)) : 0;
        break;
      }
    }
    reveal.style.strokeDashoffset = total - l;
    stops.forEach((b, i) => b.parentElement.classList.toggle('is-reached', l >= keys[i + 1].l - 4));

    const p = line.getPointAtLength(l);
    const shown = l > 30;
    walker.classList.toggle('is-on', shown);
    walker.classList.toggle('is-step', Math.floor(l / 28) % 2 === 1);
    if (Math.abs(p.x - lastX) > 1) walker.classList.toggle('is-left', p.x < lastX);
    lastX = p.x;
    walker.style.transform = `translate(${p.x}px, ${p.y}px)`;
  };

  const soon = (fn) => {
    let queued = false;
    return () => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; fn(); }); };
  };
  addEventListener('scroll', soon(update), { passive: true });
  const rebuild = soon(build);
  new ResizeObserver(rebuild).observe(main);
  addEventListener('load', rebuild);
  build();
  return rebuild;
}
