// Section 5 · Contact: the end of the trail.
// I'm painting when you arrive; the links on my sign paint in one by one,
// then I put the brush down and wave goodbye. Click me and I wave again.

import { svgNode, part } from './inline-svg.js';

export async function initContact({ reduce, gsap }) {
  const sec = document.querySelector('.contact');
  if (!sec) return;
  const me = sec.querySelector('.contact__me');
  const links = [...sec.querySelectorAll('.canvas__links li')];

  // copy my email, for people whose mail app doesn't open from a link
  sec.querySelectorAll('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(btn.dataset.copy);
        btn.textContent = 'copied!';
      } catch {
        btn.textContent = 'hmm, select it';
      }
      setTimeout(() => { btn.textContent = 'copy'; }, 1600);
    });
  });

  const [paint, wave] = await Promise.all([
    svgNode('assets/character/trisha-paint.svg'),
    svgNode('assets/character/trisha-wave.svg'),
  ]);
  me.prepend(paint, wave);
  // the brush is drawn with the props, not the arm: hand it to the arm so they move together
  const brushTip = part(paint, 'prop')?.firstElementChild;
  if (brushTip) part(paint, 'arm-r').append(brushTip);
  me.querySelector('noscript')?.remove();

  const show = (pose) => { paint.classList.toggle('is-off', pose !== paint); wave.classList.toggle('is-off', pose !== wave); };

  let waving = false;
  const sayBye = () => {
    if (waving) return;
    waving = true;
    show(wave);
    me.classList.add('is-waving');
    if (gsap && !reduce) {
      gsap.fromTo(part(wave, 'arm-r'), { rotation: 0 },
        { rotation: -16, svgOrigin: '276 398', duration: 0.17, ease: 'sine.inOut', yoyo: true, repeat: 9 });
    }
    setTimeout(() => { me.classList.remove('is-waving'); waving = false; }, 2200);
  };
  me.addEventListener('click', sayBye);

  if (!gsap || reduce) { show(wave); return; } // no show: just me, waving pose, links all there

  show(paint);
  gsap.set(links, { clipPath: 'inset(0% 100% 0% 0%)' });
  const brush = gsap.to(part(paint, 'arm-r'), {
    rotation: 7, svgOrigin: '276 398', duration: 0.25, ease: 'sine.inOut', yoyo: true, repeat: -1, paused: true,
  });

  // paint the sign once, the first time you get here
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    brush.play();
    gsap.to(links, {
      clipPath: 'inset(0% 0% 0% 0%)', duration: 0.55, ease: 'power2.inOut', stagger: 0.32, delay: 0.3,
      onComplete: () => {
        brush.pause(0);
        gsap.set(links, { clearProps: 'clipPath' });
        setTimeout(sayBye, 250);
      },
    });
  }, { threshold: 0.45 });
  io.observe(sec.querySelector('.canvas'));
}
