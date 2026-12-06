import SupplementalCalendar, { type CalendarQuery } from "../supplemental-calendar";
import { pageMetadata } from "../lib/seo";

export const metadata = pageMetadata("Australian regional holidays | Holiday Atlas", "Browse public holidays by Australian state or territory.", "/regional");

export default async function Regional({ searchParams }: { searchParams: Promise<CalendarQuery> }) {
  return <SupplementalCalendar query={await searchParams} />;
}
