import { initHero } from './hero.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const gsap = window.gsap || null; // CDN; the site still works without it, just stiller

if (gsap && window.ScrollTrigger) gsap.registerPlugin(window.ScrollTrigger);

// reduced motion: stop the line-boil wobble everywhere (shared filter in index.html)
if (reduce) document.querySelectorAll('.svg-defs animate').forEach((a) => a.remove());

const reveal = () => document.documentElement.classList.add('intro-done');

initHero({ reduce, gsap })
  .catch((err) => console.error(err))
  .finally(reveal);
