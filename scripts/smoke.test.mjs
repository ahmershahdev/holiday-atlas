import assert from "node:assert/strict";
import { test } from "node:test";

const base = process.env.ATLAS_TEST_URL ?? "http://127.0.0.1:3000";
const request = (pathname) => fetch(new URL(pathname, base), { signal: AbortSignal.timeout(20000) });

async function page(pathname) {
  const response = await request(pathname);
  assert.equal(response.status, 200);
  return response.text();
}

function calendarRow(html, date) {
  const row = [...html.matchAll(/<tr\b[^>]*>.*?<\/tr>/gs)].find(([line]) => line.includes(`dateTime="${date}"`));
  assert.ok(row, `Expected a calendar row for ${date}`);
  return row[0];
}

test("date results match the holiday snapshot and validate the requested day", async () => {
  const data = await request("/api/holidays?date=2026-08-14");
  assert.equal(data.status, 200);
  assert.match(data.headers.get("cache-control"), /max-age=300/);
  assert.deepEqual((await data.json()).PK, ["Independence Day"]);
  for (const value of ["2026-02-30", "2025-02-29", "2029-01-01", "2026-8-14"]) {
    assert.equal((await request(`/api/holidays?date=${value}`)).status, 400);
  }
  assert.equal((await request("/api/holidays?date=2028-02-29")).status, 200);
  const home = await page("/");
  assert.match(home, /id="holiday-date"[^>]*value="\d{4}-\d{2}-\d{2}"/);
  assert.doesNotMatch(home, /Loading public holidays/);
  assert.match(await page("/?date=2026-08-14"), /Copy date link/);
});

test("comparison handles different weekends, coverage limits, and overlapping holidays", async () => {
  const pakistanSaudi = await page("/compare?first=pk&second=sa&start=2026-08-14");
  assert.match(pakistanSaudi, /<time dateTime="2026-08-17">/);
  assert.match(pakistanSaudi, /Independence Day/);
  const christmas = await page("/compare?first=us&second=gb&start=2026-12-25");
  assert.match(christmas, /Both observe a holiday/);
  const unknown = await page("/compare?first=mx&second=pk&start=2028-12-31");
  assert.match(unknown, /Working-day rules are unavailable for this pair/);
  const crossYear = (await page("/compare?first=lk&second=us&start=2027-12-20")).replaceAll("<!-- -->", "");
  assert.match(crossYear, /Holiday data is unavailable for Sri Lanka in 2028\./);
  assert.doesNotMatch(crossYear, /Holiday data is unavailable for United States/);
  assert.match(crossYear, /Christmas Day/);
  const same = await page("/compare?first=pk&second=pk&start=2026-08-14");
  assert.match(same, /Choose two different countries/);
});

test("annual calendars export valid all-day iCalendar events with stable IDs", async () => {
  assert.match(await page("/countries/pk/2026"), /href="\/countries\/pk\/2026\/calendar\.ics"/);
  const response = await request("/countries/pk/2026/calendar.ics");
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type"), /^text\/calendar/);
  assert.match(response.headers.get("content-disposition"), /attachment; filename="holiday-atlas-pk-2026\.ics"/);
  const ics = await response.text();
  assert.match(ics, /DTSTAMP:\d{8}T\d{6}Z\r\n/);
  assert.match(ics, /DTSTART;VALUE=DATE:20260814\r\nDTEND;VALUE=DATE:20260815\r\nSUMMARY:Independence Day\r\n/);
  assert.equal(/(^|[^\r])\n/.test(ics), false);
  assert.ok(ics.split("\r\n").every((line) => Buffer.byteLength(line) <= 75));
  const uids = ics.match(/^UID:.*$/gm);
  assert.ok(uids?.length > 0);
  assert.equal(new Set(uids).size, uids.length);
  assert.deepEqual((await page("/countries/pk/2026/calendar.ics")).match(/^UID:.*$/gm), uids);
  assert.equal((await request("/countries/pk/2029/calendar.ics")).status, 404);
  assert.equal((await request("/countries/xx/2026/calendar.ics")).status, 404);
});

