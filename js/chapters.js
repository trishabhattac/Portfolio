// The chapter index: ① where I started ② what I build ③ say hi, pinned to the side of
// the window once you're past the hero. The chapter you're in gets stamped, says its
// name for a moment, and stamps the matching number by that section's heading.

export function initChapters() {
  const nav = document.querySelector('.chapters');
  if (!nav) return;
  const links = [...nav.querySelectorAll('a')];
  const secs = links.map((a) => document.querySelector(a.getAttribute('href')));
  const stops = secs.map((s) => s?.querySelector('.stop'));
  let cur = null;
  let quiet;

  const update = () => {
    const line = innerHeight * 0.45;
    let i = -1;
    secs.forEach((s, k) => { if (s && s.getBoundingClientRect().top <= line) i = k; });
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 4) i = secs.length - 1;
    if (i === cur) return;
    cur = i;
    nav.classList.toggle('is-on', i >= 0);
    links.forEach((a, k) => (k === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    if (i < 0) return;
    stops[i]?.classList.add('is-reached');
    links.forEach((a) => a.classList.remove('is-telling'));
    links[i].classList.add('is-telling');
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
