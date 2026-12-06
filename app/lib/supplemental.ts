import snapshots from "../supplemental-calendars.json";

const fairWork = "https://www.fairwork.gov.au/employment-conditions/public-holidays";
const nyse = "https://www.nyse.com/trade/hours-calendars";
const nasdaq = "https://www.nasdaq.com/market-activity/stock-market-holiday-schedule";
const lse = "https://www.londonstockexchange.com/en/resources/markets-products/business-days";

export const regions = [
  { code: "ACT", name: "Australian Capital Territory" }, { code: "NSW", name: "New South Wales" },
  { code: "NT", name: "Northern Territory" }, { code: "QLD", name: "Queensland" },
  { code: "SA", name: "South Australia" }, { code: "TAS", name: "Tasmania" },
  { code: "VIC", name: "Victoria" }, { code: "WA", name: "Western Australia" },
];

export const markets = [
  { code: "XNYS", name: "New York Stock Exchange", timeZone: "New York time", source: nyse },
  { code: "XNAS", name: "Nasdaq Stock Market", timeZone: "New York time", source: nasdaq },
  { code: "XLON", name: "London Stock Exchange", timeZone: "London time", source: lse },
];

type Published = { year: number; closed?: string; early?: string; holiday?: string; source: string };
const nsw2026 = "01-01 01-26 04-03 04-04 04-05 04-06 04-25 04-27 06-08 10-05 12-25 12-26 12-28";
const nyse2026 = "01-01 01-19 02-16 04-03 05-25 06-19 07-03 09-07 11-26 12-25";
const nyse2027 = "01-01 01-18 02-15 03-26 05-31 06-18 07-05 09-06 11-25 12-24";
const published: Record<string, Published[]> = {
  NSW: [
    { year: 2026, holiday: nsw2026, source: `${fairWork}/2026-public-holidays` },
    { year: 2027, holiday: "01-01 01-26 03-26 03-27 03-28 03-29 04-25 04-26 06-14 10-04 12-25 12-26 12-27 12-28", source: `${fairWork}/2027-public-holidays` },
  ],
  VIC: [
    { year: 2026, holiday: "01-01 01-26 03-09 04-03 04-04 04-05 04-06 04-25 06-08 09-25 11-03 12-25 12-26 12-28", source: `${fairWork}/2026-public-holidays` },
  ],
  XNYS: [
    { year: 2026, closed: nyse2026, early: "11-27 12-24", source: nyse },
    { year: 2027, closed: nyse2027, early: "11-26", source: nyse },
    { year: 2028, closed: "01-17 02-21 04-14 05-29 06-19 07-04 09-04 11-23 12-25", early: "07-03 11-24", source: nyse },
  ],
  XNAS: [
    { year: 2026, closed: "11-26", early: "11-27", source: "https://www.nasdaqtrader.com/TraderNews.aspx?id=ETA2026-69" },
  ],
  XLON: [
    { year: 2026, closed: "08-31 12-25 12-28", early: "12-24 12-31", source: lse },
    { year: 2027, closed: "01-01 03-26 03-29 05-03 05-31 08-30 12-27 12-28", early: "12-24 12-31", source: lse },
    { year: 2028, closed: "01-03 04-14 04-17 05-01 05-29 08-28 12-25 12-26", early: "12-22", source: lse },
  ],
};

type Kind = "holiday" | "closed" | "early";
type Entry = { date: string; name: string; kind: Kind };
const data = snapshots as Record<string, Record<string, Entry[]>>;

export function supplementalEntries(code: string, year: string) {
  const reference = published[code]?.find((item) => String(item.year) === year);
  const dates = {
    closed: new Set(reference?.closed?.split(" ")),
    early: new Set(reference?.early?.split(" ")),
    holiday: new Set(reference?.holiday?.split(" ")),
  };
  return (data[code]?.[year] ?? []).map((entry) => {
    const confirmed = dates[entry.kind].has(entry.date.slice(5));
    return { ...entry, confirmed, source: confirmed ? reference?.source : undefined };
  });
}
