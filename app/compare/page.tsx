import { compareCalendars } from "../lib/comparison";
import Link from "next/link";
import { countries, findCountry } from "../lib/calendars";
import { firstDate, isAtlasDate, lastDate, todayInRange } from "../lib/dates";
import { pageMetadata } from "../lib/seo";

export const metadata = pageMetadata(
  "Compare public holidays | Holiday Atlas",
  "Compare public holidays and find a shared working day across two country calendars.",
  "/compare",
);

const labelDate = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });
const formatDate = (date: string) => labelDate.format(new Date(date));

type Query = { first?: string | string[]; second?: string | string[]; start?: string | string[] };

export default async function Compare({ searchParams }: { searchParams: Promise<Query> }) {
  const query = await searchParams;
  const first = findCountry(typeof query.first === "string" ? query.first : "") ?? findCountry("pk")!;
  const second = findCountry(typeof query.second === "string" ? query.second : "") ?? findCountry("sa")!;
  const start = isAtlasDate(query.start) ? query.start : todayInRange();
  const comparison = first.code !== second.code ? await compareCalendars(first.code, second.code, start) : undefined;

  return (
    <main id="main-content" className="internal-page">
      <header className="page-intro">
        <h1>Compare calendars</h1>
        <p>See public holidays side by side and find a shared working day in the next 30 days.</p>
        <p><Link className="inline-source" href={`/planner?start=${start}&end=${start}`}>Find shared hours across more calendars</Link></p>
      </header>
      <form className="planner-form" action="/compare">
        <label>First country
          <select name="first" defaultValue={first.code.toLowerCase()}>
            {countries.map(({ code, name }) => <option key={code} value={code.toLowerCase()}>{name}</option>)}
          </select>
        </label>
        <label>Second country
          <select name="second" defaultValue={second.code.toLowerCase()}>
            {countries.map(({ code, name }) => <option key={code} value={code.toLowerCase()}>{name}</option>)}
          </select>
        </label>
        <label>Start date
          <input name="start" type="date" defaultValue={start} min={firstDate} max={lastDate} required />
        </label>
        <button className="primary-action" type="submit">Compare</button>
      </form>
      {!comparison ? <p role="status">Choose two different countries to compare.</p> : (
        <>
          <section className="comparison-summary" aria-labelledby="working-day-title">
            <h2 id="working-day-title">First shared working day</h2>
            {comparison.shared ? <p><time dateTime={comparison.shared}>{formatDate(comparison.shared)}</time></p> :
              <p>{comparison.source ? "No shared working day in this date range." : "A working-day estimate requires holiday coverage for both countries."}</p>}
            {comparison.source === "HolidayOps" && <p className="comparison-source">Working days provided by HolidayOps.</p>}
            {comparison.source === "estimate" && <p className="comparison-source">Estimated from bundled nationwide holidays and default weekends based on Unicode CLDR. Local and employer schedules can vary.</p>}
          </section>
          <h2 className="planner-title">Public holidays</h2>
          <p className="comparison-source">{formatDate(start)} – {formatDate(comparison.end)}</p>
          {comparison.unavailable.map(({ code, years }) => (
            <p className="comparison-source" key={code}>
              Holiday data is unavailable for {code === first.code ? first.name : second.name} in {years.join(", ")}.
            </p>
          ))}
          {comparison.partial.map(({ code, years }) => (
            <p className="comparison-source" key={code}>
              Holiday data is partial for {code === first.code ? first.name : second.name} in {years.join(", ")}. The listed dates are estimates.
            </p>
          ))}
          {comparison.holidays.length ? (
            <div className="planner-table-wrap">
              <table className="planner-table">
                <caption className="sr-only">Holiday comparison for {first.name} and {second.name}</caption>
                <thead><tr><th scope="col">Date</th><th scope="col">{first.name}</th><th scope="col">{second.name}</th></tr></thead>
                <tbody>
                  {comparison.holidays.map(({ date, first, second }) => (
                    <tr key={date} className={first.length && second.length ? "shared-holiday" : undefined}>
                      <th scope="row"><time dateTime={date}>{formatDate(date)}</time>{first.length > 0 && second.length > 0 && <small>Both observe a holiday</small>}</th>
                      <td>{first.join(" · ") || "—"}</td><td>{second.join(" · ") || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="results-empty">The available calendars have no recorded public holidays in this date range.</p>}
        </>
      )}
    </main>
  );
}
