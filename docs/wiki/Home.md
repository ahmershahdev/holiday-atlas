<p align="center">
  <img src="https://raw.githubusercontent.com/ahmershahdev/holiday-atlas/main/public/holiday-atlas-logo.png" width="88" height="88" alt="Holiday Atlas globe and calendar logo">
</p>
<h1 align="center">Holiday Atlas</h1>
<p align="center">Explore public holidays, find shared working hours, and follow calendars.</p>
<p align="center">
  <a href="https://github.com/ahmershahdev/holiday-atlas/wiki/Getting-started">Getting started</a>
  ·
  <a href="https://github.com/ahmershahdev/holiday-atlas/wiki/Architecture">Architecture and data</a>
  ·
  <a href="https://github.com/ahmershahdev/holiday-atlas/wiki/API-and-feeds">API and feeds</a>
  ·
  <a href="https://github.com/ahmershahdev/holiday-atlas">Source code</a>
</p>

![Holiday Atlas globe centered on Pakistan on August 14, 2026](https://raw.githubusercontent.com/ahmershahdev/holiday-atlas/main/docs/images/globe.webp)

## Project walkthrough and writing

The project page includes screenshots and a narrated walkthrough. The case study describes how the globe, planner, API, and exports share a reviewed calendar release. The companion article explains what partial and unavailable calendars mean for callers.

[Project page](https://ahmershah.dev/projects/holiday-atlas) · [Watch the walkthrough](https://ahmershah.dev/projects/holiday-atlas/walkthrough-720.mp4) · [Read the case study](https://ahmershah.dev/blogs/holiday-atlas-case-study-calendar-coverage) · [Read the article on missing calendar data](https://ahmershah.dev/blogs/when-a-holiday-calendar-is-missing)

## Explore by date

Pick a date to see where a public holiday is observed. Use **Copy date link** to share it, or select the globe control beside a result to center the view on that country. You can also rotate, zoom, and reset the globe directly.

## Find a country calendar

The country index lists **249 countries and territories** for **2025–2030**. Search by name or two-letter code and choose a year. The index flags partial and unavailable holiday data. Annual pages with entries include an `.ics` download for importing all-day holidays into a calendar app. Share the index year with a URL such as `/countries?year=2027`.

![Country index with the themed calendar year menu open](https://raw.githubusercontent.com/ahmershahdev/holiday-atlas/main/docs/images/country-index.webp)

## Compare dates and check closures

Choose two countries and a start date to see overlapping holidays in the following 30 days. Where both calendars have coverage, Holiday Atlas uses bundled holidays and weekend defaults to estimate the first shared working day.

![US and UK holiday comparison with shared holiday rows](https://raw.githubusercontent.com/ahmershahdev/holiday-atlas/main/docs/images/comparison.webp)

The regional calendars cover eight Australian states and territories. The exchange calendars cover NYSE, Nasdaq, and the London Stock Exchange. Full closures and early closes have separate labels, and each schedule shows whether dates are confirmed or estimated. [See calendar examples](https://github.com/ahmershahdev/holiday-atlas/wiki/Getting-started#calendar-examples).

## Plan working hours and follow calendars

Use the working-hour planner to check shared hours across up to eight calendars. Enter each calendar’s local hours and weekend rules. The results use UTC and account for holiday closures and known exchange early closes.

Follow calendars in the browser to see unread changes by release. Use a subscription link to follow a calendar in an iCalendar-compatible app. [Planner and saved calendar guide](https://github.com/ahmershahdev/holiday-atlas/wiki/Getting-started#plan-and-follow-calendars) · [API and feeds](https://github.com/ahmershahdev/holiday-atlas/wiki/API-and-feeds)

## Review data coverage

The project records which events changed in each reviewed release. Use the coverage guide to interpret missing data, trace sources, or propose a snapshot refresh. [Data and releases](https://github.com/ahmershahdev/holiday-atlas/wiki/Data-and-releases)

The globe uses [NASA Blue Marble](https://science.nasa.gov/svs/blue-marble-a-seamless-image-mosaic-of-the-earth-wms/) satellite imagery. The holiday snapshots come from [Python Holidays](https://github.com/vacanza/holidays).
