<p align="center">
  <img src="public/holiday-atlas-logo.png" alt="Holiday Atlas globe and calendar logo" width="96" height="96">
</p>

# Holiday Atlas

Explore public holidays on a satellite globe, compare countries, and find shared working hours across countries, Australian regions, and stock exchanges. Follow calendars in your browser or subscribe through iCalendar. Holiday Atlas runs locally with bundled data and editorial content.

[Quick start](#quick-start) · [Features](#features) · [Data coverage](#data-coverage) · [API and exports](#api-and-exports) · [Development](#development) · [Optional deployment](#optional-deployment) · [Wiki](https://github.com/ahmershahdev/holiday-atlas/wiki)

![Satellite globe centered on Pakistan with public holidays highlighted on August 14, 2026](docs/images/globe.webp)

## Project walkthrough and writing

The project page includes screenshots and a narrated walkthrough of the globe, calendar comparison, working-hour planner, and coverage notes.

[Project page](https://ahmershah.dev/projects/holiday-atlas) · [Watch the walkthrough](https://ahmershah.dev/projects/holiday-atlas/walkthrough-720.mp4) · [Read the case study](https://ahmershah.dev/blogs/holiday-atlas-case-study-calendar-coverage) · [Read the article on missing calendar data](https://ahmershah.dev/blogs/when-a-holiday-calendar-is-missing)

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
| Calendar comparison | See holiday overlaps and estimate the first shared working day in a 30-day window. | `/compare?first=us&second=gb&start=2026-12-25` |
| Working-hour planner | Compare up to eight calendars using local hours, configured weekends, and UTC overlap. | `/planner` |
| Saved calendars | Follow calendars in this browser, subscribe in a calendar app, and review unread release updates. | `/saved` |
| Australian regions | Browse full-day public holidays for all eight states and territories. | `/regional?calendar=VIC&year=2026` |
| Exchanges | See full closures and early closes for NYSE, Nasdaq, and the London Stock Exchange. | `/markets?calendar=XNAS&year=2026` |

| Country index | Country comparison |
| --- | --- |
| ![Country index with the calendar year menu open](docs/images/country-index.webp) | ![US and UK holidays shown side by side](docs/images/comparison.webp) |
| **Australian regional holidays** | **Exchange calendars** |
| ![Victoria holiday calendar with sources and confirmed dates](docs/images/regional.webp) | ![Mobile exchange calendar with a full closure and an early close](docs/images/markets.webp) |

## Data coverage

The directory lists **249 countries and territories**. The bundled snapshots contain holiday entries for:

| Years | Countries and territories with entries | Partial calendars included |
| --- | ---: | --- |
| 2025–2027 | 245 of 249 each year | None |
| 2028–2030 | 245 of 249 each year | Sri Lanka |

The directory and annual pages flag unavailable and partial years. Bouvet Island, Heard Island and McDonald Islands, the British Indian Ocean Territory, and Ukraine have no bundled nationwide holiday calendar. Sri Lanka’s 2028–2030 data contains five recurring fixed dates estimated from the official 2027 calendar. Check the selected year’s official calendar for Poya days, other movable holidays, and changes. [Coverage references](app/nationwide-references.json)

The app ships weekend defaults for all 249 entries, using Unicode CLDR 49 territory rules and its global fallback. Bangladesh uses its published government weekend. The comparison estimates working days where the bundled holiday coverage for both countries is available and marked as non-partial. Employer and local schedules can vary. A configured HolidayOps instance can supply a comparison result. [Unicode CLDR](https://www.unicode.org/reports/tr35/49/tr35-dates.html#Week_Data) · [Bangladesh High Commission](https://www.bdhckl.gov.bd/111-5/) · [Unicode license](docs/UNICODE-LICENSE.txt)

The working-hour planner uses the selected calendars’ local time zones and same-day working hours. Verify the suggested zone, hours, and weekends for your location. The planner applies exchange early closes and shows UTC dates and hours. Partial or missing holiday data and unknown early-close times render the affected overlap unavailable.

Regional and exchange calendars mark dates **Confirmed** when they match a reviewed published source and **Estimated** when they come from calendar rules alone. Each row links to its source. Regional coverage focuses on full-day statewide and territory-wide holidays. Exchange calendars show early-close times in the market’s local time.

## Development

### Architecture

The Next.js app serves the date explorer, calendars, planner, feeds, and text exports from the bundled data release. The browser loads Three.js and the satellite texture when the globe is activated. Sanity can supply the editorial story.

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
    Sources["Reviewed published schedules"] --> Supplemental
    Nationwide --> Catalog["Calendar catalog and events"]
    Supplemental --> Catalog
    Catalog --> Planner["Working-hour planner"]
    Catalog --> Feeds["iCalendar subscriptions"]
    Nationwide --> Releases["Reviewed release history"]
    Supplemental --> Releases
    Releases --> Saved["Saved calendar updates"]
    Releases --> Webhooks["Signed release webhooks"]
    Story["Bundled or Sanity chapters"] --> Home["Editorial story"]
```

| Path | Contents |
| --- | --- |
| [`app/`](app/) | Next.js routes, UI, and shared calendar logic |
| [`app/holiday-index.json`](app/holiday-index.json) | Supported years and ISO country codes mapped to globe boundary identifiers |
| [`public/holidays/`](public/holidays/) | Annual snapshots keyed by date, then country code |
| [`app/supplemental-calendars.json`](app/supplemental-calendars.json) | Regional and exchange snapshots keyed by calendar code and year |
| [`app/calendar-references.json`](app/calendar-references.json) | Reviewed sources and official additions to the supplemental calendars |
| [`data/calendar-releases.json`](data/calendar-releases.json) | Data fingerprints and published event-level change history |
| [`scripts/`](scripts/) | Data generation, optional HolidayOps sync, release review, and tests |
| [`docs/wiki/`](docs/wiki/) | Source pages for the GitHub wiki |

### Refresh the snapshots

The GitHub refresh workflow runs weekly and can run on demand. It checks Python Holidays for updates and uploads a candidate, the dependency pins used to build it, and an event-level review report. It leaves publication to a pull request. To prepare a candidate locally, run these commands in a Python virtual environment.

```sh
python -m pip install --only-binary :all: --require-hashes -r scripts/requirements.txt
python scripts/generate-holidays.py 2025 2030 --root .cache/calendar-candidate
python scripts/generate-supplemental.py --root .cache/calendar-candidate
cp app/calendar-references.json .cache/calendar-candidate/app/calendar-references.json
npm run data:review -- --candidate
```

Review additions, removals, changed names and statuses, and any lost coverage in `.cache/calendar-candidate/review.json`. Include official references in the candidate before generating a release. After approval, prepare the release history with `npm run data:review -- --candidate --release YYYY-MM-DD`. Copy the reviewed snapshots, index, references, dependency pins if updated, and `data/calendar-releases.json` from the candidate into the release PR. Use `--allow-coverage-loss` after confirming that a removal is intended. Rebuild after publishing so the app and exports use the same release.

The weekly refresh preserves published years and targets four years beyond the current UTC year, up to 2099. It produces a candidate artifact and coverage diff. Review and merge a data release PR to publish the refreshed range. Official schedules may replace estimates in a later release.

To refresh a single year from [HolidayOps](https://github.com/ahmershahdev/holidayops), set `HOLIDAYOPS_URL` and, if required, `HOLIDAYOPS_API_KEY`, then run `node scripts/sync-holidayops.mjs 2028 --candidate`. Start with a complete candidate folder. Allow enough API quota for one request per country and any language retries. The script replaces the candidate year’s snapshot after all requests succeed.

### Run checks

```sh
npm run data:check
npm run test:data
npm run build
npm start
```

In a second terminal, run `npm run test:smoke`. Set `ATLAS_TEST_URL` if the running server uses a different origin. The suite checks the date API, comparisons, annual downloads, supplemental calendars, coverage gaps, and discovery endpoints.

Run `npx playwright install chromium` once, then `npm run test:browser` after the production build. Playwright starts its own local server. The suite exercises WebGL globe controls, date navigation and copying, mobile directory filters, saved calendar subscriptions and unread updates, and the working-hour planner. GitHub Actions runs the browser suite alongside the data checks and smoke tests.

### API and exports

| Endpoint | Response |
| --- | --- |
| `GET /api/holidays?date=2026-08-14` | JSON object keyed by two-letter country codes, with an array of holiday names per code. Invalid dates and dates outside the supported range return `400`. |
| `GET /countries/pk/2026/calendar.ics` | An iCalendar download for a country-year with entries. Unknown or unavailable calendars return `404`. |
| `GET /holidays/2026.json` | The complete date-indexed snapshot for the selected year. |
| `GET /api/v1/calendars` | Calendar IDs, supported dates, country weekend defaults, working-hour presets where available, and the latest release ID. |
| `GET /api/v1/events?calendar=market%3AXNAS&start=2026-12-24&end=2026-12-25` | Calendar events and coverage for up to 366 days. Repeat `calendar` for up to 12 calendars. Add `format=csv` to download the event rows. |
| `GET /api/v1/changes?calendar=market%3AXNAS&since=2026-12-06` | Published additions, removals, and updates after a known release ID. The calendar filter and `since` are optional. |
| `GET /api/v1/feeds/region%3AVIC` | Live iCalendar subscription for one calendar, with conditional HTTP requests. |
| `GET /llms.txt` and `GET /llms-full.txt` | Generated Markdown served as plain text. The index links to the tools, API, and wiki. The full export includes coverage, calendar entries, and editorial chapters. |
| `GET /sitemap.xml` and `GET /robots.txt` | Search discovery for the public tools and country-years with entries. |

Saved calendars and read status are stored in the current browser. Open **Saved calendars** to check updates, or copy a feed URL into a calendar app that supports URL subscriptions. Each calendar app controls its refresh interval.

The JSON events response reports missing years in `coverage[].unavailableYears` and lists partial years in `coverage[].partialYears` when applicable. Partial holiday events use the `estimated` status. The API and feed guide includes request examples and feed behavior. [API and feed guide](https://github.com/ahmershahdev/holiday-atlas/wiki/API-and-feeds)

To notify an integration after a reviewed release, set `ATLAS_WEBHOOK_URL` and `ATLAS_WEBHOOK_SECRET`, then run `npm run data:notify -- YYYY-MM-DD`. The delivery uses `POST` with an `event` and `release` in the JSON body. Verify `X-Atlas-Signature` using HMAC-SHA256 over `X-Atlas-Timestamp` followed by `.` and the raw request body. Reject stale timestamps and use `X-Atlas-Delivery` to deduplicate retries. A retry for the same release uses the same delivery ID.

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
| `ATLAS_WEBHOOK_URL` | Optional HTTPS destination for the release notification command |
| `ATLAS_WEBHOOK_SECRET` | Signing secret of at least 32 bytes for release webhooks |

To publish chapters from Sanity, add the [chapter schema](cms/atlas-chapter.mjs) to your Studio and publish `atlasChapter` documents. Chapters refresh hourly, and bundled content is used when the dataset is empty or unreachable. To refresh immediately, configure the secret and send a `POST` to `/api/revalidate-story` with `Authorization: Bearer <secret>`. The endpoint is disabled until the secret is set.

## Sources and contributing

- Calendar data comes from [Python Holidays](https://github.com/vacanza/holidays) and the published schedules linked from regional and exchange entries.
- Satellite imagery comes from [NASA Blue Marble](https://science.nasa.gov/svs/blue-marble-a-seamless-image-mosaic-of-the-earth-wms/).
- Globe boundaries come from [Natural Earth](https://www.naturalearthdata.com/) through World Atlas. The daily results include territories whose boundaries are unavailable on the globe.
- Flag icons come from [flag-icons](https://github.com/lipis/flag-icons/).
- The logo is available as a [512 × 512 PNG](public/holiday-atlas-logo.png) and an [SVG](app/icon.svg).

[Contributing](CONTRIBUTING.md) · [GitHub Wiki](https://github.com/ahmershahdev/holiday-atlas/wiki) · [Data and release guide](https://github.com/ahmershahdev/holiday-atlas/wiki/Data-and-releases) · [Code of conduct](CODE_OF_CONDUCT.md) · [Security](SECURITY.md)

## License

[MIT](LICENSE)
