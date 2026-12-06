# Holiday Atlas

Holiday Atlas visualizes nationwide public holidays on a satellite globe. Choose a date to see where it is observed. Select the globe to rotate it, or use the rotation, zoom, and reset controls. Each country in the results links to its calendar for the selected year.

The country index at `/countries` supports search by country name or two-letter code. Choose a year from the dropdown or use a direct URL such as `/countries?year=2027`. The annual calendar for Pakistan in 2026 is at `/countries/pk/2026`.

## Install and run

Use Node.js 22.19 or newer. From a checkout of [Holiday Atlas](https://github.com/ahmershahdev/holiday-atlas), run `npm ci` followed by `npm run dev`, then open [localhost:3000](http://localhost:3000).

## Calendars and sources

The atlas covers 2025–2028 for 249 countries and territories. The annual JSON snapshots originate from [Python Holidays](https://github.com/vacanza/holidays) and can also be refreshed from HolidayOps. Text results include territories without a matching Natural Earth boundary. Earth imagery is from [NASA Blue Marble](https://science.nasa.gov/svs/blue-marble-a-seamless-image-mosaic-of-the-earth-wms/).

## Optional hosting and maintenance

Set the canonical origin with `ATLAS_SITE_URL` and run `npm run build` before starting the production server. The site provides a country index, calendar pages, a sitemap, crawler guidance, and Markdown exports for its public content.

See the [project repository](https://github.com/ahmershahdev/holiday-atlas) and the [implementation pull request](https://github.com/ahmershahdev/holiday-atlas/pull/1) for setup, architecture, and production configuration. Use [private vulnerability reporting](https://github.com/ahmershahdev/holiday-atlas/security/advisories/new) for security issues.
