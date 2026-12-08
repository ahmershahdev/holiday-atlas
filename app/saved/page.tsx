import { calendarOptions, calendarsWithFeeds, findCalendar } from "../lib/calendar-catalog";
import { pageMetadata } from "../lib/seo";
import SavedCalendars from "./saved-calendars";

export const metadata = pageMetadata("Saved calendars | Holiday Atlas", "Follow calendars, subscribe to iCalendar feeds, and check published date changes.", "/saved");

export default async function SavedPage({ searchParams }: { searchParams: Promise<{ calendar?: string | string[] }> }) {
  const [query, feeds] = await Promise.all([searchParams, calendarsWithFeeds()]);
  const selected = typeof query.calendar === "string" ? findCalendar(query.calendar)?.id ?? "" : "";
  const withFeeds = new Set(feeds.map(({ id }) => id));
  return (
    <main id="main-content" className="internal-page">
      <header className="page-intro">
        <h1>Saved calendars</h1>
        <p>Follow calendars in this browser, subscribe in your calendar app, and see published changes.</p>
      </header>
      <SavedCalendars key={selected} initialSelected={selected}
        calendars={calendarOptions.map(({ id, name, type }) => ({ id, name, type, hasFeed: withFeeds.has(id) }))} />
    </main>
  );
}
