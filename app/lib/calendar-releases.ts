import history from "../../data/calendar-releases.json";

type ChangeEntry = { name: string; status: string; source: string };
export type CalendarChange = { calendar: string; date: string; kind: string; before: ChangeEntry[]; after: ChangeEntry[] };
export type CalendarRelease = { id: string; publishedAt: string; changes: CalendarChange[] };

export const calendarReleases: (CalendarRelease & { digest: string })[] = history;
export const latestCalendarRelease = calendarReleases[calendarReleases.length - 1];
