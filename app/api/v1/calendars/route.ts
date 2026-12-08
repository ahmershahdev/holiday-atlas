import { calendarOptions } from "../../../lib/calendar-catalog";
import { latestCalendarRelease } from "../../../lib/calendar-releases";
import { firstDate, lastDate } from "../../../lib/dates";

export const dynamic = "force-static";

export function GET() {
  return Response.json({ firstDate, lastDate, release: latestCalendarRelease.id, calendars: calendarOptions });
}
