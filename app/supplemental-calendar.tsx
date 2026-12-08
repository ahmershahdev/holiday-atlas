import { years } from "./lib/calendars";
import Link from "next/link";
import { todayInRange } from "./lib/dates";
import { markets, regions, supplementalEntries } from "./lib/supplemental";

export type CalendarQuery = { calendar?: string | string[]; year?: string | string[] };
const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });
const fairWork = "https://www.fairwork.gov.au/employment-conditions/public-holidays";

export default function SupplementalCalendar({ query, exchange }: { query: CalendarQuery; exchange?: boolean }) {
  const options = exchange ? markets : regions;
  const calendar = options.find((item) => item.code === query.calendar) ?? (exchange ? markets[0] : regions[1]);
  const year = years.find((item) => String(item) === query.year)?.toString() ?? todayInRange().slice(0, 4);
  const entries = supplementalEntries(calendar.code, year);
  const market = markets.find((item) => item.code === calendar.code);
  return (
    <main id="main-content" className="internal-page">
      <header className="page-intro">
        <h1>{exchange ? "Exchange calendars" : "Australian regional holidays"}</h1>
        <p>{exchange ? "Browse full closures and early closes for three stock exchanges." : "Browse statewide and territory-wide holidays across Australia."}</p>
      </header>
      <form className="planner-form" action={exchange ? "/markets" : "/regional"}>
        <label>{exchange ? "Exchange" : "State or territory"}
          <select name="calendar" defaultValue={calendar.code}>
            {options.map(({ code, name }) => <option key={code} value={code}>{name}</option>)}
          </select>
        </label>
        <label>Calendar year
          <select name="year" defaultValue={year}>{years.map((option) => <option key={option}>{option}</option>)}</select>
        </label>
        <button type="submit" className="primary-action">Show calendar</button>
      </form>
      <h2 className="planner-title">{calendar.name} · {year}</h2>
      <p className="comparison-source">
        {market ? `Early-close times use ${market.timeZone}. ` : "Dates cover full-day statewide and territory-wide holidays. Local exceptions may apply. "}
        Confirmed dates match a published schedule. Estimated dates are calculated from calendar rules.
      </p>
      <p className="comparison-source">
        <a className="inline-source" href={market?.source ?? fairWork}>{market ? "Exchange schedule" : "Fair Work Ombudsman calendars"}</a>
      </p>
      <Link className="text-action" href={`/saved?calendar=${exchange ? "market" : "region"}%3A${calendar.code}`}>Follow calendar</Link>
      {entries.length ? (
        <div className="planner-table-wrap">
          <table className="planner-table">
            <caption className="sr-only">{calendar.name} calendar for {year}</caption>
            <thead><tr><th scope="col">Date</th><th scope="col">{exchange ? "Session" : "Public holiday"}</th><th scope="col">Status and source</th></tr></thead>
            <tbody>
              {entries.map(({ date, name, kind, confirmed, source }) => (
                <tr key={`${date}:${kind}:${name}`}>
                  <th scope="row"><time dateTime={date}>{dateFormat.format(new Date(date))}</time></th>
                  <td>{name}{exchange && <small>{kind === "early" ? "Early close" : "Full closure"}</small>}</td>
                  <td>
                    <span className={`date-status${confirmed ? " is-confirmed" : ""}`}>{confirmed ? "Confirmed" : "Estimated"}</span>
                    <small><a className="inline-source" href={source}>{confirmed ? "Published source" : "Python Holidays"}</a></small>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <p className="results-empty">No dates are available for this calendar and year.</p>}
    </main>
  );
}
