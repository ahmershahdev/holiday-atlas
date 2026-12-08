import { pathToFileURL } from "node:url";
import { readJson } from "./calendar-data.mjs";

export function refreshThrough(years, now = new Date()) {
  return Math.min(2099, Math.max(years.at(-1), now.getUTCFullYear() + 4));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { years } = await readJson(process.cwd(), "app/holiday-index.json");
  console.log(`${years[0]} ${refreshThrough(years)}`);
}
