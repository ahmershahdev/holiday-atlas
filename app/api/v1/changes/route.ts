import { findCalendar } from "../../../lib/calendar-catalog";
import { calendarReleases, latestCalendarRelease } from "../../../lib/calendar-releases";

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const calendars = new Set(query.getAll("calendar"));
  if (calendars.size > 12 || [...calendars].some((id) => !findCalendar(id))) {
    return Response.json({ error: "Choose up to 12 known calendar IDs." }, { status: 400 });
  }
  const since = query.get("since");
  const from = since === null ? -1 : calendarReleases.findIndex(({ id }) => id === since);
  if (since !== null && from === -1) return Response.json({ error: "Unknown release ID." }, { status: 400 });
  const releases = calendarReleases.slice(from + 1).map(({ id, publishedAt, changes }) => ({
    id, publishedAt, changes: calendars.size ? changes.filter(({ calendar }) => calendars.has(calendar)) : changes,
  }));
  return Response.json({ latest: latestCalendarRelease.id, releases }, { headers: { "Cache-Control": "public, max-age=300, must-revalidate" } });
}
