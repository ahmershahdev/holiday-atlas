import { countries, getAvailableCountryCodes, getHolidays, years } from "./calendars";
import { countryWeekend, defaultCountryZones } from "./country-working-rules";
import { countryCoverageReference, isPartialCountryYear } from "./nationwide-coverage";
import { holidaySource } from "./supplemental-data.mjs";
import { markets, regions, supplementalEntries } from "./supplemental";

export type WorkingRules = { zone: string; weekend: number[]; open: string; close: string };
export type CalendarOption = { id: string; code: string; name: string; type: "country" | "region" | "market"; rules?: WorkingRules; weekend?: number[] };

export const calendarOptions: CalendarOption[] = [
  ...countries.map(({ code, name }): CalendarOption => {
    const weekend = countryWeekend(code);
    const zone = defaultCountryZones[code];
    return {
      id: `country:${code}`, code, name, type: "country", weekend,
      rules: zone ? { zone, weekend, open: "09:00", close: "17:00" } : undefined,
    };
  }),
  ...regions.map(({ code, name, zone }): CalendarOption => ({
    id: `region:${code}`, code, name, type: "region", rules: { zone, weekend: [0, 6], open: "09:00", close: "17:00" },
  })),
  ...markets.map(({ code, name, zone, open, close }): CalendarOption => ({
    id: `market:${code}`, code, name, type: "market", rules: { zone, weekend: [0, 6], open, close },
  })),
];

const byId = new Map(calendarOptions.map((calendar) => [calendar.id, calendar]));
export const findCalendar = (id: string) => byId.get(id);

export async function calendarsWithFeeds() {
  const countriesWithData = new Set((await Promise.all(years.map(getAvailableCountryCodes))).flatMap((codes) => [...codes]));
  return calendarOptions.filter((calendar) => calendar.type === "country" ? countriesWithData.has(calendar.code)
    : years.some((year) => supplementalEntries(calendar.code, String(year)).length > 0));
}

export type CalendarEvent = {
  calendar: string;
  date: string;
  name: string;
  kind: "holiday" | "closed" | "early";
  status: "bundled" | "confirmed" | "estimated";
  source: string;
  closeTime?: string;
};

function earlyClose(name: string) {
  const match = /\b(\d{1,2}):(\d{2})\s*(am|pm)\b/i.exec(name);
  if (!match) return undefined;
  const hour = Number(match[1]);
  if (hour < 1 || hour > 12 || Number(match[2]) >= 60) return undefined;
  const localHour = hour % 12 + (match[3].toLowerCase() === "pm" ? 12 : 0);
  return `${String(localHour).padStart(2, "0")}:${match[2]}`;
}

export async function calendarRange(calendar: CalendarOption, start: string, end: string) {
  const unavailableYears: number[] = [];
  const partialYears: number[] = [];
  const events: CalendarEvent[] = [];
  for (const year of years) {
    if (year < Number(start.slice(0, 4)) || year > Number(end.slice(0, 4))) continue;
    const partial = calendar.type === "country" && isPartialCountryYear(calendar.code, year);
    if (partial) partialYears.push(year);
    const entries: CalendarEvent[] = calendar.type === "country"
      ? (await getHolidays(calendar.code, year)).map(({ date, name }) => ({
        calendar: calendar.id, date, name, kind: "holiday", status: partial ? "estimated" : "bundled",
        source: partial ? countryCoverageReference(calendar.code).source : holidaySource,
      }))
      : supplementalEntries(calendar.code, String(year)).map(({ date, name, kind, confirmed, source }) => ({
        calendar: calendar.id, date, name, kind, status: confirmed ? "confirmed" : "estimated", source,
        closeTime: kind === "early" ? earlyClose(name) : undefined,
      }));
    if (!entries.length) unavailableYears.push(year);
    events.push(...entries.filter(({ date }) => date >= start && date <= end));
  }
  return { events, unavailableYears, partialYears };
}
