import { readFile } from "node:fs/promises";
import path from "node:path";
import index from "../holiday-index.json";

type Calendar = Record<string, Record<string, string[]>>;
export type Holiday = { date: string; name: string };

export const years = index.years;
const names = new Intl.DisplayNames(["en"], { type: "region" });
export const countries = Object.keys(index.countries)
  .map((code) => ({ code, name: names.of(code) ?? code }))
  .sort((a, b) => a.name.localeCompare(b.name, "en"));
const countriesByCode = new Map(countries.map((country) => [country.code.toLowerCase(), country]));
const calendars = new Map<number, Promise<Calendar>>();

export function findCountry(code: string) {
  return countriesByCode.get(code.toLowerCase());
}

export function calendarParams(code: string, year: string) {
  const country = countriesByCode.get(code);
  const calendarYear = years.find((candidate) => String(candidate) === year);
  return country && calendarYear !== undefined ? { country, year: calendarYear } : undefined;
}

export function allCalendarParams() {
  return countries.flatMap(({ code }) => years.map((year) => ({ code: code.toLowerCase(), year: String(year) })));
}

async function bundledCalendar(year: number) {
  let calendar = calendars.get(year);
  if (!calendar) {
    calendar = readFile(path.join(process.cwd(), "public", "holidays", `${year}.json`), "utf8")
      .then((contents) => JSON.parse(contents) as Calendar)
      .catch((error) => {
        calendars.delete(year);
        throw error;
      });
    calendars.set(year, calendar);
  }
  return calendar;
}

export async function getHolidays(code: string, year: number): Promise<Holiday[]> {
  const calendar = await bundledCalendar(year);
  return Object.entries(calendar).flatMap(([date, observances]) =>
    (observances[code] ?? []).map((name) => ({ date, name }))
  );
}

export async function getHolidaysOnDate(date: string) {
  const calendar = await bundledCalendar(Number(date.slice(0, 4)));
  return calendar[date] ?? {};
}
