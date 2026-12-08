import { calendarPath } from "../lib/calendar-path";
import { countries, getHolidays, years } from "../lib/calendars";
import { siteUrl } from "../lib/site";
import { getStory } from "../lib/story";
import { markets, regions, supplementalEntries } from "../lib/supplemental";

export const dynamic = "force-static";
export const revalidate = 3600;

function singleLine(value: string) {
  return value.replace(/[\r\n]+/g, " ");
}

function supplementalSections(calendars: readonly { code: string; name: string }[], path: "/regional" | "/markets") {
  return calendars.flatMap(({ code, name }) => years.flatMap((year) => {
    const url = new URL(path, siteUrl);
    url.search = new URLSearchParams({ calendar: code, year: String(year) }).toString();
    const entries = supplementalEntries(code, String(year));
    return [
      `### ${name} (${code}) — ${year}`, "", `Calendar: ${url.href}`, "",
      ...entries.map(({ date, name, kind, confirmed, source }) => {
        const category = kind === "early" ? "Early close" : kind === "closed" ? "Full closure" : "Public holiday";
        const status = confirmed ? "Confirmed" : "Estimated";
        return `- ${date}: ${singleLine(name)} (${category}, ${status}) — ${source}`;
      }),
      "",
    ];
  }));
}

export async function GET() {
  const [chapters, calendars] = await Promise.all([
    getStory(),
    Promise.all(countries.flatMap(({ code, name }) => years.map(async (year) => {
      const holidays = await getHolidays(code, year);
      const url = new URL(calendarPath(code, year), siteUrl).href;
      const entries = holidays.length
        ? [`iCalendar: ${url}/calendar.ics`, "", ...holidays.map(({ date, name }) => `- ${date}: ${singleLine(name)}`)]
        : ["", "Nationwide public holiday data is unavailable for this year."];
      return [
        `### ${name} (${code}) — ${year}`, "", `Calendar: ${url}`, ...entries, "",
      ].join("\n");
    }))),
  ]);

  return new Response([
    "# Holiday Atlas",
    "",
    "Explore public holidays by date, consult a yearly calendar, or browse regional holidays and exchange schedules.",
    "",
    `- [Date explorer](${new URL("/", siteUrl)}): Shareable dates and a globe that can focus on holiday results.`,
    `- [Compare calendars](${new URL("/compare", siteUrl)}): Compare two countries over 30 days, with overlapping holidays and the first shared working day where available.`,
    "",
    "## Why dates differ",
    "",
    ...chapters.flatMap(({ title, body, sourceUrl }) => [`### ${singleLine(title)}`, "", body, "", `Source: ${sourceUrl}`, ""]),
    "## Country calendars",
    "",
    ...calendars,
    "## Australian regional holidays",
    "",
    ...supplementalSections(regions, "/regional"),
    "## Exchange calendars",
    "",
    ...supplementalSections(markets, "/markets"),
  ].join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
