import { initHero } from './hero.js';
import { initMatchcut } from './matchcut.js';
import { initEdu } from './edu.js';
import { initProjects } from './projects.js';
import { initContact } from './contact.js';
import { fillDoodles } from './inline-svg.js';
import { initTrail } from './trail.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const gsap = window.gsap || null; // CDN; the site still works without it, just stiller
const ScrollTrigger = window.ScrollTrigger || null;

if (gsap && ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true }); // phone address bars shouldn't jolt the pins
}

// reduced motion: stop the line-boil wobble everywhere (shared filter in index.html)
if (reduce) document.querySelectorAll('.svg-defs animate').forEach((a) => a.remove());

// On reload the browser jumps back to the old scroll spot while the page is still
// building, which throws off the pinned section's measurements. Take that job over:
// remember the spot, start at the top, and return once everything is measured.
const SPOT = 'portfolio-scroll';
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
addEventListener('pagehide', () => sessionStorage.setItem(SPOT, String(scrollY)));
const returnTo = Number(sessionStorage.getItem(SPOT)) || 0;
sessionStorage.removeItem(SPOT);

// in-page links (#top, #education…) glide instead of jumping
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  const target = a && document.querySelector(a.getAttribute('href'));
  if (!target) return;
  e.preventDefault();
  history.pushState(null, '', a.getAttribute('href'));
  travelTo(target);
});

// a slow, eased glide so you can watch the trail draw on the way down.
// Any wheel, touch or key from you takes over straight away.
let glide = null;
function travelTo(target) {
  const to = Math.min(target.getBoundingClientRect().top + scrollY, document.documentElement.scrollHeight - innerHeight);
  if (!gsap || reduce) { scrollTo(0, to); return; }
  glide?.kill();
  const pos = { y: scrollY };
  glide = gsap.to(pos, {
    y: to, duration: Math.min(2.2, 0.8 + Math.abs(to - scrollY) / 1200), ease: 'power2.inOut',
    onUpdate: () => scrollTo(0, pos.y),
    onComplete: () => { glide = null; },
  });
}
['wheel', 'touchstart', 'keydown'].forEach((ev) => addEventListener(ev, () => { glide?.kill(); glide = null; }, { passive: true }));

const reveal = () => document.documentElement.classList.add('intro-done');
const report = (err) => console.error(err);

// background ornaments outside the hero (the hero fills its own doodles)
document.querySelectorAll('main > section:not(.hero) .orns').forEach((o) => fillDoodles(o).catch(report));

let rebuildTrail;
try { rebuildTrail = initTrail({ reduce }); } catch (err) { report(err); }

Promise.allSettled([
  initHero({ reduce, gsap }).catch(report).finally(reveal),
  initMatchcut({ reduce, gsap, ScrollTrigger }).catch(report),
  initEdu({ reduce, gsap, ScrollTrigger }).catch(report),
  initProjects({ reduce, gsap, ScrollTrigger }).catch(report),
  initContact({ reduce, gsap }).catch(report),
]).then(() => {
  // layout settles once art and fonts are in; re-measure the pinned sections
  const settle = () => {
    ScrollTrigger?.refresh();
    rebuildTrail?.();
    if (returnTo && !location.hash) scrollTo(0, returnTo);
  };
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(settle);
});
