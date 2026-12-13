# Trisha Bhattacharyya — Portfolio

A responsive, no-build portfolio site built with HTML, CSS, and a small JavaScript enhancement for interactive disclosures. It works as a static site: there are no packages to install and no development server is required.

## Preview locally

Open `index.html` in a browser. For local server preview, run `python3 -m http.server 8000` from this folder, then visit `http://localhost:8000`.

## Add photos and personal details

The personal gallery currently contains illustrated placeholders. When ready:

1. Create an `assets` folder beside `index.html`.
2. Add your chosen, web-sized image files there.
3. Replace each `.gallery-placeholder` in `index.html` with an `<img>` using the matching `assets/your-image.jpg` path and a short descriptive `alt` text.
4. Update the gallery captions with the interests, places, or stories you want to share.

The contact section links to email, LinkedIn, and Vizzy. It intentionally does not publish the phone number from the source CV; add it only if you want it public.

## Update portfolio details

Edit the relevant section in `index.html` to update roles, dates, certifications, skills, or contact links. Certification dates are not included yet; add them when confirmed.

## Publish

This folder can be deployed as a static site on services such as GitHub Pages, Netlify, or Cloudflare Pages. Choose a host, upload or connect this project folder, and use the host's default static-site settings (no build command; publish the project root). Publishing requires a hosting account and a domain is optional.
