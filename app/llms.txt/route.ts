import { years } from "../lib/calendars";
import { siteUrl } from "../lib/site";

export const dynamic = "force-static";

export function GET() {
  const url = (path: string) => new URL(path, siteUrl).href;
  return new Response([
    "# Holiday Atlas",
    "",
    `> An interactive globe, public holidays, and exchange calendars covering ${years[0]}–${years.at(-1)}.`,
    "",
    "## Explore",
    "",
    `- [Holiday Atlas](${url("/")}): Share a date, focus the globe on a holiday result, and read why calendars differ.`,
    `- [Country index](${url("/countries")}): Browse yearly calendars and download iCalendar files for years with holiday data.`,
    `- [Country comparison](${url("/compare")}): Show overlapping holidays and the first shared working day where available.`,
    `- [Australian regional holidays](${url("/regional")}): Browse statewide and territory-wide holidays.`,
    `- [Exchange calendars](${url("/markets")}): Browse full closures and early closes for NYSE, Nasdaq, and the London Stock Exchange.`,
    `- [Sitemap](${url("/sitemap.xml")}): Find the published tools and country-year pages.`,
    "",
    "## Optional",
    "",
    `- [Full text](${url("/llms-full.txt")}): Calendar story and all published holiday entries in Markdown.`,
    ...years.map((year) => `- [${year} data](${url(`/holidays/${year}.json`)}): Date-indexed nationwide holiday snapshot.`),
    "",
  ].join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
