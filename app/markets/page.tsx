import SupplementalCalendar, { type CalendarQuery } from "../supplemental-calendar";
import { pageMetadata } from "../lib/seo";

export const metadata = pageMetadata("Exchange calendars | Holiday Atlas", "Browse stock exchange closures and early closes for NYSE, Nasdaq and the London Stock Exchange.", "/markets");

export default async function Markets({ searchParams }: { searchParams: Promise<CalendarQuery> }) {
  return <SupplementalCalendar query={await searchParams} exchange />;
}
