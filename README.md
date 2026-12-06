# Holiday Atlas

Pick a date to see public holidays around the world on an interactive 3D globe. Country calendars cover 2025–2028, and an editorial story explains lunar observances, Friday–Saturday weekends, and exchange closures.

Holiday data comes from the [holidays](https://github.com/vacanza/holidays) library.

## Run locally

With Node.js 22 or newer:

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Choose a date, step through days with the arrow buttons, or select the globe to load the interactive view. Drag or use the rotation buttons to turn it, pinch or use the zoom controls, and return to the starting view with reset. Automatic rotation can be paused and respects reduced-motion settings. Open a country name in the results to see its yearly calendar, or use the country index at `/countries`.

The results list includes the nationwide public holidays available in the dataset. Small territories without a matching outline in the Natural Earth map still appear in the list.

The globe uses NASA’s [Blue Marble imagery](https://science.nasa.gov/svs/blue-marble-a-seamless-image-mosaic-of-the-earth-wms/) with Natural Earth country boundaries. The results use locally bundled [flag-icons](https://github.com/lipis/flag-icons).

## Refresh the holiday data

The app serves checked-in annual JSON files. To regenerate them, install the pinned Python dependencies in a virtual environment and run:

```sh
python -m pip install -r scripts/requirements.txt
python scripts/generate-holidays.py 2025 2028
```

To refresh a year from a deployed [HolidayOps](https://github.com/ahmershahdev/holidayops) API, set `HOLIDAYOPS_URL` to its origin and `HOLIDAYOPS_API_KEY` to an API key if required. Run `node scripts/sync-holidayops.mjs 2028`. Use a key with enough quota for one request per country, plus language fallbacks. The script writes the same snapshot format as the Python generator and replaces the year file after all requests succeed.

## Edit the calendar story

The app ships with three editorial chapters in `app/lib/story.ts`. To edit them in Sanity, register [the chapter schema](cms/atlas-chapter.mjs) in your Studio and publish `atlasChapter` documents. Configure `ATLAS_SANITY_PROJECT` and `ATLAS_SANITY_DATASET` on the Next.js server. A private dataset also needs a read-only `ATLAS_SANITY_TOKEN`. Published chapters are sorted by order and revalidated hourly. The bundled chapters remain available if the dataset is empty or unreachable.

## Production

```sh
npm ci
npm run build
npm start
```

Set `ATLAS_SITE_URL` to the final public origin before building. The default is the planned `https://atlas.ahmershah.dev` origin. The production server publishes `/robots.txt`, `/sitemap.xml`, and statically rendered country calendars at paths such as `/countries/pk/2026`. Calendar pages include Schema.org `Event` data describing nationwide observances.

Public pages have canonical and social preview metadata. Country pages and the index include visible breadcrumbs and Schema.org `BreadcrumbList` markup. `/llms.txt` describes the public content and `/llms-full.txt` provides the complete calendar and story text.

Country pages revalidate daily. The homepage and full-text story revalidate hourly. Public holiday snapshots can be cached by browsers for five minutes. Rebuild and deploy after replacing calendar snapshots so the date explorer, yearly pages, and text exports use the same release.

For immediate story invalidation, configure a random `ATLAS_REVALIDATION_SECRET` of at least 32 characters and have Sanity send a POST to `/api/revalidate-story` with the header `Authorization: Bearer <secret>`. The next requests regenerate the homepage and full-text story. The endpoint is disabled by default.

See the [contribution guide](CONTRIBUTING.md), [code of conduct](CODE_OF_CONDUCT.md), and [security policy](SECURITY.md).

## License

[MIT](LICENSE)
