<p align="center">
  <img src="public/holiday-atlas-logo.png" alt="Holiday Atlas globe and calendar logo" width="96" height="96">
</p>

# Holiday Atlas

Explore public holidays on an interactive satellite globe, compare two countries’ calendars, and check Australian regional holidays and stock exchange schedules. Holiday Atlas runs locally with bundled data and editorial content.

[Quick start](#quick-start) · [Features](#features) · [Data coverage](#data-coverage) · [Development](#development) · [Optional deployment](#optional-deployment)

![Satellite globe centered on Pakistan with public holidays highlighted on August 14, 2026](docs/images/globe.webp)

## Quick start

**Requirements** · Node.js 22.19 or newer and npm. Python is only needed to regenerate the calendar snapshots.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000).

## Features

| Tool | What you can do | Example path |
| --- | --- | --- |
| Date explorer | Pick a date, share its URL, and center the globe on a holiday result. | `/?date=2026-08-14` |
| Country index | Search by name or two-letter code and select a calendar year. | `/countries?year=2027` |
| Annual calendars | Browse nationwide holidays and download all-day events as an iCalendar file. | `/countries/pk/2026` |
| Calendar comparison | See holiday overlaps in a 30-day window and find the first shared working day where rules are available. | `/compare?first=us&second=gb&start=2026-12-25` |
| Australian regions | Browse full-day public holidays for all eight states and territories. | `/regional?calendar=VIC&year=2026` |
| Exchanges | See full closures and early closes for NYSE, Nasdaq, and the London Stock Exchange. | `/markets?calendar=XNAS&year=2026` |

| Country index | Country comparison |
| --- | --- |
| ![Country index with the calendar year menu open](docs/images/country-index.webp) | ![US and UK holidays shown side by side](docs/images/comparison.webp) |
| **Australian regional holidays** | **Exchange calendars** |
| ![Victoria holiday calendar with sources and confirmed dates](docs/images/regional.webp) | ![Mobile exchange calendar with a full closure and an early close](docs/images/markets.webp) |

## Data coverage

The directory lists **249 countries and territories**. The bundled snapshots contain holiday entries for:

| Year | Countries and territories with entries |
| --- | ---: |
| 2025 | 245 |
| 2026 | 245 |
| 2027 | 245 |
| 2028 | 244 |

The directory and each affected annual page flag years with unavailable data. Downloads are available for years with entries. The comparison page flags gaps in the selected window, and the bundled working-day calculation requires holiday data for both countries.

The bundled working-day rules cover Australia, Pakistan, Saudi Arabia, the United Kingdom, and the United States. An optional HolidayOps instance can supply working-day rules for additional countries.

Regional and exchange calendars mark dates **Confirmed** when they match a reviewed published source and **Estimated** when they come from calendar rules alone. Each row links to its source. Regional coverage focuses on full-day statewide and territory-wide holidays. Exchange calendars show early-close times in the market’s local time.

## Development

### Architecture

The Next.js app serves the date explorer, country calendars, comparison, and exports from bundled JSON snapshots. The browser loads Three.js and the satellite texture when the globe is activated. Sanity can supply the editorial story.

```mermaid
flowchart LR
    Python["Python Holidays"] --> Nationwide["Nationwide snapshots"]
    Python --> Supplemental["Regional and exchange snapshots"]
    HolidayOps["Optional HolidayOps API"] --> Nationwide
    HolidayOps --> Compare["Working-day comparison"]
    Nationwide --> Explorer["Date API and globe"]
    Nationwide --> Calendars["Country pages and iCalendar"]
    Nationwide --> Compare
    Supplemental --> Regional["Regional and market calendars"]
    Sources["Reviewed published schedules"] --> Regional
    Story["Bundled or Sanity chapters"] --> Home["Editorial story"]
```

| Path | Contents |
| --- | --- |
| [`app/`](app/) | Next.js routes, UI, and shared calendar logic |
| [`app/holiday-index.json`](app/holiday-index.json) | Supported years and ISO country codes mapped to globe boundary identifiers |
| [`public/holidays/`](public/holidays/) | Annual snapshots keyed by date, then country code |
| [`app/supplemental-calendars.json`](app/supplemental-calendars.json) | Regional and exchange snapshots keyed by calendar code and year |
| [`app/lib/supplemental.ts`](app/lib/supplemental.ts) | Reviewed references and official additions to the supplemental calendars |
| [`scripts/`](scripts/) | Data generation, optional HolidayOps sync, and smoke tests |

