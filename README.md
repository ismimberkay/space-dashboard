# Space Dashboard

A single-page space observation dashboard built with Vite, React, TypeScript, Tailwind CSS v4, and Liquid Glass UI. Displays upcoming rocket launches, visible ISS passes, and nighttime planet/Moon visibility for your selected location. No backend, database, or account is required; the optional chatbox uses your own DeepSeek API key.

## Requirements

- Node.js 22.12 or later

## Setup & Run

```bash
npm install
npm run dev
```

Open the local URL shown in the terminal. Default location is Adana, Turkey.

## Scripts

```bash
npm run typecheck
npm test
npm run build
```

## Chatbox & Privacy

- The DeepSeek API key is kept in memory only while the page is open and is cleared when the page reloads or the tab closes.
- Chatbox questions are sent to DeepSeek. Outside the weekday UTC windows 01:00–04:00 and 06:00–10:00, comparison mode also sends the question to DuckDuckGo Instant Answer and includes a fixed Wikipedia ISS summary.
- These web summaries provide additional context for the site data and are not independent verification.

## Design System & Performance

- Built with Tailwind CSS v4 (`@tailwindcss/vite`) and Liquid Glass UI components installed locally via the shadcn registry (`src/components/liquid-glass/`).
- Performance strategy: WebGL2-based Liquid Glass is reserved for a small set of primary action buttons (`GlassButton`), while repeated data panels, cards, inputs, selects, switches, and dialogs use lightweight CSS glass surfaces (`InstrumentPanel`, `LiteSwitch`, `.glass-field`, `.glass-lite-dialog`).
- Night vision mode uses theme variables with a true black background and dark red surfaces instead of a global CSS `filter`.
- On mobile viewports (under 700px) and when `prefers-reduced-motion` is enabled, glass blur and transition effects are simplified.
- To reinstall Liquid Glass components:

```bash
npx shadcn@4.24.1 add https://liquidglass.onemorethink.dev/r/liquid-glass.json
```

## Development Server Option

Launch Library 2 has an anonymous rate limit of roughly 15 requests/hour. To use the higher-limit dev endpoint during development:

macOS / Linux:

```bash
VITE_USE_LL_DEV=true npm run dev
```

Windows PowerShell:

```powershell
$env:VITE_USE_LL_DEV="true"; npm run dev
```

Production builds always use the live endpoint.

## Features

- Upcoming launches with live countdown, provider/text filtering, and webcast links
- Launches with unknown time precision hide the countdown
- 7-day ISS pass predictions computed in a Web Worker
- Visibility criteria: minimum 10° elevation, Sun below -6°, ISS outside Earth's shadow
- Polar sky chart (solid line for visible arc, dashed line for shadowed arc)
- Live ISS latitude, longitude, altitude, and velocity
- Night window, planet and Moon observation intervals, best viewing time, magnitude, and equipment suggestions
- Hourly cloud cover strip
- Night vision mode, UTC toggle, keyboard navigation, and screen reader labels
- Built-in 8-step mobile-friendly usage guide accessible from the top bar

## Data Sources

- **Launch Library 2:** upcoming launches (30-minute cache)
- **CelesTrak OMM JSON:** ISS orbital elements (minimum 2-hour cache)
- **Open-Meteo:** city search, timezone, elevation, and cloud cover (1-hour cache)
- **Astronomy Engine:** Sun, Moon, and planet positions
- **satellite.js:** SGP4 propagation

Weather attribution ("Weather data by Open-Meteo.com") is displayed in the UI.

## Caching & Offline Behavior

- All sources are stored in `localStorage` and read from cache first.
- The weather cache is kept only for the last selected location.
- Launch data is cached for 30 minutes and ISS orbital data for 2 hours. Launches and ISS data refresh automatically when their TTL expires; weather refreshes hourly.
- While cache is fresh, the refresh button is disabled and no new request is made.
- On HTTP 429, `Retry-After` is respected with a visible countdown and no automatic retries.
- When offline, cached data is shown with a stale-data banner.
- Corrupted or invalid responses never overwrite a valid cache entry.

## Orbital Accuracy

- If orbital elements are more than 3 days past epoch, an accuracy warning is displayed.
- If older than 14 days, pass predictions are disabled.

## CelesTrak & CORS

The app fetches CelesTrak directly from the browser. If blocked by CORS during development, the `/celestrak` proxy in `vite.config.ts` can be used.

For static deployments, use one of the following:
- A small proxy/edge function adding CORS headers
- A reverse proxy rule under the same domain
- A scheduled job mirroring the OMM JSON file to your own domain

## Deployment & Security Headers

- `vercel.json` defines CSP and security headers for deployment at the root domain; no `base` setting is required. For deployment under a subdirectory, set `base` in `vite.config.ts`.
- Production builds also embed the CSP in `index.html` as a meta tag; the HTTP header takes precedence. If `VITE_CELESTRAK_URL` or `VITE_USE_LL_DEV` changes the external sources, update the `vercel.json` header manually.
- Image and webcast links are accepted only over `https`.
- The DeepSeek key remains client-side. A server-side proxy is required for full privacy.

## Known Limitations

- Earth's shadow check uses conical umbra/penumbra geometry. Only the full umbra counts as shadowed; atmospheric refraction and photometric brightness are not modeled.
- Pass search scans in 30-second steps and refines boundaries to 1 second; very low passes may have second-level variance.
- Planet sampling is 10-minute resolution.
- Unit tests make no network requests and run against fixture OMM data.
- Browser geolocation requires a secure context (`localhost` or `https`).

## Directory Structure

```text
src/api        Data fetching, validation, and caching
src/astro      Pass prediction, shadow test, and planet visibility
src/components UI components, lightweight glass surfaces, and liquid-glass
src/content    Usage guide content
src/hooks      React hooks
src/utils      Time, azimuth, theme, and formatting helpers
src/workers    Web Worker for pass calculations
src/test       Unit tests
```

## License

MIT — see [LICENSE](LICENSE).
