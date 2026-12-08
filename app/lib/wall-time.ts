export const isClockTime = (value: unknown): value is string => typeof value === "string" && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);

export function timeZoneFormatter(zone: string) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: zone, calendar: "gregory", numberingSystem: "latn", hourCycle: "h23",
    year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit",
  });
}

const dayMs = 86400000;

function localAsUtc(formatter: Intl.DateTimeFormat, instant: number) {
  const parts = Object.fromEntries(formatter.formatToParts(instant).map(({ type, value }) => [type, value]));
  return Date.parse(`${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}Z`);
}

export function wallTimeToUtc(formatter: Intl.DateTimeFormat, date: string, time: string) {
  const desired = Date.parse(`${date}T${time}:00Z`);
  const offsets = new Set([-dayMs, 0, dayMs].map((delta) => localAsUtc(formatter, desired + delta) - (desired + delta)));
  const matching = [...offsets].map((offset) => desired - offset).filter((instant) => localAsUtc(formatter, instant) === desired);
  // The earlier occurrence makes repeated local times deterministic. A skipped local time has no match.
  return matching.length ? Math.min(...matching) : undefined;
}
