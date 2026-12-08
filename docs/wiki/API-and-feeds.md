# API and feeds

Run Holiday Atlas locally and use `http://localhost:3000` as the base URL. On a hosted instance, use that instance’s origin. Calendar and discovery endpoints are public on the running app.

## Find and query a calendar

| Route | Use it to |
| --- | --- |
| `/api/v1/calendars` | Get `firstDate`, `lastDate`, the current `release`, and supported calendar IDs such as `country:PK`, `region:VIC`, and `market:XNAS`. |
| `/api/holidays?date=2026-08-14` | Look up nationwide holiday names by two-letter country code for one date. |
| `/api/v1/events` | Get calendar events and coverage for an inclusive range. Use `start` and `end` in `YYYY-MM-DD` format and repeat `calendar` for up to 12 calendars. The range can span up to 366 days within the catalog bounds. |
| `/api/v1/changes` | Get reviewed release records, including `before` and `after` event details. Use optional `since` to return releases after a known release ID and optional repeated `calendar` parameters to filter changes. |
| `/holidays/2026.json` | Download a nationwide snapshot grouped by date and country code. |

```sh
curl 'http://localhost:3000/api/v1/events?calendar=market%3AXNAS&start=2026-12-24&end=2026-12-25'
```

The example returns the Nasdaq early close on December 24 and full closure on December 25. `closeTime` is in the exchange’s local time when present. An event kind is `holiday`, `closed`, or `early`. Status is `bundled` for nationwide entries or `confirmed` or `estimated` for regional and exchange entries. Each event links to its source.

Read `coverage[].unavailableYears` and the optional `coverage[].partialYears` to detect gaps in the queried range. Nationwide entries in a partial year use `estimated` status and link to the source used for the projection. `GET /api/v1/calendars` exposes country weekend defaults as `weekend`, using `0` for Sunday through `6` for Saturday. Add `format=csv` to download event rows. Use JSON when you also need coverage, date bounds, or the release ID. Invalid dates, unknown calendar IDs, and unsupported query options return HTTP `400`.

## Subscribe or download

| Route | Calendar behavior |
| --- | --- |
| `/countries/pk/2026/calendar.ics` | Download an all-day iCalendar file for one country-year with entries. |
| `/api/v1/feeds/region%3AVIC` | Subscribe to a calendar across its available years. For market feeds, known early-close times are exported as timed entries. |

From `/saved`, follow a calendar and use **Copy subscription link**. Add that URL in a calendar client that supports iCalendar subscriptions. The client controls its refresh interval. Feeds return an `ETag` and support `If-None-Match` with HTTP `304`. Feed requests return HTTP `404` for unknown calendars or calendars with unavailable data.

## Release webhooks

Operators can send a reviewed release with `npm run data:notify -- YYYY-MM-DD` after configuring `ATLAS_WEBHOOK_URL` and `ATLAS_WEBHOOK_SECRET`. Verify the HMAC-SHA256 signature using the `X-Atlas-Timestamp` value, a period, and the raw body. Use `X-Atlas-Delivery` to deduplicate retries. [Webhook configuration](https://github.com/ahmershahdev/holiday-atlas#api-and-exports)

## Discovery files

`/llms.txt` is the short tool and API index. `/llms-full.txt` adds coverage notes, release metadata, editorial chapters, and the bundled calendar entries. `/robots.txt` points to `/sitemap.xml`, which lists public tools and annual pages with entries. The configured `ATLAS_SITE_URL` sets the origin used in these files.
