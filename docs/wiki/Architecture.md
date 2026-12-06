# Architecture and data

Holiday Atlas uses Next.js for the website, TypeScript for the application, and Three.js with React Three Fiber for the interactive globe. The browser loads the 3D scene after activation.

```mermaid
flowchart LR
    Sources["Python Holidays or HolidayOps"] --> Snapshots["Annual JSON snapshots"]
    Snapshots --> Explorer["Date explorer and globe"]
    Snapshots --> Calendar["Country-year calendars"]
    Snapshots --> Export["Full-text export"]
    Editorial["Bundled chapters or Sanity"] --> Story["Homepage story"]
    Editorial --> Export
```

Each annual snapshot maps a date to country codes and then to holiday names. The country index maps those codes to geographic boundary identifiers. Results include territories without a matching outline in the globe dataset. The [README’s data model](https://github.com/ahmershahdev/holiday-atlas#data-model) shows these relationships in an ER diagram.

## Refreshing the data

Use the Python generator to rebuild snapshots from Python Holidays. If a HolidayOps instance is available, its API can refresh an individual year. Rebuild the site after changing any snapshot. Follow the [data refresh instructions](https://github.com/ahmershahdev/holiday-atlas#refresh-the-holiday-data).

## Content and discovery

The story runs on bundled chapters by default and can read published chapters from Sanity. Country-year pages include canonical URLs, social preview metadata, and breadcrumb and holiday structured data. The website also serves `/sitemap.xml`, `/robots.txt`, `/llms.txt`, and `/llms-full.txt`.
