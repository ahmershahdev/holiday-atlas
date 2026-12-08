# Data and releases

Holiday Atlas bundles data for 2025 through 2028. The country index lists 249 countries and territories. The snapshots contain nationwide holiday entries for 245 countries and territories in each of 2025, 2026, and 2027, and for 244 in 2028. Check the annual page or the API’s coverage fields when planning around an unavailable year. [API and feeds](https://github.com/ahmershahdev/holiday-atlas/wiki/API-and-feeds)

## Sources and status

| Calendar | Bundled scope | How to interpret it |
| --- | --- | --- |
| Nationwide | Public holidays from annual snapshots | Dates come from the bundled data. The directory and annual pages flag unavailable years. |
| Australian regional | Full-day holidays for all eight states and territories | Confirmed dates match a reviewed published source. Estimated dates come from calendar rules. |
| Exchanges | NYSE, Nasdaq, and London Stock Exchange | Full closures and early closes are distinct events. Early-close times are shown in the exchange’s local time where available. |

Regional and exchange entries link to their source. Dates from rule-based estimates can change when an authority publishes a new schedule. The planner flags affected overlaps as unavailable when holiday data or required early-close times are missing. [Python Holidays](https://github.com/vacanza/holidays)

## Review a snapshot update

The **Review calendar refresh** GitHub workflow can run weekly or on demand. It downloads verified Python wheels, builds a candidate, and uploads a report with changed events and changes in country-year coverage. It publishes the candidate as a workflow artifact for review. [Refresh workflow](https://github.com/ahmershahdev/holiday-atlas/actions/workflows/calendar-refresh.yml)

1. Generate a candidate under `.cache/calendar-candidate` or download it from a refresh workflow run. The candidate includes the nationwide snapshots, supplemental data, reviewed references, and the Python dependency pins used to build it.
2. Run `npm run data:review -- --candidate`. Review additions, removals, updates, source changes, and lost coverage in `review.json`. Check official notices before adding a date to the reviewed references.
3. After review, run `npm run data:review -- --candidate --release YYYY-MM-DD`. Copy the reviewed files and candidate release history into the release PR. Use `--allow-coverage-loss` after confirming that a removal is intended.
4. Verify the fingerprint with `npm run data:check` and run `npm run test:data`. CI compares a proposed release with the base branch data and checks that the existing release history stays intact. Rebuild the app after the release is merged.

[Local generation commands](https://github.com/ahmershahdev/holiday-atlas#refresh-the-snapshots) · [Release history source](https://github.com/ahmershahdev/holiday-atlas/blob/main/data/calendar-releases.json)

## Where updates appear

The versioned API exposes the current release ID through `/api/v1/calendars` and the reviewed changes through `/api/v1/changes`. `/saved` shows the changes for calendars followed in that browser. Hosted deployments can make the same feeds available to calendar clients. Signed release webhooks can announce a published release to a configured integration. [API and feeds](https://github.com/ahmershahdev/holiday-atlas/wiki/API-and-feeds)
