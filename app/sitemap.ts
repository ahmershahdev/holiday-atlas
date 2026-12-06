import type { MetadataRoute } from "next";
import { calendarPath } from "./lib/calendar-path";
import { allCalendarParams } from "./lib/calendars";
import { siteUrl } from "./lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/countries", "/compare", "/regional", "/markets", ...allCalendarParams().map(({ code, year }) => calendarPath(code, year))]
    .map((path) => ({ url: new URL(path, siteUrl).href }));
}
