import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { calendarPath } from "../../../lib/calendar-path";
import { allCalendarParams, calendarParams, getHolidays, years } from "../../../lib/calendars";
import { countryCoverageReference, isPartialCountryYear } from "../../../lib/nationwide-coverage";
import { siteUrl } from "../../../lib/site";
import { breadcrumbList, pageMetadata } from "../../../lib/seo";
import JsonLd from "../../../json-ld";

type Props = { params: Promise<{ code: string; year: string }> };

export const revalidate = 86400;
export const dynamicParams = false;
export const generateStaticParams = allCalendarParams;

const dateFormat = new Intl.DateTimeFormat("en", { month: "long", day: "numeric", weekday: "short", timeZone: "UTC" });

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { code, year } = await params;
  const item = calendarParams(code, year);
  if (!item) return {};
  const hasHolidays = (await getHolidays(item.country.code, item.year)).length > 0;
  const partial = isPartialCountryYear(item.country.code, item.year);
  const description = partial ? `Browse a partial calendar of estimated public holidays in ${item.country.name} for ${year}.`
    : `Browse the ${year} calendar of nationwide public holidays in ${item.country.name}.`;

  return {
    ...pageMetadata(
      `${item.country.name} Public Holidays ${year} | Holiday Atlas`,
      hasHolidays ? description
        : `Nationwide public holiday data is unavailable for ${item.country.name} in ${year}.`,
      calendarPath(code, year),
    ),
    ...(!hasHolidays && { robots: { index: false, follow: true } }),
  };
}

export default async function CountryCalendar({ params }: Props) {
  const { code, year } = await params;
  const item = calendarParams(code, year);
  if (!item) notFound();
  const { country } = item;
  const holidays = await getHolidays(country.code, item.year);
  const partial = isPartialCountryYear(country.code, item.year);
  const reference = countryCoverageReference(country.code);
  const pathname = calendarPath(code, year);
  const url = new URL(pathname, siteUrl).href;
  const pageName = `${country.name} public holidays ${year}`;
  const graph = [
    breadcrumbList([
      { name: "Home", path: "/" },
      { name: "Country index", path: "/countries" },
      { name: pageName, path: pathname },
    ]),
    ...(partial ? [] : holidays).map(({ date, name }, index) => ({
      "@type": "Event",
      "@id": `${url}#holiday-${index + 1}`,
      name,
      startDate: date,
      location: { "@type": "Country", name: country.name },
    })),
  ];

  return (
    <main id="main-content" className="internal-page">
      <JsonLd graph={graph} />
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link><span aria-hidden="true">/</span>
        <Link className="breadcrumb" href="/countries">Country index</Link><span aria-hidden="true">/</span>
        <span aria-current="page">{country.name} {year}</span>
      </nav>
      <header className="page-intro">
        <span className={`page-flag fi fi-${code}`} aria-hidden="true" />
        <h1>{pageName}</h1>
      </header>
      <nav className="year-tabs" aria-label="Calendar year">
        {years.map((option) => (
          <Link key={option} href={calendarPath(code, option)} aria-current={option === item.year ? "page" : undefined}>{option}</Link>
        ))}
      </nav>
      <div className="calendar-actions">
        {holidays.length > 0 && <a className="text-action" href={`${pathname}/calendar.ics`}>Download calendar (.ics)</a>}
        <Link className="text-action" href={`/saved?calendar=country%3A${country.code}`}>Follow calendar</Link>
        {code === "au" && <Link className="text-action" href={`/regional?year=${year}`}>Australian state and territory holidays</Link>}
      </div>
      {partial && <p className="results-empty">Partial holiday data. {reference.note} <a className="inline-source" href={reference.source}>Official reference</a></p>}
      {holidays.length > 0 ? (
          <ul className="annual-holidays" aria-label={`${year} public holidays`}>
            {holidays.map(({ date, name }, index) => (
              <li key={`${date}:${name}`} id={`holiday-${index + 1}`}>
                <time dateTime={date}>{dateFormat.format(new Date(date))}</time>
                <span>{name}</span>
              </li>
            ))}
          </ul>
      ) : <p className="results-empty">Nationwide public holiday data is unavailable for {year}. {reference ? <>{reference.note} <a className="inline-source" href={reference.source}>Official reference</a></> : "Try another year or check an official calendar."}</p>}
    </main>
  );
}
