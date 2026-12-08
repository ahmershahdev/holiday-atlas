import { calendarRange, findCalendar, type CalendarOption, type WorkingRules } from "./calendar-catalog";
import { addDays, firstDate, isAtlasDate, lastDate } from "./dates";
import { isClockTime, timeZoneFormatter, wallTimeToUtc } from "./wall-time";

export const plannerLimit = 8;
export const plannerDays = 30;
export type PlanCalendar = { calendar: CalendarOption; rules: WorkingRules };
type Window = { opens: number; closes: number };

const weekday = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay();

export function planDateRange(start: unknown, end: unknown) {
  return isAtlasDate(start) && isAtlasDate(end) && start <= end && end <= addDays(start, plannerDays - 1);
}

export function plannerSelection(id: string, zone: string, open: string, close: string, weekend: string[]): PlanCalendar | undefined {
  const calendar = findCalendar(id);
  if (!calendar || !zone || !isClockTime(open) || !isClockTime(close) || close <= open || weekend.some((day) => !/^[0-6]$/.test(day))) return undefined;
  if (calendar.type === "market" && zone !== calendar.rules?.zone) return undefined;
  try {
    if (zone !== "UTC" && !/^[A-Za-z_]+(?:\/[A-Za-z0-9_+\-]+)+$/.test(zone)) return undefined;
    timeZoneFormatter(zone);
  } catch {
    return undefined;
  }
  return { calendar, rules: { zone, open, close, weekend: [...new Set(weekend.map(Number))] } };
}

function intersect(left: Window[], right: Window[]) {
  return left.flatMap((a) => right.flatMap((b) => {
    const opens = Math.max(a.opens, b.opens);
    const closes = Math.min(a.closes, b.closes);
    return closes > opens ? [{ opens, closes }] : [];
  }));
}

export async function planWorkingWindows(selections: PlanCalendar[], start: string, end: string) {
  const firstLocalDay = addDays(start, -1);
  const lastLocalDay = addDays(end, 1);
  const dates: string[] = [];
  for (let date = start; date <= end; date = addDays(date, 1)) dates.push(date);
  const calendars = await Promise.all(selections.map(async ({ calendar, rules }) => {
    const data = await calendarRange(calendar, firstLocalDay, lastLocalDay);
    const formatter = timeZoneFormatter(rules.zone);
    const localDays = new Map<string, { window?: Window; unavailable?: boolean; note?: string }>();
    for (let date = firstLocalDay; date <= lastLocalDay; date = addDays(date, 1)) {
      if (rules.weekend.includes(weekday(date))) continue;
      const opens = wallTimeToUtc(formatter, date, rules.open);
      const closes = wallTimeToUtc(formatter, date, rules.close);
      if (opens === undefined || closes === undefined) {
        localDays.set(date, { unavailable: true, note: "A configured hour falls in a clock change." });
        continue;
      }
      const window = { opens, closes };
      const year = Number(date.slice(0, 4));
      if (date < firstDate || date > lastDate || data.unavailableYears.includes(year)) {
        localDays.set(date, { window, unavailable: true, note: "Holiday data unavailable." });
        continue;
      }
      if (data.partialYears.includes(year)) {
        localDays.set(date, { window, unavailable: true, note: "Holiday coverage is partial." });
        continue;
      }
      const events = data.events.filter((event) => event.date === date);
      const note = events.map(({ name, status }) => status === "estimated" ? `${name} (estimated)` : name).join(" · ");
      if (events.some(({ kind }) => kind !== "early")) {
        localDays.set(date, { window: { opens, closes: opens }, note });
        continue;
      }
      const earlyCloses = events.map(({ closeTime }) => closeTime && wallTimeToUtc(formatter, date, closeTime));
      if (earlyCloses.some((instant) => typeof instant !== "number")) {
        localDays.set(date, { window, unavailable: true, note: "Early-close time unavailable." });
        continue;
      }
      window.closes = Math.max(opens, Math.min(closes, ...earlyCloses.filter((instant): instant is number => typeof instant === "number")));
      localDays.set(date, { window, note });
    }
    return localDays;
  }));

  return dates.map((date) => {
    const wholeDay = { opens: Date.parse(`${date}T00:00:00Z`), closes: Date.parse(`${addDays(date, 1)}T00:00:00Z`) };
    const byCalendar = calendars.map((calendar) => {
      const windows: Window[] = [];
      const notes = new Set<string>();
      let unavailable = false;
      for (const localDate of [addDays(date, -1), date, addDays(date, 1)]) {
        const local = calendar.get(localDate);
        if (!local) continue;
        const window = local.window;
        if (window && (window.closes < wholeDay.opens || window.opens >= wholeDay.closes)) continue;
        if (local.note) notes.add(local.note);
        unavailable ||= local.unavailable === true;
        if (window && !local.unavailable) windows.push(...intersect([wholeDay], [window]));
      }
      return { windows, notes: [...notes], unavailable };
    });
    const unavailable = byCalendar.some((calendar) => calendar.unavailable);
    const shared = unavailable ? [] : byCalendar.reduce((current, { windows }) => intersect(current, windows), [wholeDay]);
    return { date, byCalendar, shared, unavailable };
  });
}
