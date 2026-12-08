import type { MetadataRoute } from "next";
import { calendarPath } from "./lib/calendar-path";
import { countries, getAvailableCountryCodes, years } from "./lib/calendars";
import { publicTools } from "./lib/public-discovery";
import { siteUrl } from "./lib/site";

export const dynamic = "force-static";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const annualPages = await Promise.all(years.map(async (year) => {
    const available = await getAvailableCountryCodes(year);
    return countries.filter(({ code }) => available.has(code)).map(({ code }) => calendarPath(code, year));
  }));
  return [...publicTools.map(({ path }) => path), ...annualPages.flat()]
    .map((path) => ({ url: new URL(path, siteUrl).href }));
}
