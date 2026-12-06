<p align="center">
  <img src="app/icon.svg" width="72" height="72" alt="Holiday Atlas globe and calendar logo">
</p>

# Holiday Atlas

Holiday Atlas maps nationwide public holidays on a satellite globe and publishes searchable yearly calendars for **249 countries and territories** from **2025 to 2028**. An editorial story explains why dates differ across lunar calendars, working weeks, and trading schedules.

![Holiday Atlas globe centered on Pakistan with holidays highlighted for August 14, 2026](docs/images/globe.webp)

## Explore

- **Global explorer** — Pick a date to see which countries observe a holiday. Activate the globe to rotate, zoom, or reset the view.
- **Country index** — Search by name or two-letter code and choose a year. A URL such as `/countries?year=2027` retains the year on reload.
- **Share and focus** — Copy a selected date as a link, such as `/?date=2026-08-14`, or select the globe control beside a result to center its country.
- **Compare calendars** — Choose two countries and a starting date at `/compare` to see holiday overlaps in a 30-day window and the first shared working day when rules are available.
- **Annual calendars** — Open a country’s calendar from the index or the daily results and download its all-day holidays as an `.ics` file. For example, `/countries/pk/2026` shows Pakistan’s nationwide holidays for 2026.
- **Regional calendars** — Browse all eight Australian states and territories at `/regional`.
- **Exchange calendars** — See full closures and early closes for NYSE, Nasdaq, and the London Stock Exchange at `/markets`. Regional and exchange calendars link to their sources and label confirmed and estimated dates.

## Screenshots

| Country index | Calendar comparison |
| --- | --- |
| ![Country index with the themed calendar year menu open](docs/images/country-index.webp) | ![US and UK holiday comparison showing a shared working day and overlapping holidays](docs/images/comparison.webp) |

| Australian regional holidays | Exchange calendars |
| --- | --- |
| ![Victoria regional calendar with confirmed dates and published sources](docs/images/regional.webp) | ![Mobile exchange calendar showing a full closure and early close](docs/images/markets.webp) |

## Run locally

With Node.js 22.19 or newer:

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). The checked-in snapshots and editorial chapters support local use without API keys.

## Architecture

Next.js reads the annual snapshots for the homepage, date API, country-year pages, comparison, iCalendar downloads, and plain-text export. The browser fetches other dates from the date API and loads Three.js and the satellite texture when the globe is activated. Supplemental snapshots power the Australian and exchange calendars. Sanity can supply published story chapters, with the bundled chapters as the default.

```mermaid
flowchart LR
    Python["Python Holidays"] --> Generate["Python snapshot generator"]
    HolidayOps["HolidayOps API (optional)"] --> Sync["Node.js snapshot refresh"]
    Generate --> Snapshots["Annual JSON snapshots"]
    Sync --> Snapshots
    Snapshots --> API["Date API"]
    API --> Explorer["Browser date explorer"]
    Explorer --> Globe["Interactive 3D globe"]
    Snapshots --> Calendars["Next.js country-year pages"]
    Calendars --> Download["iCalendar download"]
    Snapshots --> Compare["Country comparison"]
    HolidayOps --> Compare
    Python --> Supplemental["Regional and exchange snapshots"]
    Supplemental --> Pilot["Regional and exchange calendars"]
    Snapshots --> Export["Full-text export"]
    Supplemental --> Export
    Sanity["Sanity CMS (optional)"] --> Story["Editorial chapters"]
    Bundled["Bundled chapters"] --> Story
    Story --> Home["Homepage story"]
    Story --> Export
```

### Data model

Each nationwide snapshot maps a date to a country code and then to an array of holiday names. The country index maps each two-letter code to its numeric boundary identifier. The supplemental snapshot groups Australian and exchange entries by calendar code and year.

```mermaid
erDiagram
    COUNTRY ||--o{ OBSERVANCE : records
    YEAR_SNAPSHOT ||--o{ OBSERVANCE : contains
    SUPPLEMENTAL_CALENDAR ||--o{ SUPPLEMENTAL_ENTRY : contains
    COUNTRY {
        string alpha2
        string numeric_code
    }
    YEAR_SNAPSHOT {
        int year
    }
    OBSERVANCE {
        date day
        string name
    }
    SUPPLEMENTAL_CALENDAR {
        string code
        int year
    }
    SUPPLEMENTAL_ENTRY {
        date day
        string name
        string kind
    }
```

