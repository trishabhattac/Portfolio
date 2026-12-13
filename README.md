# Trisha Bhattacharyya — Portfolio

A compact, responsive portfolio built around an interactive orbit map. Explore experience, education, practical skills, certifications, professional strengths, and client-facing project examples by clicking or tapping a planet, or by using the keyboard. Each planet travels on its own orbit; selecting it enlarges the planet before its details animate into view. The portrait, label, and name enter in sequence, and the supplied portrait is displayed in a circular crop. No build step or external packages are required.

## Preview locally

Open `index.html` in a browser, or run `python3 -m http.server 8000` from this folder and visit `http://localhost:8000`.

## Update content

Edit the matching panel templates in `index.html`. The orbit map and its panel behavior are in `script.js`; layout and colors are in `styles.css`. The current profile image, downloadable CV, and Zifo, Imperial, and Heritage logo assets are included locally in `assets/`.

To add more personal photos later, place them in `assets/` and link them from a panel or a small visual detail. The current design intentionally keeps the first view short and visual.

## Publish

This project is published with GitHub Pages from the `main` branch and repository root. After changes are pushed, GitHub Pages updates the public site:

https://trishabhattac.github.io/Portfolio/

Add that URL to LinkedIn under **Featured → Add a link** or **Contact info → Website**.
