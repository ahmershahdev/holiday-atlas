import { calendarOptions, findCalendar } from "../lib/calendar-catalog";
import { addDays, firstDate, isAtlasDate, lastDate, todayInRange } from "../lib/dates";
import { pageMetadata } from "../lib/seo";
import { planDateRange, plannerLimit, plannerSelection, planWorkingWindows } from "../lib/working-planner";
import PlannerForm, { type PlannerRow } from "./planner-form";

export const metadata = pageMetadata("Working-hour planner | Holiday Atlas", "Find shared working hours across country, regional, and exchange calendars.", "/planner");

type Query = Record<string, string | string[] | undefined>;
const list = (value: Query[string]) => Array.isArray(value) ? value : value === undefined ? [] : [value];
const timeZones = ["UTC", ...Intl.supportedValuesOf("timeZone")];
const timeFormat = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "UTC", hourCycle: "h23" });
const dateFormat = new Intl.DateTimeFormat("en", { weekday: "short", month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const windowLabel = ({ opens, closes }: { opens: number; closes: number }) => (
  `${timeFormat.format(opens)}–${closes % 86400000 === 0 ? "24:00" : timeFormat.format(closes)}`
);

export default async function Planner({ searchParams }: { searchParams: Promise<Query> }) {
  const query = await searchParams;
  const ids = list(query.calendar);
  const start = isAtlasDate(query.start) ? query.start : todayInRange();
  const suggestedEnd = addDays(start, 6);
  const end = isAtlasDate(query.end) ? query.end : suggestedEnd <= lastDate ? suggestedEnd : lastDate;
  const zones = list(query.zone);
  const opens = list(query.open);
  const closes = list(query.close);
  const picks = ids.slice(0, plannerLimit).map((id, index) => plannerSelection(id, zones[index], opens[index], closes[index], list(query[`weekend-${index}`])));
  const selections = picks.filter((pick) => pick !== undefined);
  const submitted = ids.length > 0;
  const valid = planDateRange(query.start, query.end) && ids.length >= 1 && ids.length <= plannerLimit && ids.length === new Set(ids).size && selections.length === ids.length;
  const defaults = ["country:PK", "country:GB", "market:XLON"].flatMap((id): PlannerRow[] => {
    const rules = findCalendar(id)?.rules;
    return rules ? [{ id, ...rules }] : [];
  });
  const initial = ids.slice(0, plannerLimit).flatMap((id, index): PlannerRow[] => {
    const calendar = findCalendar(id);
    if (!calendar) return [];
    const rules = picks[index]?.rules;
    return [rules ? { id, ...rules } : {
      id, zone: zones[index] ?? calendar.rules?.zone ?? "", open: opens[index] ?? "09:00", close: closes[index] ?? "17:00",
      weekend: list(query[`weekend-${index}`]).filter((day) => /^[0-6]$/.test(day)).map(Number),
    }];
  });
  const result = valid ? await planWorkingWindows(selections, start, end) : undefined;

  return (
    <main id="main-content" className="internal-page">
      <header className="page-intro">
        <h1>Working-hour planner</h1>
        <p>Find shared working hours across up to eight calendars over 30 days. Check each calendar’s default weekends, then set the local time zone and hours. Results use UTC.</p>
      </header>
      <PlannerForm calendars={calendarOptions} timeZones={timeZones} initial={initial.length ? initial : defaults} start={start} end={end} firstDate={firstDate} lastDate={lastDate} limit={plannerLimit} />
      {submitted && !valid && <p className="results-empty" role="alert">Choose a valid date range and a time zone for each unique calendar. Closing times must be later than opening times.</p>}
      {result && (
        <section aria-labelledby="planner-results">
          <h2 id="planner-results" className="planner-title">Working windows in UTC</h2>
          <div className="calendar-tool-table" tabIndex={0} role="region" aria-label="Daily working windows">
            <table className="planner-table">
              <thead><tr><th scope="col">Date</th><th scope="col">Shared hours</th>{selections.map(({ calendar }) => <th scope="col" key={calendar.id}>{calendar.name}</th>)}</tr></thead>
              <tbody>{result.map(({ date, shared, unavailable, byCalendar }) => (
                <tr key={date} className={shared.length ? "shared-holiday" : undefined}>
                  <th scope="row"><time dateTime={date}>{dateFormat.format(new Date(date))}</time></th>
                  <td>{unavailable ? "Unavailable" : shared.length ? shared.map(windowLabel).join(", ") : "No overlap"}</td>
                  {byCalendar.map(({ windows, notes, unavailable }, index) => (
                    <td key={selections[index].calendar.id}>
                      {unavailable ? "Unavailable" : windows.length ? windows.map(windowLabel).join(", ") : "Closed"}
                      {notes.map((note) => <small key={note}>{note}</small>)}
                    </td>
                  ))}
                </tr>
              ))}</tbody>
            </table>
          </div>
        </section>
      )}
    </main>
  );
}