test("regional and market views show real differences, date status, and sources", async () => {
  const victoria = await page("/regional?calendar=VIC&year=2026");
  assert.match(victoria, /Melbourne Cup Day/);
  assert.match(victoria, /Confirmed/);
  assert.match(victoria, /fairwork\.gov\.au/);
  assert.doesNotMatch(await page("/regional?calendar=NSW&year=2026"), /Melbourne Cup Day/);
  const canberra = calendarRow(await page("/regional?calendar=ACT&year=2027"), "2027-04-25");
  assert.match(canberra, /Additional public holiday for Anzac Day/);
  assert.match(canberra, /Confirmed/);
  assert.match(canberra, /cmtedd\.act\.gov\.au/);

  for (const code of ["XNYS", "XNAS", "XLON"]) {
    const market = await page(`/markets?calendar=${code}&year=2026`);
    assert.match(market, /Full closure/);
    assert.match(market, /Early close/);
    assert.match(market, /Confirmed/);
  }
  const nasdaq = calendarRow(await page("/markets?calendar=XNAS&year=2026"), "2026-12-24");
  assert.match(nasdaq, /Early close/);
  assert.match(nasdaq, /Confirmed/);
  assert.match(nasdaq, /nasdaq\.com\/holidayandtradinghours/);
  const london = calendarRow(await page("/markets?calendar=XLON&year=2028"), "2028-12-29");
  assert.match(london, /Early close/);
  assert.match(london, /Confirmed/);
  assert.match(london, /londonstockexchange\.com/);
  const estimate = calendarRow(await page("/markets?calendar=XNAS&year=2028"), "2028-07-03");
  assert.match(estimate, /Estimated/);
  assert.match(estimate, /github\.com\/vacanza\/holidays/);
});

test("country-years with unavailable data stay readable without publishing an empty export", async () => {
  const empty = (await page("/countries/lk/2028")).replaceAll("<!-- -->", "");
  assert.match(empty, /Nationwide public holiday data is unavailable for 2028/);
  assert.match(empty, /<meta name="robots" content="noindex, follow"/);
  assert.doesNotMatch(empty, /Download calendar \(\.ics\)/);
  const download = await request("/countries/lk/2028/calendar.ics");
  assert.equal(download.status, 404);
  assert.match(await download.text(), /Holiday data is unavailable/);
  assert.match(await page("/countries/lk/2027"), /Download calendar \(\.ics\)/);
});

test("new pages are discoverable and country directory URLs still work", async () => {
  const sitemap = await page("/sitemap.xml");
  for (const pathname of ["/compare", "/regional", "/markets", "/countries/pk/2026"]) assert.ok(sitemap.includes(`${pathname}</loc>`));
  assert.ok(sitemap.includes("/countries/lk/2027</loc>"));
  assert.ok(!sitemap.includes("/countries/lk/2028</loc>"));
  const directory = await page("/countries?year=2027");
  assert.match(directory, /id="calendar-year"/);
  assert.match(directory, /rel="canonical" href="https?:\/\/[^"]+\/countries"/);
});

test("text exports include planning tools and the new calendar data", async () => {
  const index = await page("/llms.txt");
  for (const pathname of ["/compare", "/regional", "/markets"]) assert.ok(index.includes(pathname + ")"));
  const full = await page("/llms-full.txt");
  assert.match(full, /\/countries\/pk\/2026\/calendar\.ics/);
  assert.match(full, /\/countries\/lk\/2028\n\nNationwide public holiday data is unavailable for this year\./);
  assert.doesNotMatch(full, /\/countries\/lk\/2028\/calendar\.ics/);
  assert.match(full, /Melbourne Cup Day \(Public holiday, Confirmed\)/);
  assert.match(full, /Early close, Confirmed/);
  assert.match(full, /Early close, Estimated\) — https:\/\/github\.com\/vacanza\/holidays/);
});
