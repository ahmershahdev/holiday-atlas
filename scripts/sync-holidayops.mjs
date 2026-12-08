import { readFile, rename, rm, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout } from "node:timers/promises";

const projectRoot = fileURLToPath(new URL("../", import.meta.url));
const option = process.argv[3];
if (option && option !== "--candidate") throw new Error("Use --candidate to refresh .cache/calendar-candidate.");
const root = option === "--candidate" ? resolve(projectRoot, ".cache", "calendar-candidate") : projectRoot;
const index = JSON.parse(await readFile(resolve(root, "app/holiday-index.json"), "utf8"));
const year = Number(process.argv[2]);
const origin = process.env.HOLIDAYOPS_URL;
if (!origin || !index.years.includes(year)) {
  throw new Error("Set HOLIDAYOPS_URL and pass a year listed in app/holiday-index.json.");
}

const headers = process.env.HOLIDAYOPS_API_KEY ? { Authorization: `Bearer ${process.env.HOLIDAYOPS_API_KEY}` } : {};
const endpoint = new URL("/api/v1/holidays/", origin);
const codes = Object.keys(index.countries).sort();
const partial = codes.filter((code) => index.partialYears?.[code]?.includes(year));
const byDate = {};

if (partial.length) {
  const existing = JSON.parse(await readFile(resolve(root, `public/holidays/${year}.json`), "utf8"));
  for (const [date, calendars] of Object.entries(existing)) {
    for (const code of partial) {
      if (calendars[code]) (byDate[date] ??= {})[code] = calendars[code];
    }
  }
}

async function fetchCalendar(code) {
  const url = new URL(endpoint);
  url.search = new URLSearchParams({ country: code, year: String(year), language: "en_US" }).toString();
  let response = await fetch(url, { headers, signal: AbortSignal.timeout(15000), redirect: "error" });
  if (response.status === 400) {
    url.searchParams.delete("language");
    response = await fetch(url, { headers, signal: AbortSignal.timeout(15000), redirect: "error" });
  }
  if (!response.ok) throw new Error(`HolidayOps returned HTTP ${response.status} for ${code}, ${year}.`);

  const data = await response.json();
  if (data.country !== code || data.year !== year || !Array.isArray(data.holidays)) {
    throw new Error(`Unexpected HolidayOps calendar for ${code}, ${year}.`);
  }
  for (const holiday of data.holidays) {
    const { date, name } = holiday;
    if (typeof date !== "string" || !new RegExp(`^${year}-\\d{2}-\\d{2}$`).test(date) || typeof name !== "string" || !name.trim()) {
      throw new Error(`Invalid holiday from HolidayOps for ${code}, ${year}.`);
    }
    const entries = ((byDate[date] ??= {})[code] ??= []);
    if (!entries.includes(name)) entries.push(name);
  }
}

for (const code of codes) {
  if (partial.includes(code)) continue;
  await fetchCalendar(code);
  await setTimeout(300);
}

const output = resolve(root, `public/holidays/${year}.json`);
const staging = resolve(root, `public/holidays/${year}.${process.pid}.tmp`);
const sorted = Object.fromEntries(Object.entries(byDate).sort(([left], [right]) => left.localeCompare(right)));
try {
  await writeFile(staging, JSON.stringify(sorted) + "\n", { encoding: "utf8", flag: "wx" });
  await rename(staging, output);
} finally {
  await rm(staging, { force: true });
}
console.log(`Refreshed ${year} from HolidayOps for ${codes.length - partial.length} country and territory codes. Preserved ${partial.length} reviewed partial calendars.`);
