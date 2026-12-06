# Holiday Atlas

An interactive 3D globe of public holidays. Pick a date and every country that has a holiday on it lights up.
A scroll story explains why calendars differ (lunar dates, Friday–Saturday weekends, stock exchange closures),
and every country and year gets its own page that search engines can index.

Holiday data comes from the [holidays](https://github.com/vacanza/holidays) library.

## Planned stack

- Next.js (static generation + ISR) and TypeScript
- three.js / react-three-fiber for the globe, GSAP ScrollTrigger for the story
- Tailwind CSS
- A headless CMS for the story pages
- Sitemap and JSON-LD `Event` data on every country page; Lighthouse score of 90 or more

## Status

Not started yet. The milestones list the planned order of work.

## License

[MIT](LICENSE)
