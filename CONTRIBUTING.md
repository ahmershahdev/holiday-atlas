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

## Before opening a pull request

Run `npm run build` to check TypeScript and static generation. Check the affected date or country page in a browser. For globe or layout changes, test mouse and touch controls, a narrow viewport, and reduced motion. Summarize the change and verification in the pull request.
