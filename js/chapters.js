// The chapter index: ① where I started ② what I build ③ say hi, pinned to the side of
// the window once you're past the hero. The chapter you're in gets stamped, says its
// name for a moment, and stamps the matching number by that section's heading.
// On phones it's a bar at the bottom that only shows when you need it: arriving in a
// new chapter, scrolling back up, or reaching the end. Reading down, it gets out of the way.

export function initChapters() {
  const nav = document.querySelector('.chapters');
  if (!nav) return;
  const links = [...nav.querySelectorAll('a')];
  const secs = links.map((a) => document.querySelector(a.getAttribute('href')));
  const stops = secs.map((s) => s?.querySelector('.stop'));
  let cur = null;
  let quiet;
  let lastY = scrollY;
  let hideLater;
  let arrived = 0;
  const show = (ms) => {
    nav.classList.add('is-shown');
    clearTimeout(hideLater);
    if (ms) hideLater = setTimeout(() => nav.classList.remove('is-shown'), ms);
  };

  const update = () => {
    const line = innerHeight * 0.45;
    let i = -1;
    secs.forEach((s, k) => { if (s && s.getBoundingClientRect().top <= line) i = k; });
    const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
    if (atEnd) i = secs.length - 1;
    const dy = scrollY - lastY;
    if (Math.abs(dy) > 6) {
      const justArrived = Date.now() - arrived < 1800; // let a new chapter's name show for a moment
      if (dy < 0 || atEnd) show();
      else if (!justArrived && !nav.matches(':hover, :focus-within')) { clearTimeout(hideLater); nav.classList.remove('is-shown'); }
      lastY = scrollY;
    }
    if (i === cur) return;
    cur = i;
    nav.classList.toggle('is-on', i >= 0);
    links.forEach((a, k) => (k === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    if (i < 0) return;
    stops[i]?.classList.add('is-reached');
    links.forEach((a) => a.classList.remove('is-telling'));
    links[i].classList.add('is-telling');
    arrived = Date.now();
    show(1800);
    clearTimeout(quiet);
    quiet = setTimeout(() => links[i].classList.remove('is-telling'), 1600);
  };

  let queued = false;
  const later = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; update(); });
  };
  addEventListener('scroll', later, { passive: true });
  addEventListener('resize', later);
  update();
}
