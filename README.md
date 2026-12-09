# Ryno: Logistics Website

A responsive logistics website built with React and Vite. It lets a visitor get a freight quote, book a shipment, track a consignment, check pincode serviceability, and explore delivery performance and the hub network.

**Live site:** https://ryno-suvetha.netlify.app
**Repository:** https://github.com/suvetha-chandru/ryno_suvetha

## Pages

| Route | What it contains |
|---|---|
| `/` | Hero with a 3D truck and the quote / track / pincode widget, How It Works (booking to proof of delivery), Fleet, and a KPI overview with a "Know more" link |
| `/performance` | Full KPI dashboard (period and region filters, gauges, sparklines, definitions) and the interactive network map with hub details |
| `/services` | Service catalogue, partner section (shippers and drivers) and FAQ |
| `*` | 404 page |

## KPIs shown

Deliveries completed, on-time delivery rate, average delivery time and fleet utilisation, each with a trend against the previous period. Secondary quality metrics (first-attempt delivery, RTO and more) appear on the performance page.

## Features

- **Quote:** route and vehicle based estimate with weight validation per vehicle class, GST line, ETA and a booking handoff
- **Booking:** accessible modal with validation (mobile numbers, GSTIN, pickup date and slot, goods value, e-way bill note), payment mode (prepaid, to-pay, credit) and an LR number on confirmation
- **Tracking:** shipment timeline for sample consignments and for shipments booked in the same browser
- **Pincode check:** serviceable or non-serviceable result
- **Network map:** SVG map of India with hubs and lanes, road (surface) and air layers, and a hub detail panel, operable by keyboard
- **How It Works:** scroll-linked stepper on desktop and a list on mobile
- **Accessibility:** skip link, labelled forms, keyboard-operable tabs, chips and filters, visible focus styles, live regions and reduced-motion support
- **Performance:** route-level code splitting, a lazy-loaded 3D scene that pauses when off-screen, with a fallback if WebGL fails

## Tech stack

React 18 · Vite · React Router · Framer Motion · three.js with React Three Fiber and Drei · lucide-react · ESLint

## Run locally

```bash
npm install
npm run dev      # development server
npm run lint     # ESLint
npm run build    # production build into dist/
npm run preview  # preview the production build
```

## Project structure

```
src/
  components/   home, kpi, network, layout and ui components
  pages/        route-level pages
  data/         cities, fleet, services, KPIs, hubs and lanes, FAQs, sample shipments
  hooks/        usePageMeta (per-page title and description)
  styles/       design tokens and section stylesheets
public/         favicon and the SPA rewrite rule (_redirects)
scripts/        map data generator
```

## Data and demo behaviour

This is a front-end submission, so there is no backend.

- Quotes, tracking, KPI values, hub statistics and fleet data are **sample data** held in `src/data/` and labelled "Sample data" in the UI.
- Bookings are saved in the browser's `localStorage`. They exist only on the device they were made on, and can be tracked with the LR number shown on confirmation.
- The driver application and newsletter forms validate input but do not send it anywhere.
- App-store badges and the Privacy and Terms links show "Coming soon".

## Design decisions

- **Navy and white section rhythm** with an orange accent, defined as design tokens.
- **Quote, track and pincode in the hero**, so the main actions are available within seconds.
- **KPIs split in two:** a four-number overview on the home page and the full filterable dashboard on its own page.
- **Logistics vocabulary:** LR number, consignee, prepaid / to-pay / credit, FTL and LTL, hub sort, line-haul, first, middle and last mile, e-POD, COD, RTO and NDR.

## Known limitations

- No backend: booking, tracking and applications are client-side demos.
- The quote engine is simplified: a flat 18% GST assumption, no tolls, fuel surcharge or accessorial charges, and actual weight only (volumetric weight is explained but not calculated).
- The e-way bill note is a simplified summary.
- The 3D scene is lazy-loaded but its chunk is large (about 950 kB, 260 kB gzipped).
- Canonical and Open Graph URLs are placeholders until a real domain is attached.

## What I would do with more time

- Add a real API for quotes, bookings and tracking
- Calculate chargeable weight from dimensions, and make taxes configurable
- Slim down the 3D scene and the map animations on low-end mobile devices
- Add automated tests for the quote, booking and tracking logic
- Clean up the appended CSS override blocks

## Map data

The India map is pre-generated and committed in `src/data/`. `scripts/build-india-map.mjs` regenerates it from `scripts/data/india.geojson`. This is not needed to run the site.

## Deployment

Deployed on Netlify from the `main` branch. The SPA rewrite for client-side routes is in `public/_redirects`.
