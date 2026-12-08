import type { MetadataRoute } from "next";
import { calendarPath } from "./lib/calendar-path";
import { countries, getAvailableCountryCodes, years } from "./lib/calendars";
import { siteUrl } from "./lib/site";

export const dynamic = "force-static";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const annualPages = await Promise.all(years.map(async (year) => {
    const available = await getAvailableCountryCodes(year);
    return countries.filter(({ code }) => available.has(code)).map(({ code }) => calendarPath(code, year));
  }));
  return ["/", "/countries", "/compare", "/planner", "/saved", "/regional", "/markets", ...annualPages.flat()]
    .map((path) => ({ url: new URL(path, siteUrl).href }));
}
