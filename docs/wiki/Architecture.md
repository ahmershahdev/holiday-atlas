# Architecture and data

Holiday Atlas uses Next.js for the website, TypeScript for the application, and Three.js with React Three Fiber for the interactive globe. The browser loads the 3D scene after activation.

```mermaid
flowchart LR
    Sources["Python Holidays or HolidayOps"] --> Snapshots["Annual JSON snapshots"]
    Snapshots --> DateAPI["Date API"]
    DateAPI --> Explorer["Date explorer and globe"]
    Snapshots --> Calendar["Country-year calendars"]
    Calendar --> ICS["Annual iCalendar downloads"]
    Snapshots --> Compare["Country comparison"]
    HolidayOps["HolidayOps business-day API"] --> Compare
    Supplemental["Supplemental snapshots and reviewed sources"] --> Region["Regional and exchange calendars"]
    Snapshots --> Catalog["Calendar catalog and events API"]
    Supplemental --> Catalog
    Catalog --> Planner["Working-hour planner"]
    Catalog --> Feeds["iCalendar subscriptions"]
    Snapshots --> Releases["Reviewed release history"]
    Supplemental --> Releases
    Releases --> Updates["Saved calendar updates and webhooks"]
    Supplemental --> Export["Full-text export"]
    Snapshots --> Export["Full-text export"]
    Editorial["Bundled chapters or Sanity"] --> Story["Homepage story"]
    Editorial --> Export
```

Each annual snapshot maps a date to country codes and then to holiday names. The country index maps those codes to geographic boundary identifiers. Results include territories without a matching outline in the globe dataset. Regional and exchange snapshots group entries by state, territory, or market and year. See the [README architecture diagram and file map](https://github.com/ahmershahdev/holiday-atlas#architecture).

The reviewed release history records changed events and their sources. The versioned API reads the same calendars as the planner, while saved-calendar updates filter the release history by followed calendars. See the [API and export reference](https://github.com/ahmershahdev/holiday-atlas#api-and-exports).

## Refreshing the data

Python generators build nationwide and supplemental snapshots for review. GitHub Actions checks candidates and coverage before publication, then runs browser tests against the production build. A configured HolidayOps instance can refresh a nationwide year and answer comparison working-day queries. The bundled comparison estimates working days using national holiday entries and default weekends based on Unicode CLDR. [Data and releases](https://github.com/ahmershahdev/holiday-atlas/wiki/Data-and-releases)

## Content and discovery

The story runs on bundled chapters by default and can read published chapters from Sanity. Country-year pages include canonical URLs, social preview metadata, and breadcrumb and holiday structured data. `/robots.txt` points to the sitemap. `/sitemap.xml` lists the tools and annual pages with entries. `/llms.txt` links to the tools, API, and wiki. `/llms-full.txt` adds release and coverage information, editorial chapters, and calendar entries with their export links and sources. `ATLAS_SITE_URL` defines the origin for absolute site links.
