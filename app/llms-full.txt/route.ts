import { calendarPath } from "../lib/calendar-path";
import { countries, getAvailableCountryCodes, getHolidays, years } from "../lib/calendars";
import { latestCalendarRelease } from "../lib/calendar-releases";
import { firstDate, lastDate } from "../lib/dates";
import { countryCoverageReference, isPartialCountryYear } from "../lib/nationwide-coverage";
import { apiResources, documentationResources, publicTools, resourceLinks } from "../lib/public-discovery";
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
  const [chapters, coverage, calendars] = await Promise.all([
    getStory(),
    Promise.all(years.map(async (year) => `- ${year} — ${(await getAvailableCountryCodes(year)).size} countries and territories with entries`)),
    Promise.all(countries.flatMap(({ code, name }) => years.map(async (year) => {
      const holidays = await getHolidays(code, year);
      const url = new URL(calendarPath(code, year), siteUrl).href;
      const partial = isPartialCountryYear(code, year);
      const reference = countryCoverageReference(code);
      const entries = holidays.length
        ? [`iCalendar: ${url}/calendar.ics`, "", ...holidays.map(({ date, name }) => `- ${date}: ${singleLine(name)}`)]
        : ["", "Nationwide public holiday data is unavailable for this year."];
      return [
        `### ${name} (${code}) — ${year}`, "", `Calendar: ${url}`,
        ...(partial ? ["", `Partial holiday data (estimated). ${reference.note}`, `Official reference: ${reference.source}`, ""] : []),
        ...entries,
        ...(!holidays.length && reference ? [reference.note, `Official reference: ${reference.source}`] : []), "",
      ].join("\n");
    }))),
  ]);

  return new Response([
    "# Holiday Atlas",
    "",
    "> Full reference for Holiday Atlas. Find tools, supported dates, API guidance, editorial chapters, and the bundled calendars.",
    "",
    `Current calendar data release is ${latestCalendarRelease.id}. The bundled date range is ${firstDate} through ${lastDate}, inclusive.`,
    "",
    "## Explore",
    "",
    ...resourceLinks(publicTools),
    "",
    "Working-day estimates use bundled holidays and weekend defaults based on Unicode CLDR. Local and employer schedules can vary. Planner results use UTC and flag partial or missing coverage when they cannot determine the overlap. Saved calendars and read status are stored in the browser.",
    "",
    "## API and subscriptions",
    "",
    ...resourceLinks(apiResources),
    "",
    "- Use calendar IDs from the catalog, such as `country:PK`, `region:VIC`, and `market:XNAS`. The events API accepts up to 12 distinct calendars and 366 days, with inclusive `start` and `end` dates in `YYYY-MM-DD` format.",
    "- Event kinds are `holiday`, `closed`, and `early`. Nationwide rows use `bundled` status or `estimated` for partial calendars. Regional and exchange rows use `confirmed` or `estimated`. An early event can carry `closeTime` in local exchange time.",
    "- Read `coverage[].unavailableYears` and the optional `coverage[].partialYears` in JSON for gaps. CSV contains the event rows. The release endpoint accepts an optional `since` release ID and one or more `calendar` filters.",
    "- Annual `.ics` downloads contain one country-year. Subscription feeds include all available years for one calendar, with timed entries for early closes where the time is available. Feeds support `ETag` and `If-None-Match`.",
    "",
    ...resourceLinks(documentationResources),
    "",
    "## Coverage and sources",
    "",
    `The country index lists ${countries.length} countries and territories. The annual data contains holiday entries for the following counts.`,
    "",
    ...coverage,
    "",
    "Nationwide entries come from the bundled snapshots. Australian regional entries cover full-day holidays for all eight states and territories. Exchange calendars cover NYSE, Nasdaq, and the London Stock Exchange. Confirmed supplemental entries match a reviewed source, and estimated entries come from calendar rules. The release history records reviewed changes to entries and their sources.",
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
