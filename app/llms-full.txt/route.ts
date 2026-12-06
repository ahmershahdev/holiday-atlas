import { calendarPath } from "../lib/calendar-path";
import { countries, getHolidays, years } from "../lib/calendars";
import { siteUrl } from "../lib/site";
import { getStory } from "../lib/story";

export const dynamic = "force-static";
export const revalidate = 3600;

function singleLine(value: string) {
  return value.replace(/[\r\n]+/g, " ");
}

export async function GET() {
  const [chapters, calendars] = await Promise.all([
    getStory(),
    Promise.all(countries.flatMap(({ code, name }) => years.map(async (year) => {
      const holidays = await getHolidays(code, year);
      const url = new URL(calendarPath(code, year), siteUrl).href;
      return [
        `### ${name} (${code}) — ${year}`, "", `Calendar: ${url}`, "",
        ...(holidays.length ? holidays.map(({ date, name }) => `- ${date}: ${singleLine(name)}`) : ["No nationwide public holidays are recorded."]),
        "",
      ].join("\n");
    }))),
  ]);

  return new Response([
    "# Holiday Atlas",
    "",
    "Explore nationwide public holidays by date or consult a yearly country calendar.",
    "",
    "## Why dates differ",
    "",
    ...chapters.flatMap(({ title, body, sourceUrl }) => [`### ${singleLine(title)}`, "", body, "", `Source: ${sourceUrl}`, ""]),
    "## Country calendars",
    "",
    ...calendars,
  ].join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
