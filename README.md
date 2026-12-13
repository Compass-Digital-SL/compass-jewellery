# Bezelwright, a Compass Digital concept

A one-page showcase for a fictional jeweller in Colombo. Static HTML, CSS and JavaScript; no build step is needed to serve it.

## Run locally

```bash
npx serve .
```

## Test

```bash
npm test
```

## Rebuild the 3D bundle

The scene source is `src/scene.js`; the page loads the bundled `assets/js/scene.min.js`. After changing the source:

```bash
npm install --no-save three@0.187.0 esbuild@0.28.2
npx esbuild src/scene.js --bundle --format=esm --minify --target=es2020 --legal-comments=eof --outfile=assets/js/scene.min.js
```

## Deploy

Vercel, no framework, output directory `.`, production branch `main`.

See `DESIGN.md` for the design, `PROJECT-HANDOVER.md` for what to replace before a real launch, and `CREDITS.md` for photographs, fonts and code.
