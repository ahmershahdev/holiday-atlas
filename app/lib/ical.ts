import { createHash } from "node:crypto";
import type { Holiday } from "./calendars";
import { addDays } from "./dates";

function icalText(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/\r\n|\r|\n/g, "\\n").replace(/[,;]/g, "\\$&");
}

function foldLine(line: string) {
  const folds = [];
  let part = "";
  let size = 0;
  for (const char of line) {
    const bytes = Buffer.byteLength(char);
    if (size + bytes > 75) {
      folds.push(part);
      part = " ";
      size = 1;
    }
    part += char;
    size += bytes;
  }
  return [...folds, part].join("\r\n");
}

const icalDate = (date: string) => date.replaceAll("-", "");
const icalTimestamp = (now: Date) => now.toISOString().replace(/[-:]|\.\d{3}/g, "");

type ICalendarEvent = Holiday & { key: string; instant?: number; description?: string };

export function renderIcs(title: string, entries: ICalendarEvent[], now = new Date()) {
  const timestamp = icalTimestamp(now);
  const events = entries.flatMap(({ key, date, name, instant, description }) => {
    const uid = createHash("sha256").update(JSON.stringify([key, date, name])).digest("hex").slice(0, 32);
    const times = instant === undefined
      ? [`DTSTART;VALUE=DATE:${icalDate(date)}`, `DTEND;VALUE=DATE:${icalDate(addDays(date, 1))}`]
      : [`DTSTART:${icalTimestamp(new Date(instant))}`];
    return [
      "BEGIN:VEVENT",
      `UID:${uid}@holiday-atlas`,
      `DTSTAMP:${timestamp}`,
      ...times,
      `SUMMARY:${icalText(name)}`,
      ...(description ? [`DESCRIPTION:${icalText(description)}`] : []),
      "TRANSP:TRANSPARENT",
      "END:VEVENT",
    ];
  });
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Holiday Atlas//Public Holidays//EN",
    "CALSCALE:GREGORIAN",
    `X-WR-CALNAME:${icalText(title)}`,
    ...events,
    "END:VCALENDAR",
  ].map(foldLine).join("\r\n") + "\r\n";
}

export function calendarIcs(country: { code: string; name: string }, year: number, holidays: Holiday[], now = new Date(), description?: string) {
  return renderIcs(`${country.name} public holidays ${year}`, holidays.map((holiday) => ({ ...holiday, key: country.code, description })), now);
}
