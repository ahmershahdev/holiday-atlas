import assert from "node:assert/strict";
import { test } from "node:test";

const base = process.env.ATLAS_TEST_URL ?? "http://127.0.0.1:3000";
const request = (pathname) => fetch(new URL(pathname, base), { signal: AbortSignal.timeout(20000) });

async function page(pathname) {
  const response = await request(pathname);
  assert.equal(response.status, 200);
  return response.text();
}

async function firstYearPastHorizon() {
  const { lastDate } = await (await request("/api/v1/calendars")).json();
  return Number(lastDate.slice(0, 4)) + 1;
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
  for (const value of ["2026-02-30", "2025-02-29", `${await firstYearPastHorizon()}-01-01`, "2026-8-14"]) {
    assert.equal((await request(`/api/holidays?date=${value}`)).status, 400);
  }
  assert.equal((await request("/api/holidays?date=2028-02-29")).status, 200);
  assert.deepEqual((await (await request("/api/holidays?date=2030-08-14")).json()).PK, ["Independence Day"]);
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
  const shared = await page("/compare?first=bd&second=pk&start=2026-08-14");
  assert.match(shared, /<time dateTime="2026-08-17">/);
  assert.match(shared, /Unicode CLDR/);
  const crossYear = (await page("/compare?first=lk&second=us&start=2027-12-20")).replaceAll("<!-- -->", "");
  assert.match(crossYear, /Holiday data is partial for Sri Lanka in 2028\./);
  assert.match(crossYear, /A working-day estimate requires holiday coverage for both countries/);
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
  assert.match(await page("/countries/pk/2030/calendar.ics"), /DTSTART;VALUE=DATE:20300814/);
  assert.equal((await request(`/countries/pk/${await firstYearPastHorizon()}/calendar.ics`)).status, 404);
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
  const empty = (await page("/countries/ua/2028")).replaceAll("<!-- -->", "");
  assert.match(empty, /Nationwide public holiday data is unavailable for 2028/);
  assert.match(empty, /<meta name="robots" content="noindex, follow"/);
  assert.doesNotMatch(empty, /Download calendar \(\.ics\)/);
  assert.match(empty, /zakon\.rada\.gov\.ua/);
  const download = await request("/countries/ua/2028/calendar.ics");
  assert.equal(download.status, 404);
  assert.match(await download.text(), /Holiday data is unavailable/);
  assert.match(await page("/countries/lk/2027"), /Download calendar \(\.ics\)/);
  assert.match(await page("/countries/lk/2028"), /Partial holiday data/);
  assert.match(await page("/countries/lk/2028/calendar.ics"), /DESCRIPTION:This calendar contains recurring fixed dates/);
});

test("new pages are discoverable and country directory URLs still work", async () => {
  const sitemap = await page("/sitemap.xml");
  for (const pathname of ["/compare", "/planner", "/saved", "/regional", "/markets", "/countries/pk/2026"]) assert.ok(sitemap.includes(`${pathname}</loc>`));
  const sitemapOrigin = /<loc>(https?:\/\/[^/]+)\/<\/loc>/.exec(sitemap)?.[1];
  assert.ok(sitemapOrigin);
  assert.ok((await page("/robots.txt")).includes(`Sitemap: ${sitemapOrigin}/sitemap.xml`));
  assert.ok(sitemap.includes("/countries/lk/2027</loc>"));
  assert.ok(sitemap.includes("/countries/lk/2028</loc>"));
  assert.ok(!sitemap.includes("/countries/ua/2028</loc>"));
  const directory = await page("/countries?year=2027");
  assert.match(directory, /id="calendar-year"/);
  assert.match(directory, /rel="canonical" href="https?:\/\/[^"]+\/countries"/);
});

test("text exports include planning tools and the new calendar data", async () => {
  const index = await page("/llms.txt");
  for (const pathname of ["/compare", "/planner", "/saved", "/regional", "/markets", "/api/v1/calendars", "/api/v1/changes", "/api/v1/feeds/region%3AVIC"]) assert.ok(index.includes(pathname + ")"));
  assert.match(index, /^# Holiday Atlas\n\n> Holiday Atlas/);
  assert.match(index, /\/wiki\/API-and-feeds/);
  const full = await page("/llms-full.txt");
  const catalog = await (await request("/api/v1/calendars")).json();
  for (const text of [index, full]) {
    assert.ok(text.includes(`Current calendar data release is ${catalog.release}.`));
    assert.ok(text.includes(`${catalog.firstDate} through ${catalog.lastDate}`));
  }
  assert.match(full, /\/planner\)/);
  assert.match(full, /\/saved\)/);
  assert.match(full, /\/api\/v1\/events\?calendar=market%3AXNAS/);
  assert.match(full, /\/api\/v1\/feeds\/region%3AVIC/);
  const snapshot2028 = await (await request("/holidays/2028.json")).json();
  const covered = new Set(Object.values(snapshot2028).flatMap((dates) => Object.keys(dates)));
  assert.ok(full.includes(`2028 — ${covered.size} countries and territories with entries`));
  assert.match(full, /\/countries\/pk\/2026\/calendar\.ics/);
  assert.match(full, /\/countries\/lk\/2028\n\nPartial holiday data \(estimated\)\./);
  assert.match(full, /\/countries\/lk\/2028\/calendar\.ics/);
  assert.match(full, /\/countries\/ua\/2028\n\nNationwide public holiday data is unavailable for this year\./);
  assert.match(full, /Melbourne Cup Day \(Public holiday, Confirmed\)/);
  assert.match(full, /Early close, Confirmed/);
  assert.match(full, /Early close, Estimated\) — https:\/\/github\.com\/vacanza\/holidays/);
});

