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
    Supplemental["Supplemental snapshots"] --> Region["Regional and exchange calendars"]
    Supplemental --> Export["Full-text export"]
    Snapshots --> Export["Full-text export"]
    Editorial["Bundled chapters or Sanity"] --> Story["Homepage story"]
    Editorial --> Export
```

Each annual snapshot maps a date to country codes and then to holiday names. The country index maps those codes to geographic boundary identifiers. Results include territories without a matching outline in the globe dataset. Regional and exchange snapshots group entries by state, territory, or market and year. See the [README architecture diagram and file map](https://github.com/ahmershahdev/holiday-atlas#architecture).

The reviewed release history records changed events and their sources. The versioned API reads the same calendars as the planner, while saved-calendar updates filter the release history by followed calendars. See the [API and export reference](https://github.com/ahmershahdev/holiday-atlas#api-and-exports).

## Refreshing the data

Use the Python generators to rebuild nationwide and supplemental snapshots. A configured HolidayOps instance can refresh a nationwide year and answer comparison working-day queries. Without the API, shared working-day calculations use bundled rules for Australia, Pakistan, Saudi Arabia, the United Kingdom, and the United States. Overlapping holidays still come from the nationwide snapshots. Rebuild after refreshing data. [Data refresh instructions](https://github.com/ahmershahdev/holiday-atlas#refresh-the-snapshots).

## Content and discovery

The story runs on bundled chapters by default and can read published chapters from Sanity. Country-year pages include canonical URLs, social preview metadata, and breadcrumb and holiday structured data. `/sitemap.xml` lists the tools and annual pages with holiday entries. `/llms.txt` lists the available tools. `/llms-full.txt` includes nationwide, regional, and exchange calendars with their data status and export links where available.
