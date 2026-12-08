import data from "../weekend-data.json";

export const defaultCountryZones: Record<string, string> = {
  AU: "Australia/Sydney", BD: "Asia/Dhaka", GB: "Europe/London",
  PK: "Asia/Karachi", SA: "Asia/Riyadh", US: "America/New_York",
};

const weekdayNumbers: Record<string, number> = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };
const weekendStart: Record<string, string> = data.weekendStart;
const weekendEnd: Record<string, string> = data.weekendEnd;

export function countryWeekend(code: string) {
  // Bangladesh's high commission lists a Friday–Saturday government weekend.
  if (code === "BD") return [5, 6];

  const first = weekdayNumbers[weekendStart[code] ?? weekendStart["001"]];
  const last = weekdayNumbers[weekendEnd[code] ?? weekendEnd["001"]];
  const length = (last - first + 7) % 7 + 1;
  return Array.from({ length }, (_, day) => (first + day) % 7).sort((a, b) => a - b);
}
