import snapshots from "../supplemental-calendars.json";

const fairWork = "https://www.fairwork.gov.au/employment-conditions/public-holidays";
const nyse = "https://www.nyse.com/trade/hours-calendars";
const nasdaq = "https://www.nasdaq.com/market-activity/stock-market-holiday-schedule";
const lse = "https://www.londonstockexchange.com/en/resources/markets-products/business-days";
const fairWork2026 = `${fairWork}/2026-public-holidays`;
const fairWork2027 = `${fairWork}/2027-public-holidays`;
const pythonHolidays = "https://github.com/vacanza/holidays";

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

type Kind = "holiday" | "closed" | "early";
type Entry = { date: string; name: string; kind: Kind };
type Published = Partial<Record<Kind, string>> & {
  year: number;
  source: string;
  additionalHolidays?: Record<string, string>;
};

const usExchanges2025 = "01-01 01-20 02-17 04-18 05-26 06-19 07-04 09-01 11-27 12-25";
const usExchanges2026 = "01-01 01-19 02-16 04-03 05-25 06-19 07-03 09-07 11-26 12-25";
const usExchanges2027 = "01-01 01-18 02-15 03-26 05-31 06-18 07-05 09-06 11-25 12-24";
const published: Record<string, Published[]> = {
  ACT: [
    { year: 2026, holiday: "01-01 01-26 03-09 04-03 04-04 04-05 04-06 04-25 04-27 06-01 06-08 10-05 12-25 12-26 12-28", source: fairWork2026 },
    { year: 2027, holiday: "01-01 01-26 03-08 03-26 03-27 03-28 03-29 04-26 05-31 06-14 10-04 12-25 12-26 12-27 12-28", source: fairWork2027 },
    {
      year: 2027, additionalHolidays: { "04-25": "Additional public holiday for Anzac Day" },
      source: "https://www.cmtedd.act.gov.au/open_government/inform/act_government_media_releases/michael-pettersson-mla-media-releases/2026/anzac-day-2027-public-holiday-arrangements",
    },
  ],
  NSW: [
    { year: 2026, holiday: "01-01 01-26 04-03 04-04 04-05 04-06 04-25 04-27 06-08 10-05 12-25 12-26 12-28", source: fairWork2026 },
    { year: 2027, holiday: "01-01 01-26 03-26 03-27 03-28 03-29 04-25 04-26 06-14 10-04 12-25 12-26 12-27 12-28", source: fairWork2027 },
  ],
  NT: [
    { year: 2026, holiday: "01-01 01-26 04-03 04-04 04-05 04-06 04-25 05-04 06-08 08-03 12-25 12-26 12-28", source: fairWork2026 },
    { year: 2027, holiday: "01-01 01-26 03-26 03-27 03-28 03-29 04-26 05-03 06-14 08-02 12-25 12-26 12-27 12-28", source: fairWork2027 },
  ],
  QLD: [
    { year: 2026, holiday: "01-01 01-26 04-03 04-04 04-05 04-06 04-25 05-04 10-05 12-25 12-26 12-28", source: fairWork2026 },
    { year: 2027, holiday: "01-01 01-26 03-26 03-27 03-28 03-29 04-26 05-03 10-04 12-25 12-26 12-27 12-28", source: fairWork2027 },
  ],
  SA: [
    { year: 2026, holiday: "01-01 01-26 03-09 04-03 04-04 04-05 04-06 04-25 06-08 10-05 12-25 12-26 12-28", source: fairWork2026 },
    { year: 2027, holiday: "01-01 01-26 03-08 03-26 03-27 03-28 03-29 04-25 06-14 10-04 12-25 12-26 12-27 12-28", source: fairWork2027 },
  ],
  TAS: [
    { year: 2026, holiday: "01-01 01-26 03-09 04-03 04-06 04-25 06-08 12-25 12-28", source: fairWork2026 },
    { year: 2027, holiday: "01-01 01-26 03-08 03-26 03-29 04-25 06-14 12-25 12-27 12-28", source: fairWork2027 },
    { year: 2027, holiday: "03-28", source: "https://worksafe.tas.gov.au/topics/laws-and-compliance/public-holidays" },
  ],
  VIC: [
    { year: 2026, holiday: "01-01 01-26 03-09 04-03 04-04 04-05 04-06 04-25 06-08 09-25 11-03 12-25 12-26 12-28", source: fairWork2026 },
    { year: 2027, holiday: "01-01 01-26 03-08 03-26 03-27 03-28 03-29 04-25 06-14 11-02 12-25 12-26 12-27 12-28", source: fairWork2027 },
  ],
  WA: [
    { year: 2026, holiday: "01-01 01-26 03-02 04-03 04-05 04-06 04-25 04-27 06-01 09-28 12-25 12-26 12-28", source: fairWork2026 },
    { year: 2027, holiday: "01-01 01-26 03-01 03-26 03-28 03-29 04-25 04-26 06-07 09-27 12-25 12-26 12-27 12-28", source: fairWork2027 },
  ],
  XNYS: [
    { year: 2025, closed: "01-09", source: "https://beta.nyse.com/publicdocs/nyse/markets/american-options/rule-interpretations/2025/National_Day_of_Mourning_20250102.pdf" },
    { year: 2025, closed: usExchanges2025, early: "07-03 11-28 12-24", source: "https://ir.theice.com/press/news-details/2024/NYSE-Group-Announces-2025-2026-and-2027-Holiday-and-Early-Closings-Calendar/default.aspx" },
    { year: 2026, closed: usExchanges2026, early: "11-27 12-24", source: nyse },
    { year: 2027, closed: usExchanges2027, early: "11-26", source: nyse },
    { year: 2028, closed: "01-17 02-21 04-14 05-29 06-19 07-04 09-04 11-23 12-25", early: "07-03 11-24", source: nyse },
  ],
  XNAS: [
    { year: 2025, closed: "01-09", source: "https://www.nasdaqtrader.com/TraderNews.aspx?id=ETA2025-1" },
    { year: 2025, closed: usExchanges2025, early: "07-03 11-28 12-24", source: "https://www.nasdaqtrader.com/content/technicalsupport/2025tradingcalendar.pdf" },
    { year: 2026, closed: usExchanges2026, early: "11-27 12-24", source: "https://www.nasdaq.com/holidayandtradinghours" },
    { year: 2027, closed: usExchanges2027, early: "11-26", source: "https://www.nasdaq.com/docs/2027-trading-calendar" },
  ],
  XLON: [
    { year: 2025, closed: "01-01 04-18 04-21 05-05 05-26 08-25 12-25 12-26", early: "12-24 12-31", source: "https://docs.londonstockexchange.com/sites/default/files/documents/lse-turquoise-calendar-2025.pdf" },
    { year: 2026, closed: "01-01 04-03 04-06 05-04 05-25", source: "https://www.londonstockexchange.com/content/dam/lse/en_us/documents/turquoise/turquoise-trading-calendar/turquoise-trading-calendar-2026.pdf" },
    { year: 2026, closed: "08-31 12-25 12-28", early: "12-24 12-31", source: lse },
    { year: 2027, closed: "01-01 03-26 03-29 05-03 05-31 08-30 12-27 12-28", early: "12-24 12-31", source: lse },
    { year: 2028, closed: "01-03 04-14 04-17 05-01 05-29 08-28 12-25 12-26", early: "12-22 12-29", source: lse },
  ],
};

const data = snapshots as Record<string, Record<string, Entry[]>>;
const kinds: Kind[] = ["holiday", "closed", "early"];

export function supplementalEntries(code: string, year: string) {
  const entries = [...(data[code]?.[year] ?? [])];
  const sources = new Map<string, string>();
  for (const reference of published[code] ?? []) {
    if (String(reference.year) !== year) continue;
    for (const kind of kinds) {
      for (const day of reference[kind]?.split(" ") ?? []) sources.set(`${kind}:${year}-${day}`, reference.source);
    }
    for (const [day, name] of Object.entries(reference.additionalHolidays ?? {})) {
      const date = `${year}-${day}`;
      sources.set(`holiday:${date}`, reference.source);
      if (!entries.some((entry) => entry.kind === "holiday" && entry.date === date)) {
        entries.push({ date, name, kind: "holiday" });
      }
    }
  }
  return entries.sort((left, right) => left.date.localeCompare(right.date)).map((entry) => {
    const source = sources.get(`${entry.kind}:${entry.date}`);
    return { ...entry, confirmed: source !== undefined, source: source ?? pythonHolidays };
  });
}
