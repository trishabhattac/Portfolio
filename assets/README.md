# Trisha portfolio asset pack

All of the artwork is original and hand-coded in SVG in a storybook, coloured-pencil style. Each SVG has a matching 2x PNG in the `png/` folder next to it.

## character/
| file | use |
|---|---|
| trisha-neutral.svg | hero; eyes follow the cursor |
| trisha-neutral-noglasses.svg | alternative without glasses |
| trisha-wave.svg | on click, and in the contact section |
| trisha-walk-1.svg / trisha-walk-2.svg | swap every ~200 ms to walk across the page |
| trisha-laptop.svg | transition into the match-cut section |
| trisha-scanner.svg | Raspberry Pi project cameo |
| trisha-microscope.svg | HIV project cameo |
| trisha-paint.svg | painting nod, contact section |
| trisha-point.svg | pointing at a big number or the next section |

**Animation hooks (ids inside each character SVG):**
- `#char-root` holds the line-boil wobble filter.
- `#head` can tilt or bob; its transform-origin is the neck.
- `#eye-l`, `#eye-r` blink with `scaleY(.08)` for about 110 ms.
- `#pupil-l`, `#pupil-r` move with translate to follow the cursor. The pupils are drawn looking slightly right, so subtract `(7px, 1px)` to centre them.
- `#glasses` can be toggled on and off.
- `#arm-l`, `#arm-r` rotate around the shoulder.
- `#legs` and `#prop` hold the legs and the pose's prop.

**Inline the SVG** (don't use an `<img>` tag) wherever you need these hooks. Only one inline character should be on the page at a time, because the ids repeat across poses.

## projects/
- raspberry-pi-barcode
- hplc-dashboard
- camunda-bpmn
- l7-39-clicks
- hiv-integration-sites
- iit-kinase-docking

These are textless, so lay the numbers and titles over them as HTML.

## education/
Round emblems for Stanford, Imperial, Heritage and IIT Indore. Use these instead of the official logos.

## badges/
`cert-badge.svg` is a rosette with an empty centre for the certification name.

## doodles/
Stars, an underline, an arrow and a squiggle circle in maroon.

## videos/
Text match cuts, 1080×1080, 7 seconds, H.264.
- `matchcut-{automated|data|systems}-terminal.mp4` is the dark terminal style with a blush highlight.
- `matchcut-{automated|data|systems}-paper.mp4` is the cream paper style with a maroon highlight.

Use them as `<video muted loop playsinline autoplay>`. Every line in them comes from Trisha's real work.

## demo.html
A live demo of the hero section: cursor-tracking eyes, blinking, click to wave, orbiting words and a walker. Open it in a browser.

## Colours and fonts
- Colours: cream `#F6EFE4` · maroon `#7A1F2E` · blush `#E8B4B8` · ink `#231C1C` · gold `#C9A24A` · blue `#5B8DB8`
- Fonts: Fraunces (headings) · JetBrains Mono (tech) · Caveat (handwritten)
