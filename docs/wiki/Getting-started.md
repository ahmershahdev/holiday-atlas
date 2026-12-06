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
| `/` | Choose a date, explore the globe, and read the story about how calendars differ. |
| `/countries` | Search by country or territory and select a calendar year. |
| `/countries/pk/2026` | Browse Pakistan’s nationwide holidays for 2026. |

## Optional hosting

Set `ATLAS_SITE_URL` to the public origin, then run `npm run build` and `npm start`. See the [deployment notes in the README](https://github.com/ahmershahdev/holiday-atlas#optional-deployment) for cache and CMS settings.

Review the [contribution guide](https://github.com/ahmershahdev/holiday-atlas/blob/main/CONTRIBUTING.md) before opening a pull request. Report security issues through [GitHub private vulnerability reporting](https://github.com/ahmershahdev/holiday-atlas/security/advisories/new).
