# Getting started

Use Node.js 22.19 or newer. Clone the repository, install dependencies, and start the development server.

```sh
git clone https://github.com/ahmershahdev/holiday-atlas.git
cd holiday-atlas
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). The checked-in holiday snapshots and story chapters work without API keys.

| Page | What you can do |
| --- | --- |
| `/?date=2026-08-14` | Open a shared date and focus the globe from a country result. |
| `/countries` | Search by country or territory and select a calendar year. |
| `/countries/pk/2026` | Browse Pakistan’s holidays for 2026 and download the annual `.ics` file. |
| `/compare?first=us&second=gb&start=2026-12-24` | Compare two countries and see the first shared working day when rules are available. |
| `/planner` | Compare shared UTC working hours across countries, regions, and exchanges. |
| `/saved` | Follow calendars in the browser, subscribe to iCalendar feeds, and see published changes. |
| `/regional?calendar=VIC&year=2026` | Browse Victoria’s public holidays. |
| `/markets?calendar=XLON&year=2027` | Check London Stock Exchange closures and early closes in local exchange time. |

## Calendar examples

![Victoria regional holidays with confirmed dates and published sources](https://raw.githubusercontent.com/ahmershahdev/holiday-atlas/main/docs/images/regional.webp)

![Mobile exchange view showing the full-closure and early-close labels](https://raw.githubusercontent.com/ahmershahdev/holiday-atlas/main/docs/images/markets.webp)

Use **Download calendar** on a country-year page with holiday data, then import the `.ics` file in your calendar app. For regional and exchange schedules, use each date’s source to check a published confirmation or find the rule-based estimate.

## Plan and follow calendars

1. Open `/planner` and choose up to eight calendars for a window of up to 30 days.
2. Check each calendar’s local time zone, work hours, and weekends. Select **Find shared hours** to see the results in UTC.
3. Open `/saved`, choose a calendar, and select **Follow calendar**. Use **Copy subscription link** to follow it in your calendar client. Return to **Calendar updates** to see reviewed changes and mark them as read.

Saved calendars and read status stay in the browser where they were set up. The subscription client controls how frequently it refreshes a feed. [API and feeds](https://github.com/ahmershahdev/holiday-atlas/wiki/API-and-feeds)

## Optional hosting

Set `ATLAS_SITE_URL` to the public origin, then run `npm run build` and `npm start`. See the [deployment notes in the README](https://github.com/ahmershahdev/holiday-atlas#optional-deployment) for cache and CMS settings.

Review the [contribution guide](https://github.com/ahmershahdev/holiday-atlas/blob/main/CONTRIBUTING.md) before opening a pull request. Report security issues through [GitHub private vulnerability reporting](https://github.com/ahmershahdev/holiday-atlas/security/advisories/new).
