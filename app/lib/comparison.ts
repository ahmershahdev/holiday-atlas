import { getAvailableCountryCodes, getHolidaysOnDate } from "./calendars";
import { addDays, lastDate } from "./dates";

const weekendDays: Readonly<Record<string, number[]>> = {
  AU: [0, 6], GB: [0, 6], PK: [0, 6], SA: [5, 6], US: [0, 6],
};

type ComparedDay = { date: string; first: string[]; second: string[] };

async function workingDays(origin: string, code: string, days: ComparedDay[]) {
  const url = new URL("/api/v1/business-days/range/", origin);
  url.search = new URLSearchParams({ country: code, start: days[0].date, end: days[days.length - 1].date }).toString();
  const token = process.env.HOLIDAYOPS_API_KEY;
  const response = await fetch(url, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    signal: AbortSignal.timeout(4000),
    redirect: "error",
    cache: "no-store",
  });
  if (!response.ok) throw new Error("HolidayOps calendar unavailable");
  const data: unknown = await response.json();
  if (!Array.isArray(data) || data.length !== days.length) throw new Error("HolidayOps calendar incomplete");
  return data.map((entry, index) => {
    if (!entry || entry.date !== days[index].date || typeof entry.is_business_day !== "boolean") {
      throw new Error("Unexpected HolidayOps working day");
    }
    return entry.is_business_day;
  });
}

export async function compareCalendars(first: string, second: string, start: string) {
  const dates = Array.from({ length: 30 }, (_, offset) => addDays(start, offset)).filter((date) => date <= lastDate);
  const end = dates[dates.length - 1];
  const selectedYears = [...new Set(dates.map((date) => Number(date.slice(0, 4))))];
  const coverage = await Promise.all(selectedYears.map(async (year) => ({ year, codes: await getAvailableCountryCodes(year) })));
  const unavailable = [first, second].flatMap((code) => {
    const years = coverage.filter(({ codes }) => !codes.has(code)).map(({ year }) => year);
    return years.length ? [{ code, years }] : [];
  });
  const days = await Promise.all(dates.map(async (date): Promise<ComparedDay> => {
    const holidays = await getHolidaysOnDate(date);
    return { date, first: holidays[first] ?? [], second: holidays[second] ?? [] };
  }));
  const holidays = days.filter((day) => day.first.length || day.second.length);
  const origin = process.env.HOLIDAYOPS_URL;

  if (origin) {
    try {
      const [left, right] = await Promise.all([workingDays(origin, first, days), workingDays(origin, second, days)]);
      return { holidays, end, unavailable, shared: days.find((_, index) => left[index] && right[index])?.date, source: "HolidayOps" };
    } catch {
      // Use only bundled weekend rules for supported countries if the service is unavailable.
    }
  }

  if (unavailable.length) return { holidays, end, unavailable, shared: undefined, source: undefined };

  const leftWeekend = weekendDays[first];
  const rightWeekend = weekendDays[second];
  const shared = leftWeekend && rightWeekend ? days.find((day) => {
    const weekday = new Date(day.date + "T00:00:00Z").getUTCDay();
    return !day.first.length && !day.second.length && !leftWeekend.includes(weekday) && !rightWeekend.includes(weekday);
  })?.date : undefined;
  return { holidays, end, unavailable, shared, source: leftWeekend && rightWeekend ? "Bundled nationwide calendars" : undefined };
}
