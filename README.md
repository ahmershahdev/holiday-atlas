# Holiday Atlas

Holiday Atlas maps nationwide public holidays on a satellite globe and publishes searchable yearly calendars for **249 countries and territories** from **2025 to 2028**. An editorial story explains why dates differ across lunar calendars, working weeks, and trading schedules.

![Holiday Atlas globe with countries highlighted for August 14, 2026](docs/images/globe.webp)

## Explore

- **Global explorer** — Pick a date to see which countries observe a holiday. Activate the globe to rotate, zoom, or reset the view.
- **Country index** — Search by name or two-letter code and choose a year. A URL such as `/countries?year=2027` retains the year on reload.
- **Annual calendars** — Open a country’s calendar from the index or the daily results. For example, `/countries/pk/2026` shows Pakistan’s nationwide holidays for 2026.

![Country index with the 2027 calendar year selected](docs/images/country-index.webp)

## Run locally

With Node.js 22.19 or newer:

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). The checked-in snapshots and editorial chapters support local use without API keys.

## Architecture

Next.js reads the same annual snapshots for the interactive explorer, statically generated country pages, and plain-text calendar export. The browser loads Three.js and the satellite texture when the globe is activated. Sanity can supply published story chapters, with the bundled chapters as the default.

```mermaid
flowchart LR
    Python["Python Holidays"] --> Generate["Python snapshot generator"]
    HolidayOps["HolidayOps API (optional)"] --> Sync["Node.js snapshot refresh"]
    Generate --> Snapshots["Annual JSON snapshots"]
    Sync --> Snapshots
    Snapshots --> Explorer["Browser date explorer"]
    Explorer --> Globe["Interactive 3D globe"]
    Snapshots --> Calendars["Next.js country-year pages"]
    Snapshots --> Export["Full-text export"]
    Sanity["Sanity CMS (optional)"] --> Story["Editorial chapters"]
    Bundled["Bundled chapters"] --> Story
    Story --> Home["Homepage story"]
    Story --> Export
```

### Data model

This ERD describes the relationships in the JSON snapshots. Each year file maps a date to a country code and then to an array of holiday names. The country index maps each two-letter code to its numeric boundary identifier.

```mermaid
erDiagram
    COUNTRY ||--o{ OBSERVANCE : records
    YEAR_SNAPSHOT ||--o{ OBSERVANCE : contains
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
```

## Refresh the holiday data

The app serves checked-in annual JSON files. To regenerate them, install the pinned Python dependencies in a virtual environment and run:

```sh
python -m pip install -r scripts/requirements.txt
python scripts/generate-holidays.py 2025 2028
```

To refresh a year from a deployed [HolidayOps](https://github.com/ahmershahdev/holidayops) API, set `HOLIDAYOPS_URL` to its origin and `HOLIDAYOPS_API_KEY` to an API key if required. Run `node scripts/sync-holidayops.mjs 2028`. Use a key with enough quota for one request per country, plus language fallbacks. The script writes the same snapshot format as the Python generator and replaces the year file after all requests succeed.

## Edit the calendar story

The app ships with three editorial chapters in `app/lib/story.ts`. To edit them in Sanity, register [the chapter schema](cms/atlas-chapter.mjs) in your Studio and publish `atlasChapter` documents. Configure `ATLAS_SANITY_PROJECT` and `ATLAS_SANITY_DATASET` on the Next.js server. A private dataset also needs a read-only `ATLAS_SANITY_TOKEN`. Published chapters are sorted by order and revalidated hourly. The bundled chapters remain available if the dataset is empty or unreachable.

## Optional deployment

```sh
npm ci
npm run build
npm start
```

Set `ATLAS_SITE_URL` to the final public origin before building. The default is the planned `https://atlas.ahmershah.dev` origin. The production server publishes `/robots.txt`, `/sitemap.xml`, and statically rendered country calendars at paths such as `/countries/pk/2026`. Calendar pages include Schema.org `Event` data describing nationwide observances.

Public pages have canonical and social preview metadata. Country pages and the index include visible breadcrumbs and Schema.org `BreadcrumbList` markup. `/llms.txt` describes the public content and `/llms-full.txt` provides the complete calendar and story text.

The country index and annual pages revalidate daily. The homepage and full-text export revalidate hourly. Browsers can cache public holiday snapshots for five minutes. Rebuild after replacing snapshots so every view uses the same release.

For immediate story invalidation, configure a random `ATLAS_REVALIDATION_SECRET` of at least 32 characters and have Sanity send a POST to `/api/revalidate-story` with the header `Authorization: Bearer <secret>`. The next requests regenerate the homepage and full-text story. The endpoint is disabled by default.

## Sources

- [Python Holidays](https://github.com/vacanza/holidays) supplies the bundled nationwide holiday data. Local and regional observances are outside this dataset.
- [NASA Blue Marble](https://science.nasa.gov/svs/blue-marble-a-seamless-image-mosaic-of-the-earth-wms/) supplies the satellite imagery.
- [Natural Earth](https://www.naturalearthdata.com/) supplies the country boundaries. Territories without a matching outline still appear in the results.
- [flag-icons](https://github.com/lipis/flag-icons) supplies the locally bundled flags.

## Project documentation

[GitHub Wiki](https://github.com/ahmershahdev/holiday-atlas/wiki) · [Contributing](CONTRIBUTING.md) · [Code of conduct](CODE_OF_CONDUCT.md) · [Security](SECURITY.md)

## License

[MIT](LICENSE)
