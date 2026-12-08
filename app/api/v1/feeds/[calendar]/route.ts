import { createHash } from "node:crypto";
import { calendarRange, findCalendar } from "../../../../lib/calendar-catalog";
import { latestCalendarRelease } from "../../../../lib/calendar-releases";
import { firstDate, lastDate } from "../../../../lib/dates";
import { renderIcs } from "../../../../lib/ical";
import { timeZoneFormatter, wallTimeToUtc } from "../../../../lib/wall-time";

export async function GET(request: Request, { params }: { params: Promise<{ calendar: string }> }) {
  const item = findCalendar((await params).calendar);
  if (!item) return new Response("Calendar not found.", { status: 404 });
  const { events } = await calendarRange(item, firstDate, lastDate);
  if (!events.length) return new Response("Holiday data is unavailable for this calendar.", { status: 404 });
  const zone = item.type === "market" && item.rules ? timeZoneFormatter(item.rules.zone) : undefined;
  const contents = renderIcs(`${item.name} · Holiday Atlas`, events.map((event) => ({
    key: item.type === "country" ? item.code : item.id,
    date: event.date, name: event.name,
    instant: zone && event.closeTime ? wallTimeToUtc(zone, event.date, event.closeTime) : undefined,
    description: `${event.kind === "early" ? "Early close" : event.kind === "closed" ? "Full closure" : "Public holiday"} (${event.status})\n${event.source}`,
  })), new Date(latestCalendarRelease.publishedAt));
  const etag = `"${createHash("sha256").update(contents).digest("hex")}"`;
  const headers = { ETag: etag, "Cache-Control": "public, max-age=300, must-revalidate" };
  const cachedTags = request.headers.get("if-none-match")?.split(",").map((value) => value.trim().replace(/^W\//, ""));
  if (cachedTags?.includes(etag) || cachedTags?.includes("*")) return new Response(null, { status: 304, headers });
  return new Response(contents, {
    headers: { ...headers, "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `inline; filename="holiday-atlas-${item.type}-${item.code.toLowerCase()}.ics"` },
  });
}
