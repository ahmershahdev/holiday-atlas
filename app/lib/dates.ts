import index from "../holiday-index.json";

export const firstDate = `${index.years[0]}-01-01`;
export const lastDate = `${index.years.at(-1)}-12-31`;

export function isAtlasDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value < firstDate || value > lastDate) return false;
  const date = new Date(value + "T00:00:00Z");
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function addDays(value: string, days: number) {
  const date = new Date(value + "T00:00:00Z");
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function todayInRange(local = false) {
  const now = new Date();
  const date = new Date(now.getTime() - (local ? now.getTimezoneOffset() * 60_000 : 0)).toISOString().slice(0, 10);
  return date < firstDate ? firstDate : date > lastDate ? lastDate : date;
}
