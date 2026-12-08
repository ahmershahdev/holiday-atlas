import { calendarRange, findCalendar, type CalendarEvent } from "../../../lib/calendar-catalog";
import { latestCalendarRelease } from "../../../lib/calendar-releases";
import { addDays, isAtlasDate } from "../../../lib/dates";

function csvCell(value: string | undefined) {
  const text = value ?? "";
  const safe = /^\s*[=+\-@]/.test(text) || /^[\t\r\n]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
}

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const start = query.get("start");
  const end = query.get("end");
  const ids = [...new Set(query.getAll("calendar"))];
  const format = query.get("format") ?? "json";
  const calendars = ids.map(findCalendar);
  if (!isAtlasDate(start) || !isAtlasDate(end) || end < start || end > addDays(start, 365)) {
    return Response.json({ error: "Choose a supported date range of up to 366 days." }, { status: 400 });
  }
  if (!ids.length || ids.length > 12 || calendars.some((calendar) => !calendar)) {
    return Response.json({ error: "Choose between one and 12 known calendar IDs." }, { status: 400 });
  }
  if (format !== "json" && format !== "csv") return Response.json({ error: "Choose json or csv format." }, { status: 400 });

  const results = await Promise.all(calendars.filter((calendar) => calendar !== undefined).map(async (calendar) => ({
    calendar: calendar.id, ...(await calendarRange(calendar, start, end)),
  })));
  const events = results.flatMap(({ events }) => events).sort((a, b) => a.date.localeCompare(b.date) || a.calendar.localeCompare(b.calendar));
  const headers = { "Cache-Control": "public, max-age=300, must-revalidate" };
  if (format === "csv") {
    const fields: (keyof CalendarEvent)[] = ["calendar", "date", "kind", "name", "status", "closeTime", "source"];
    const rows = events.map((event) => fields.map((field) => csvCell(event[field])).join(","));
    return new Response([fields.join(","), ...rows].join("\r\n") + "\r\n", {
      headers: { ...headers, "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="holiday-atlas-events.csv"' },
    });
  }
  const coverage = results.map(({ calendar, unavailableYears, partialYears }) => ({
    calendar, unavailableYears, ...(partialYears.length ? { partialYears } : {}),
  }));
  return Response.json({ start, end, release: latestCalendarRelease.id, events, coverage }, { headers });
}
