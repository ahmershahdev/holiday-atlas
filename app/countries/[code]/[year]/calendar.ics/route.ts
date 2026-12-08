import { calendarParams, getHolidays } from "../../../../lib/calendars";
import { calendarIcs } from "../../../../lib/ical";

export async function GET(_: Request, { params }: { params: Promise<{ code: string; year: string }> }) {
  const { code, year } = await params;
  const calendar = calendarParams(code, year);
  if (!calendar) return new Response("Calendar not found.", { status: 404 });
  const holidays = await getHolidays(calendar.country.code, calendar.year);
  if (holidays.length === 0) return new Response("Holiday data is unavailable for this calendar.", { status: 404 });
  return new Response(calendarIcs(calendar.country, calendar.year, holidays), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="holiday-atlas-${code}-${year}.ics"`,
      "Cache-Control": "public, max-age=300, must-revalidate",
    },
  });
}