## Refresh the holiday data

The app serves checked-in annual JSON files. To regenerate them, install the pinned Python dependencies in a virtual environment and run:

```sh
python -m pip install -r scripts/requirements.txt
python scripts/generate-holidays.py 2025 2028
python scripts/generate-supplemental.py
```

To refresh a year from a deployed [HolidayOps](https://github.com/ahmershahdev/holidayops) API, set `HOLIDAYOPS_URL` to its origin and `HOLIDAYOPS_API_KEY` to an API key if required. Run `node scripts/sync-holidayops.mjs 2028`. Use a key with enough quota for one request per country, plus language fallbacks. The script writes the same snapshot format as the Python generator and replaces the year file after all requests succeed.

The comparison page uses the same server-only HolidayOps environment variables to request business days when the service is configured. The bundled fallback covers Australia, Pakistan, Saudi Arabia, the United Kingdom, and the United States using nationwide holiday snapshots and standard weekend rules. Pairs outside that fallback still show holiday overlaps.

Regional and exchange dates come from Python Holidays. A date gets the **Confirmed** label when it matches a reviewed published schedule for the selected calendar. **Estimated** identifies other rule-based entries. Each entry links to its source.

## Edit the calendar story

The app ships with three editorial chapters in `app/lib/story.ts`. To edit them in Sanity, register [the chapter schema](cms/atlas-chapter.mjs) in your Studio and publish `atlasChapter` documents. Configure `ATLAS_SANITY_PROJECT` and `ATLAS_SANITY_DATASET` on the Next.js server. A private dataset also needs a read-only `ATLAS_SANITY_TOKEN`. Published chapters are sorted by order and revalidated hourly. The bundled chapters remain available if the dataset is empty or unreachable.

## Optional deployment

```sh
npm ci
npm run build
npm start
```

With the local server running, use `npm run test:smoke` to exercise the date API, comparison, calendar downloads, regional and exchange views, and sitemap. Set `ATLAS_TEST_URL` if the server uses a different origin.

Set `ATLAS_SITE_URL` to the final public origin before building. The default is the planned `https://atlas.ahmershah.dev` origin. The production server publishes `/robots.txt`, `/sitemap.xml`, and statically rendered country calendars at paths such as `/countries/pk/2026`. Calendar pages include Schema.org `Event` data describing nationwide observances.

Public pages have canonical and social preview metadata. Country pages and the index include visible breadcrumbs and Schema.org `BreadcrumbList` markup. `/llms.txt` lists the available tools. `/llms-full.txt` includes nationwide, regional, and exchange entries, iCalendar links, and the full story.

The country index and annual pages revalidate daily. The homepage and full-text export revalidate hourly. Browsers can cache public holiday snapshots for five minutes. Rebuild after replacing snapshots so every view uses the same release.

For immediate story invalidation, configure a random `ATLAS_REVALIDATION_SECRET` of at least 32 characters and have Sanity send a POST to `/api/revalidate-story` with the header `Authorization: Bearer <secret>`. The next requests regenerate the homepage and full-text story. The endpoint is disabled by default.

## Sources

- [Python Holidays](https://github.com/vacanza/holidays) supplies the bundled nationwide, Australian regional, and exchange snapshots. The regional and exchange pages link to their published references.
- [NASA Blue Marble](https://science.nasa.gov/svs/blue-marble-a-seamless-image-mosaic-of-the-earth-wms/) supplies the satellite imagery.
- [Natural Earth](https://www.naturalearthdata.com/) supplies the country boundaries. Territories without a matching outline still appear in the results.
- [flag-icons](https://github.com/lipis/flag-icons) supplies the locally bundled flags.

## Project documentation

[GitHub Wiki](https://github.com/ahmershahdev/holiday-atlas/wiki) · [Contributing](CONTRIBUTING.md) · [Code of conduct](CODE_OF_CONDUCT.md) · [Security](SECURITY.md)

## License

[MIT](LICENSE)
