import { years } from "../lib/calendars";
import { latestCalendarRelease } from "../lib/calendar-releases";
import { firstDate, lastDate } from "../lib/dates";
import { apiResources, documentationResources, publicTools, resourceLinks } from "../lib/public-discovery";
import { siteUrl } from "../lib/site";

export const dynamic = "force-static";

export function GET() {
  const url = (path: string) => new URL(path, siteUrl).href;
  return new Response([
    "# Holiday Atlas",
    "",
    "> Holiday Atlas maps public holidays, regional observances, and exchange closures. It provides a shared working-hour planner, iCalendar feeds, and a versioned calendar API.",
    "",
    `The bundled date range is ${firstDate} through ${lastDate}. Current calendar data release is ${latestCalendarRelease.id}. Coverage varies by calendar and year.`,
    "The events API reports unavailable and partial calendar-years. Working-day estimates use bundled holidays and default weekends.",
    "",
    "## Explore",
    "",
    ...resourceLinks(publicTools),
    "",
    "## API and feeds",
    "",
    ...resourceLinks(apiResources),
    "",
    "## Documentation",
    "",
    ...resourceLinks(documentationResources),
    "",
    "## Optional",
    "",
    `- [Full text](${url("/llms-full.txt")}): Reference guide, editorial chapters, and the bundled calendar entries in Markdown.`,
    `- [Sitemap](${url("/sitemap.xml")}): Public tools and annual pages with entries.`,
    ...years.map((year) => `- [${year} data](${url(`/holidays/${year}.json`)}): Date-indexed nationwide holiday snapshot.`),
    "",
  ].join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