### Refresh the snapshots

In a Python virtual environment, install the pinned dependencies and run:

```sh
python -m pip install -r scripts/requirements.txt
python scripts/generate-holidays.py 2025 2028
python scripts/generate-supplemental.py
```

To refresh a single year from [HolidayOps](https://github.com/ahmershahdev/holidayops), set `HOLIDAYOPS_URL` and, if required, `HOLIDAYOPS_API_KEY`, then run `node scripts/sync-holidayops.mjs 2028`. Allow enough API quota for one request per country and any language retries. The script replaces the year’s snapshot after all requests succeed. Rebuild after refreshing the data.

### Run checks

```sh
npm run build
npm start
```

In a second terminal, run `npm run test:smoke`. Set `ATLAS_TEST_URL` if the running server uses a different origin. The suite checks the date API, comparisons, annual downloads, supplemental calendars, coverage gaps, and discovery endpoints.

### API and exports

| Endpoint | Response |
| --- | --- |
| `GET /api/holidays?date=2026-08-14` | JSON object keyed by two-letter country codes, with an array of holiday names per code. Invalid dates and dates outside the supported range return `400`. |
| `GET /countries/pk/2026/calendar.ics` | An iCalendar download for a country-year with entries. Unknown or unavailable calendars return `404`. |
| `GET /holidays/2026.json` | The complete date-indexed snapshot for the selected year. |
| `GET /llms.txt` and `GET /llms-full.txt` | A plain-text site index and a full export of calendar data and editorial chapters. |
| `GET /sitemap.xml` and `GET /robots.txt` | Search discovery for the public tools and country-years with entries. |

## Optional deployment

Run `npm ci`, set `ATLAS_SITE_URL` to the public origin, and run `npm run build` followed by `npm start` on a Next.js-compatible host. The origin sets canonical URLs, the sitemap, and links in text exports. Local builds default to `http://localhost:3000`.

| Environment variable | Purpose |
| --- | --- |
| `ATLAS_SITE_URL` | Public site origin for hosted builds |
| `HOLIDAYOPS_URL` | HolidayOps origin for optional working-day lookups and snapshot sync |
| `HOLIDAYOPS_API_KEY` | Server-side credential if HolidayOps requires one |
| `ATLAS_SANITY_PROJECT` and `ATLAS_SANITY_DATASET` | Optional Sanity project and dataset for the editorial story |
| `ATLAS_SANITY_TOKEN` | Read-only server-side token for a private Sanity dataset |
| `ATLAS_REVALIDATION_SECRET` | Secret of at least 32 characters for immediate story refresh |
| `ATLAS_TEST_URL` | Origin used by the smoke test suite |

To publish chapters from Sanity, add the [chapter schema](cms/atlas-chapter.mjs) to your Studio and publish `atlasChapter` documents. Chapters refresh hourly, and bundled content is used when the dataset is empty or unreachable. To refresh immediately, configure the secret and send a `POST` to `/api/revalidate-story` with `Authorization: Bearer <secret>`. The endpoint is disabled until the secret is set.

## Sources and contributing

- Calendar data comes from [Python Holidays](https://github.com/vacanza/holidays) and the published schedules linked from regional and exchange entries.
- Satellite imagery comes from [NASA Blue Marble](https://science.nasa.gov/svs/blue-marble-a-seamless-image-mosaic-of-the-earth-wms/).
- Globe boundaries come from [Natural Earth](https://www.naturalearthdata.com/) through World Atlas. The daily results include territories whose boundaries are unavailable on the globe.
- Flag icons come from [flag-icons](https://github.com/lipis/flag-icons/).
- The logo is available as a [512 × 512 PNG](public/holiday-atlas-logo.png) and an [SVG](app/icon.svg).

[Contributing](CONTRIBUTING.md) · [GitHub Wiki](https://github.com/ahmershahdev/holiday-atlas/wiki) · [Code of conduct](CODE_OF_CONDUCT.md) · [Security](SECURITY.md)

## License

[MIT](LICENSE)
