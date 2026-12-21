// Inline the asset-pack SVGs so their layers can be animated.
//
// Every pack SVG carries the same <defs> (boil, crayon, soft, crayon2, smock).
// index.html holds one shared copy, so we drop each file's own <defs> and
// rename every id="x" to data-part="x". That keeps ids unique even with
// several characters on the page at once. Select layers with part(svg, 'pupil-l').

const cache = new Map();

export function fetchSVG(url) {
  if (!cache.has(url)) {
    // no-cache = revalidate (cheap 304s), so updated art always shows
    cache.set(url, fetch(url, { cache: 'no-cache' }).then((r) => {
      if (!r.ok) throw new Error(`Could not load ${url} (${r.status})`);
      return r.text();
    }));
  }
  return cache.get(url);
}

export async function svgNode(url, { preserveAspectRatio } = {}) {
  const text = await fetchSVG(url);
  const svg = new DOMParser().parseFromString(text, 'image/svg+xml').documentElement;
  svg.querySelectorAll('defs').forEach((d) => d.remove());
  svg.querySelectorAll('[id]').forEach((el) => {
    el.setAttribute('data-part', el.id);
    el.removeAttribute('id');
  });
  svg.removeAttribute('width');
  svg.removeAttribute('height');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  if (preserveAspectRatio) svg.setAttribute('preserveAspectRatio', preserveAspectRatio);
  return document.importNode(svg, true);
}

export async function fillSVG(el, url, opts) {
  const node = await svgNode(url, opts);
  el.replaceChildren(node);
  return node;
}

export const part = (root, name) => root.querySelector(`[data-part="${name}"]`);

/** Fill every [data-doodle="name"] inside root with assets/doodles/name.svg */
export function fillDoodles(root = document) {
  return Promise.all([...root.querySelectorAll('[data-doodle]')].map((el) =>
    fillSVG(el, `assets/doodles/${el.dataset.doodle}.svg`, { preserveAspectRatio: el.dataset.par })));
}

/** Prepare an inlined doodle's stroke so it can be "drawn" (dashoffset → 0). */
export function drawable(svg) {
  return [...svg.querySelectorAll('path')].map((p) => {
    const len = p.getTotalLength();
    p.style.strokeDasharray = `${len} ${len}`;
    p.style.strokeDashoffset = `${len}`;
    return p;
  });
}
