import references from "../calendar-references.json";
import snapshots from "../supplemental-calendars.json";
import { mergeSupplementalEntries } from "./supplemental-data.mjs";

const nyse = "https://www.nyse.com/trade/hours-calendars";
const nasdaq = "https://www.nasdaq.com/market-activity/stock-market-holiday-schedule";
const lse = "https://www.londonstockexchange.com/en/resources/markets-products/business-days";

export const regions = [
  { code: "ACT", name: "Australian Capital Territory", zone: "Australia/Sydney" },
  { code: "NSW", name: "New South Wales", zone: "Australia/Sydney" },
  { code: "NT", name: "Northern Territory", zone: "Australia/Darwin" },
  { code: "QLD", name: "Queensland", zone: "Australia/Brisbane" },
  { code: "SA", name: "South Australia", zone: "Australia/Adelaide" },
  { code: "TAS", name: "Tasmania", zone: "Australia/Hobart" },
  { code: "VIC", name: "Victoria", zone: "Australia/Melbourne" },
  { code: "WA", name: "Western Australia", zone: "Australia/Perth" },
];

export const markets = [
  { code: "XNYS", name: "New York Stock Exchange", timeZone: "New York time", zone: "America/New_York", open: "09:30", close: "16:00", source: nyse },
  { code: "XNAS", name: "Nasdaq Stock Market", timeZone: "New York time", zone: "America/New_York", open: "09:30", close: "16:00", source: nasdaq },
  { code: "XLON", name: "London Stock Exchange", timeZone: "London time", zone: "Europe/London", open: "08:00", close: "16:30", source: lse },
];

type SupplementalSnapshots = Parameters<typeof mergeSupplementalEntries>[0];
type PublishedReferences = Parameters<typeof mergeSupplementalEntries>[1];

export function supplementalEntries(code: string, year: string) {
  return mergeSupplementalEntries(snapshots as SupplementalSnapshots, references as PublishedReferences, code, year);
}
