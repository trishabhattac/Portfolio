// The thinking brain above my head: a bumpy blush brain full of jumbled
// scribbles that keep drawing, tangling, erasing and re-scribbling.

const NS = 'http://www.w3.org/2000/svg';
const CX = 150, CY = 92, RX = 118, RY = 70;
const INKS = [
  { c: '#7A1F2E', w: 2.4 }, // maroon
  { c: '#231C1C', w: 1.6 }, // ink
  { c: '#5B8DB8', w: 1.8 }, // a touch of blue
  { c: '#C9A24A', w: 1.8 }, // a touch of gold
];

const rand = (a, b) => a + Math.random() * (b - a);
const el = (name, attrs = {}) => {
  const n = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  return n;
};

// Catmull-Rom → cubic Bézier, so random points become a smooth pencil line
function smooth(pts, closed = false) {
  const p = closed ? [pts.at(-1), ...pts, pts[0], pts[1]] : [pts[0], ...pts, pts.at(-1)];
  let d = `M${p[1][0].toFixed(1)} ${p[1][1].toFixed(1)}`;
  for (let i = 1; i < p.length - 2; i++) {
    const [p0, p1, p2, p3] = [p[i - 1], p[i], p[i + 1], p[i + 2]];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return closed ? d + 'Z' : d;
}

function brainOutline() {
  const pts = [];
  for (let i = 0; i < 40; i++) {
    const t = (i / 40) * Math.PI * 2;
    const bump = 1 + 0.055 * Math.sin(t * 11 + 0.6);           // the folds
    const flat = Math.sin(t) > 0 ? 0.86 : 1;                     // flatter underside
    pts.push([CX + Math.cos(t) * RX * bump, CY + Math.sin(t) * RY * bump * flat]);
  }
  return smooth(pts, true);
}

function scribble() {
  // loopy, overlapping thought-lines that wander all over the brain
  const pts = [];
  let a = rand(0, Math.PI * 2);
  for (let i = 0, n = Math.round(rand(14, 20)); i < n; i++) {
    a += rand(1.2, 2.8); // big jumps in angle = lots of crossings
    const r = Math.sqrt(Math.random()) * 0.9;
    pts.push([CX + Math.cos(a) * RX * r, CY + Math.sin(a) * RY * r * 0.9]);
  }
  return smooth(pts);
}

export function initBrain(box, { gsap, reduce }) {
  const svg = el('svg', { viewBox: '0 0 300 220', 'aria-hidden': 'true', focusable: 'false' });
  const root = el('g', { filter: 'url(#boil)' });
  const outline = brainOutline();

  const clip = el('clipPath', { id: 'brain-clip' });
  clip.append(el('path', { d: outline }));
  const defs = el('defs');
  defs.append(clip);

  const brain = el('g');
  brain.append(
    el('path', { d: outline, fill: '#F6D9D4', filter: 'url(#crayon)' }),
    el('path', { d: 'M150 28 C140 58 162 92 146 128 C140 142 150 150 148 160', fill: 'none', stroke: '#231C1C', 'stroke-width': 1.8, 'stroke-linecap': 'round', opacity: 0.5 }),
  );
  const lines = el('g', { 'clip-path': 'url(#brain-clip)', fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  const paths = INKS.map(({ c, w }) => {
    const p = el('path', { d: scribble(), stroke: c, 'stroke-width': w });
    lines.append(p);
    return p;
  });
  brain.append(lines, el('path', { d: outline, fill: 'none', stroke: '#231C1C', 'stroke-width': 2.2, 'stroke-linejoin': 'round' }));

  // thought bubbles rising from my head
  const dots = [el('circle', { cx: 152, cy: 180, r: 8 }), el('circle', { cx: 144, cy: 204, r: 5 })];
  dots.forEach((d) => d.setAttribute('style', 'fill:#FFFDF8;stroke:#231C1C;stroke-width:2'));

  root.append(brain, ...dots);
  svg.append(defs, root);
  box.append(svg);

  if (!gsap || reduce) return; // static, fully drawn scribbles

  // each line: draw in → hold → erase forward → new scribble → again
  paths.forEach((p, i) => {
    const loop = () => {
      p.setAttribute('d', scribble());
      const len = p.getTotalLength();
      p.style.strokeDasharray = `${len} ${len}`;
      gsap.timeline({ onComplete: loop })
        .fromTo(p, { strokeDashoffset: len }, { strokeDashoffset: 0, duration: rand(2, 3.2), ease: 'sine.inOut' })
        .to(p, { strokeDashoffset: -len, duration: rand(1.4, 2), ease: 'sine.in' }, `+=${rand(0.3, 1.2)}`);
    };
    gsap.delayedCall(i * 0.7, loop);
  });

  // a little "hmm" wobble and the bubbles bobbing
  gsap.to(brain, { rotation: 2.5, svgOrigin: '150 150', duration: 2.4, ease: 'sine.inOut', yoyo: true, repeat: -1 });
  gsap.fromTo(brain, { scale: 0.98 }, { scale: 1.03, svgOrigin: '150 150', duration: 1.7, ease: 'sine.inOut', yoyo: true, repeat: -1 });
  dots.forEach((d, i) => gsap.to(d, { y: -4, duration: 0.9 + i * 0.3, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: i * 0.4 }));
}
