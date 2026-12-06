# Security policy

Security fixes are made on the current main branch. If you discover a vulnerability, use [GitHub private vulnerability reporting](https://github.com/ahmershahdev/holiday-atlas/security/advisories/new).

Include the affected URL or code path, the impact, and enough detail for the maintainer to verify the issue. Keep credentials, private data, and working attack details out of public issues. If GitHub reporting is unavailable, contact the [maintainer](https://github.com/ahmershahdev) privately.

Holiday Atlas serves public calendars. Keep Sanity read tokens, HolidayOps credentials, and revalidation secrets in server or local environment settings. The public site has no user login or public write API. The story revalidation endpoint accepts authenticated POST requests and is disabled without a secret.
