// Section 2 · Education flip cards
// Hover flips a card on desktop; a click, tap, Enter or Space flips it and keeps it flipped.
// On scroll the cards drop in like postcards, and the first one peeks at its back
// so people know there's something there.

import { fillSVG } from './inline-svg.js';

export async function initEdu({ reduce, gsap, ScrollTrigger }) {
  const sec = document.querySelector('.edu');
  const cards = [...sec.querySelectorAll('.card')];

  cards.forEach((card) => {
    const btn = card.querySelector('.card__flip');
    btn.addEventListener('click', () => {
      const on = card.classList.toggle('is-flipped');
      btn.setAttribute('aria-pressed', String(on));
    });
  });

  await Promise.all([
    ...[...sec.querySelectorAll('[data-emblem]')].map((el) => fillSVG(el, `assets/education/emblem-${el.dataset.emblem}.svg`)),
    ...[...sec.querySelectorAll('[data-cameo]')].map((el) => fillSVG(el, `assets/character/${el.dataset.cameo}.svg`)),
  ]);

  if (!gsap || !ScrollTrigger || reduce) return;

  gsap.set(cards, { opacity: 0, y: 60, rotation: (i) => (i % 2 ? 6 : -6) });
  ScrollTrigger.create({
    trigger: sec.querySelector('.edu__cards'),
    start: 'top 80%',
    once: true,
    onEnter: () => {
      gsap.to(cards, {
        opacity: 1, y: 0, rotation: 0,
        duration: 0.9, ease: 'back.out(1.5)', stagger: 0.12,
        clearProps: 'transform', // hand the tilt back to CSS
      });
      // the peek: half-turn the first card and back
      const first = cards[0].querySelector('.card__inner');
      gsap.timeline({ delay: 1.3 })
        .to(first, { rotationY: 38, duration: 0.45, ease: 'power2.out' })
        .to(first, { rotationY: 0, duration: 0.7, ease: 'back.out(2)', clearProps: 'transform' });
    },
  });
}
