import { siteUrl } from "./site";

type Resource = { path: string; title: string; description: string };

export const publicTools = [
  { path: "/", title: "Date explorer", description: "Find public holidays by date and focus the satellite globe on a result." },
  { path: "/countries", title: "Country index", description: "Browse annual public holidays and download iCalendar files for years with entries." },
  { path: "/compare", title: "Country comparison", description: "Compare two countries over 30 days and find the first shared working day where rules are available." },
  { path: "/planner", title: "Working-hour planner", description: "Find shared UTC hours across up to eight country, regional, or exchange calendars." },
  { path: "/saved", title: "Saved calendars", description: "Follow calendars in the browser, subscribe to iCalendar feeds, and review published changes." },
  { path: "/regional", title: "Australian regional holidays", description: "Check full-day statewide and territory-wide public holidays with status and sources." },
  { path: "/markets", title: "Exchange calendars", description: "Check full closures and early closes for NYSE, Nasdaq, and the London Stock Exchange." },
] satisfies Resource[];

export const apiResources = [
  { path: "/api/holidays?date=2026-08-14", title: "Date lookup example", description: "List nationwide holidays by two-letter country code on one date." },
  { path: "/api/v1/calendars", title: "Calendar catalog", description: "Get the date bounds, current release ID, calendar IDs, and available working rules." },
  { path: "/api/v1/events?calendar=market%3AXNAS&start=2026-12-24&end=2026-12-25", title: "Event range example", description: "Get holiday and closure events over an inclusive date range. Add format=csv for a CSV export." },
  { path: "/api/v1/changes", title: "Release history", description: "Get published event additions, removals, and updates." },
  { path: "/api/v1/feeds/region%3AVIC", title: "iCalendar subscription example", description: "Subscribe to the Victoria calendar across the supported years." },
] satisfies Resource[];

const wiki = "https://github.com/ahmershahdev/holiday-atlas/wiki";

export const documentationResources = [
  { path: wiki, title: "Project wiki", description: "Setup, usage examples, and architecture." },
  { path: `${wiki}/API-and-feeds`, title: "API and feed guide", description: "Requests, coverage fields, subscription behavior, and signed webhooks." },
  { path: `${wiki}/Data-and-releases`, title: "Data and release guide", description: "Sources, coverage, refresh proposals, and release verification." },
] satisfies Resource[];

export function resourceLinks(resources: readonly Resource[]) {
  return resources.map(({ path, title, description }) => `- [${title}](${new URL(path, siteUrl)}): ${description}`);
}
