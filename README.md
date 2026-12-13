# SILVA Guest House

A bilingual (Latvian/Russian) portfolio concept website for a fictional countryside guest house in Latvia. The accommodation, prices, amenities, images, and location are demonstrative; no real bookings or contact messages are sent.

## Run locally

```bash
npm install
npm run dev
```

## Scripts

- `npm run dev` — local development server
- `npm run build` — TypeScript check and production build
- `npm run lint` — Oxlint
- `npm run preview` — preview the production build

## Routes

`/`, `/accommodation`, `/accommodation/:slug`, `/experiences`, `/gallery`, `/about`, `/booking`, `/contact`, and `/privacy`. Unknown paths show a localized 404 page. Vite's SPA fallback supports direct route loads in development and preview.

## Notes

- Language preference is saved in `localStorage`.
- Gallery lightbox supports keyboard arrows and Escape.
- Booking and contact forms validate locally and never transmit or save form data.
- Photos are loaded from Unsplash URLs and require an internet connection.
- This is a fictional concept, not a real hospitality business.
