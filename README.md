# Trisha Bhattacharyya · portfolio

A hand-drawn, storybook-style portfolio: plain HTML, CSS and JS, with GSAP from a CDN. No build step.

## Preview locally

The page loads its SVGs with `fetch`, so it needs a local server (opening the file directly won't work):

```sh
python3 -m http.server 8000
# then open http://localhost:8000
```

## Layout

- `index.html`: the page, plus the shared hand-drawn SVG filters (`#boil`, `#crayon`, …)
- `css/style.css`: all styles
- `js/main.js`: entry point
- `js/inline-svg.js`: inlines asset SVGs, renaming their ids to `data-part` so many poses can share a page
- `js/hero.js`: section 1 (eyes, blink, wave, orbiting words, walker, intro)
- `js/brain.js`: the scribbly thinking brain above my head
- `assets/`: the art pack (see `assets/README.md`), CV in `assets/cv/`

## Status

Being rebuilt section by section on the `redesign` branch. `main` still serves the old site on GitHub Pages until the redesign is merged.
