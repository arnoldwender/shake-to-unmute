# shake-to-unmute — contributor notes

## Project

- Humour web app by Arnold Wender (React 18 + Vite + Tailwind + Framer Motion). Public repository; the licence in
  `LICENSE` is deliberate.
- Live: <https://shake-to-unmute.netlify.app>. The Netlify site builds from `main` on GitHub (`npm run build` ->
  `dist/`): a merge deploys. Static files (`impressum`, `datenschutz`, `llms.txt`, `_headers`, `robots.txt`,
  `sitemap.xml`, `.well-known/security.txt`) live in `public/`; Vite copies only that directory into `dist/`.

## Rules

- **No third-party requests.** Only system fonts; never add Google Fonts or other CDN assets.
- **Legal pages** are static files: `public/impressum/index.html` and `public/datenschutz/index.html`, linked from the
  app footer (readable on purpose). If you add a feature that stores data in the browser or contacts a third party,
  update the Datenschutzerklärung in the same change.
- `localStorage` (`shake-to-unmute-data` via `src/lib/storage.ts`) is read-only on page load and written only after user
  interaction — no `useEffect` that persists state on mount.

## Verification

```bash
npm run typecheck
npm run lint
npm test
npm run build
```