test("the versioned API provides calendar, range, CSV, and release history responses", async () => {
  const catalog = await (await request("/api/v1/calendars")).json();
  assert.ok(catalog.calendars.some(({ id }) => id === "market:XNAS"));
  assert.ok(catalog.calendars.some(({ id }) => id === "country:LK"));
  for (const [code, weekend] of [["BD", [5, 6]], ["IR", [5]], ["IN", [0]], ["MX", [0, 6]]]) {
    assert.deepEqual(catalog.calendars.find(({ id }) => id === `country:${code}`).weekend, weekend);
  }
  const selection = "start=2026-12-24&end=2026-12-25&calendar=market%3AXNAS&calendar=region%3AVIC";
  const response = await request(`/api/v1/events?${selection}`);
  assert.equal(response.status, 200);
  const data = await response.json();
  assert.equal(data.release, catalog.release);
  assert.ok(data.events.some(({ calendar, kind, closeTime, status }) => calendar === "market:XNAS" && kind === "early" && closeTime === "13:00" && status === "confirmed"));
  const csv = await request(`/api/v1/events?${selection}&format=csv`);
  assert.match(csv.headers.get("content-type"), /text\/csv/);
  assert.match(await csv.text(), /"market:XNAS","2026-12-24","early".*"13:00"/);
  const gap = await (await request("/api/v1/events?start=2028-02-04&end=2028-02-04&calendar=country%3ALK&calendar=country%3AUA")).json();
  assert.deepEqual(gap.coverage, [{ calendar: "country:LK", unavailableYears: [], partialYears: [2028] }, { calendar: "country:UA", unavailableYears: [2028] }]);
  assert.deepEqual(gap.events.map(({ name, status }) => ({ name, status })), [{ name: "Independence Day", status: "estimated" }]);
  assert.equal((await request("/api/v1/events?start=2026-01-01&end=2028-01-01&calendar=country%3APK")).status, 400);
  assert.equal((await request("/api/v1/events?start=2026-01-01&end=2026-01-01&calendar=unknown")).status, 400);
  const changes = await (await request("/api/v1/changes?calendar=market%3AXNAS&since=2026-12-06")).json();
  assert.ok(changes.releases.flatMap(({ changes }) => changes).some(({ after, date }) => date === "2026-12-24" && after[0].status === "confirmed"));
  assert.ok(changes.releases.every(({ changes }) => changes.every(({ calendar }) => calendar === "market:XNAS")));
  assert.equal((await request("/api/v1/changes?since=unknown")).status, 400);
});

test("subscription feeds keep all-day holidays, use UTC for early closes, and support revalidation", async () => {
  const path = "/api/v1/feeds/market%3AXNAS";
  const feed = await request(path);
  assert.equal(feed.status, 200);
  assert.match(feed.headers.get("content-type"), /text\/calendar/);
  assert.match(await feed.text(), /DTSTART:20261224T180000Z\r\nSUMMARY:Christmas Eve \(markets close at 1:00pm\)/);
  const cached = await fetch(new URL(path, base), { headers: { "If-None-Match": feed.headers.get("etag") } });
  assert.equal(cached.status, 304);
  const country = await page("/api/v1/feeds/country%3APK");
  assert.match(country, /DTSTART;VALUE=DATE:20260814/);
  const partial = await page("/api/v1/feeds/country%3ALK");
  assert.match(partial, /DTSTART;VALUE=DATE:20280204\r\nDTEND;VALUE=DATE:20280205\r\nSUMMARY:Independence Day\r\nDESCRIPTION:Public holiday \(estimated\)/);
  assert.equal((await request("/api/v1/feeds/country%3ABV")).status, 404);
});

function planQuery(day, selections) {
  const query = new URLSearchParams({ start: day, end: day });
  for (const [index, { id, zone, open, close, weekend = [0, 6] }] of selections.entries()) {
    query.append("calendar", id);
    query.append("zone", zone);
    query.append("open", open);
    query.append("close", close);
    for (const weekday of weekend) query.append(`weekend-${index}`, weekday);
  }
  return `/planner?${query}`;
}

test("the working-hour planner applies market early closes, daylight saving, and coverage gaps", async () => {
  const nasdaq = { id: "market:XNAS", zone: "America/New_York", open: "09:30", close: "16:00" };
  const nyse = { ...nasdaq, id: "market:XNYS" };
  const london = { id: "market:XLON", zone: "Europe/London", open: "08:00", close: "16:30" };
  const sriLanka = { id: "country:LK", zone: "Asia/Colombo", open: "09:00", close: "17:00" };
  const early = calendarRow(await page(planQuery("2026-12-24", [nasdaq, nyse])), "2026-12-24");
  assert.match(early, /<td>14:30–18:00<\/td>/);
  const summer = calendarRow(await page(planQuery("2026-07-06", [nyse, london])), "2026-07-06");
  assert.match(summer, /<td>13:30–15:30<\/td>/);
  const missing = calendarRow(await page(planQuery("2028-01-04", [nyse, sriLanka])), "2028-01-04");
  assert.match(missing, /<td>Unavailable<\/td>/);
  assert.match(missing, /Holiday coverage is partial/);
  assert.match(await page(planQuery("2026-07-06", [{ ...london, zone: "UTC" }])), /role="alert"/);
});
