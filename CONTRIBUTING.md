# Contributing to Holiday Atlas

Read the [code of conduct](CODE_OF_CONDUCT.md). Report vulnerabilities using the [security policy](SECURITY.md).

## Local setup

Install Node.js 22.19 or newer, then run:

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). For Python or HolidayOps data refreshes, follow the [README](README.md).

## Changes to holiday data

Include the country or territory code, date, observance name, and a source. Prefer an official calendar or notice when available. Fix underlying holiday rules in the [Python Holidays project](https://github.com/vacanza/holidays) when applicable, then regenerate the snapshot. Avoid editing generated calendar JSON by hand.

For regional or exchange corrections, include the state, territory, or market code and the published schedule. For an exchange date, specify whether the source shows a full closure or an early close. The published confirmations live in `app/lib/supplemental.ts`.

## Before opening a pull request

Run `npm run build` to check TypeScript and static generation, then run `npm run test:smoke` with the site running locally. Check the affected view in a browser. For globe or layout changes, test mouse and touch controls, a narrow viewport, and reduced motion. For form changes, test keyboard navigation and the URL after selection or submission.

When a visible feature changes, refresh the relevant screenshot in `docs/images` and update the README and the wiki source in `docs/wiki`. The published wiki is a separate Git repository. Its screenshot links use the files on `main`.
