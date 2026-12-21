import { initHero } from './hero.js';
import { initMatchcut } from './matchcut.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const gsap = window.gsap || null; // CDN; the site still works without it, just stiller
const ScrollTrigger = window.ScrollTrigger || null;

if (gsap && ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true }); // phone address bars shouldn't jolt the pins
}

// reduced motion: stop the line-boil wobble everywhere (shared filter in index.html)
if (reduce) document.querySelectorAll('.svg-defs animate').forEach((a) => a.remove());

const reveal = () => document.documentElement.classList.add('intro-done');
const report = (err) => console.error(err);

Promise.allSettled([
  initHero({ reduce, gsap }).catch(report).finally(reveal),
  initMatchcut({ reduce, gsap, ScrollTrigger }).catch(report),
]).then(() => {
  // layout settles once art and fonts are in; re-measure the pinned sections
  document.fonts?.ready.then(() => ScrollTrigger?.refresh());
});
