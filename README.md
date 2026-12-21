# Space Dashboard

[![React + TypeScript](https://img.shields.io/badge/React%20%2B%20TypeScript-Vite%20%7C%20Tailwind%20v4-3178C6)](#design-system--performance)
[![No Backend](https://img.shields.io/badge/Backend-Zero%20%2F%20Client--Only-2ea44f)](#caching--offline-behavior)
[![Version](https://img.shields.io/badge/Version-v1.0.0-blue)](https://github.com/ismimberkay/space-dashboard/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

<p align="center">
  <a href="https://berkaymanci.cloud/"><img src="https://img.shields.io/badge/WEB-berkaymanci.cloud-0F172A?style=for-the-badge&labelColor=1E293B" alt="berkaymanci.cloud" /></a>
  <a href="mailto:contact@berkaymanci.cloud"><img src="https://img.shields.io/badge/MAIL-contact%40berkaymanci.cloud-2563EB?style=for-the-badge&labelColor=1E293B" alt="contact@berkaymanci.cloud" /></a>
</p>

**Live Demo:** [https://ismimberkay.github.io/space-dashboard/](https://ismimberkay.github.io/space-dashboard/)

> [!NOTE]
> **Work in Progress:** Space Dashboard is still in active development and not yet finished. I'm aware of several UI and UX issues and continuing to refine them.

**A single-page space observation dashboard for upcoming rocket launches, visible ISS passes, nighttime planet/Moon visibility, and hourly sky conditions—all computed right in your browser.**

Built with **React, TypeScript, Vite, Tailwind CSS v4, and Liquid Glass UI**, Space Dashboard needs **no backend, database, or account**. Orbital pass predictions run locally in a Web Worker using `satellite.js` and `Astronomy Engine`, with an optional BYOK DeepSeek chatbox.

> **Quick Start:** Requires **Node.js 22.12+**. Clone the repo, run `npm install && npm run dev`, and open the local URL. Default location is Adana, Turkey.

---

## Quick Navigation

**For Observers:** [Setup & Run](#setup--run) · [Features](#features) · [Data Sources](#data-sources) · [Caching & Offline Behavior](#caching--offline-behavior) · [Chatbox & Privacy](#chatbox--privacy)

**For Developers:** [Design System & Performance](#design-system--performance) · [Scripts & Dev Options](#scripts--dev-options) · [Deployment & CORS](#deployment--cors) · [Directory Structure](#directory-structure) · [Known Limitations](#known-limitations) · [License](#license)

---

## Why This Dashboard?

* **All-in-one night-sky view:** Rocket launches, 7-day visible ISS passes with polar sky charts, planet/Moon viewing windows, and hourly cloud cover in a single screen.
* **Client-side orbital math:** ISS SGP4 propagation (`satellite.js`) and planetary ephemerides (`Astronomy Engine`) execute in Web Workers so the UI stays smooth and responsive.
* **Field-ready ergonomics:** True-black night vision mode (dark red surfaces via CSS variables instead of global filters), UTC toggle, offline cache fallback, and a built-in 8-step guide.

---

## Setup & Run

**Requirement:** Node.js `22.12` or later.

```bash
git clone https://github.com/ismimberkay/space-dashboard.git
cd space-dashboard
npm install
npm run dev
```

Open the local URL shown in the terminal. Default location is **Adana, Turkey** (changeable in the Location panel).

---

## Features

| Area | Capability |
| :--- | :--- |
| **Rocket Launches** | Upcoming launches with live countdowns, provider/text filtering, and HTTPS webcast links (hides countdown when time precision is unknown). |
| **ISS Pass Predictions** | 7-day visible passes computed in a Web Worker (≥ 10° elevation, Sun ≤ −6°, ISS outside Earth's shadow) with live latitude, longitude, altitude, and velocity. |
| **Polar Sky Chart** | Plots visible pass arcs (solid line) vs. shadowed arcs (dashed line) for quick sky orientation. |
| **Planets & Moon** | Night window, planet/Moon visibility intervals, best viewing time, apparent magnitude, and equipment suggestions. |
| **Hourly Sky Conditions** | Hourly cloud cover strip powered by Open-Meteo (with attribution shown in the UI). |
| **Accessibility & Night Mode** | True-black + dark-red night vision mode, UTC toggle, keyboard navigation, screen reader labels, and an 8-step mobile-friendly usage guide. |
| **Optional AI Chatbox** | BYOK DeepSeek chatbox with context from live dashboard data and optional DuckDuckGo / Wikipedia comparison mode. |

---

## Data Sources

| Source | Data Provided | Cache TTL |
| :--- | :--- | :--- |
| **Launch Library 2** | Upcoming rocket launches & webcast links | 30 minutes |
| **CelesTrak OMM JSON** | ISS orbital elements (`SGP4`) | Minimum 2 hours |
| **Open-Meteo** | City search, timezone, elevation, hourly cloud cover | 1 hour |
| **Astronomy Engine** | Sun, Moon, and planet positions | Computed locally |
| **satellite.js** | SGP4 orbital propagation | Computed locally |

> **Orbital Accuracy Guards:** Displays an accuracy warning if OMM orbital elements are > 3 days past epoch, and disables pass predictions if > 14 days old.

---

## Caching & Offline Behavior

* All API responses are persisted in `localStorage` and read cache-first (weather cache keeps the last selected location only).
* Launches (30 min), ISS elements (2 h), and weather (1 h) refresh automatically when their TTL expires; while fresh, manual refresh is disabled to avoid wasted requests.
* Respects HTTP `429 Retry-After` with a visible countdown and no aggressive retries.
* When offline, cached data stays visible with a stale-data banner; corrupted responses never overwrite valid cache entries.

---

## Chatbox & Privacy

* Your DeepSeek API key stays **in memory only** while the tab is open and is cleared on reload or tab close.
* Chatbox questions are sent to DeepSeek. Outside the weekday UTC windows `01:00–04:00` and `06:00–10:00`, comparison mode also queries DuckDuckGo Instant Answer and includes a fixed Wikipedia ISS summary as extra context (not independent verification).
* Because the key remains client-side, a server-side proxy is required for strict production privacy.

---

## Design System & Performance

* Built with **Tailwind CSS v4** (`@tailwindcss/vite`) and **Liquid Glass UI** components installed locally via the shadcn registry (`src/components/liquid-glass/`).
* **Performance strategy:** WebGL2 Liquid Glass is reserved for a small set of primary buttons (`GlassButton`), while data panels, cards, inputs, switches, and dialogs use lightweight CSS glass surfaces (`InstrumentPanel`, `LiteSwitch`, `.glass-field`, `.glass-lite-dialog`).
* Glass blur and transitions are automatically simplified on mobile viewports (`< 700px`) and when `prefers-reduced-motion` is enabled.

```bash
npx shadcn@4.24.1 add https://liquidglass.onemorethink.dev/r/liquid-glass.json
```

---

## Scripts & Dev Options

```bash
npm run typecheck
npm test
npm run build
```

Launch Library 2 enforces an anonymous limit of ~15 requests/hour. To use the higher-limit dev endpoint during development (production builds always use the live endpoint):

* **macOS / Linux:** `VITE_USE_LL_DEV=true npm run dev`
* **Windows PowerShell:** `$env:VITE_USE_LL_DEV="true"; npm run dev`
* **Custom CelesTrak OMM URL (optional):** Set `VITE_CELESTRAK_URL` to override the default CelesTrak OMM JSON endpoint.

---

## Deployment & CORS

<details>
<summary><strong>CelesTrak CORS, Vercel CSP Headers & Security</strong></summary>

* **CelesTrak & CORS:** Fetched directly from `celestrak.org` in static production deployments (CelesTrak serves `Access-Control-Allow-Origin: *`); during local development `vite.config.ts` also exposes a `/celestrak` proxy, and `VITE_CELESTRAK_URL` can point to a custom mirror or proxy if needed.
* **Security Headers:** `vercel.json` defines CSP and security headers for root-domain deployment (for subdirectory deployment, set `base` in `vite.config.ts`). Production builds also embed a CSP meta tag in `index.html`; update `vercel.json` if `VITE_CELESTRAK_URL` or `VITE_USE_LL_DEV` changes external origins.
* Image and webcast links are accepted over `https` only.

</details>

---

## Directory Structure

<details>
<summary><strong>View Source Layout</strong></summary>

```text
src/
├── api/          # Data fetching, validation, and caching
├── astro/        # Pass prediction, shadow test, and planet visibility
├── components/   # Dashboard panels, lightweight glass surfaces, and liquid-glass
├── content/      # Glossary and 8-step usage guide content
├── context/      # Preferences state
├── hooks/        # React hooks (workers, auto-refresh, notifications, storage)
├── utils/        # Time, azimuth, theme, CSP, and formatting helpers
├── workers/      # Web Workers for ISS pass and planet calculations
└── test/         # Offline unit tests (fixture OMM data, zero network calls)
```

</details>

---

## Known Limitations

* Earth's shadow check uses conical umbra/penumbra geometry (full umbra counts as shadowed; atmospheric refraction and photometric brightness are not modeled).
* Pass search scans in 45-second coarse steps, refines pass boundaries to 1 second, and samples plotted sky paths at 30-second intervals; very low passes may have second-level variance.
* Planet visibility sampling runs at 10-minute resolution.
* Browser geolocation requires a secure context (`localhost` or `https`).

## License

MIT — see [LICENSE](LICENSE).
