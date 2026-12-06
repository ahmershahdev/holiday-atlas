import Link from "next/link";
import JsonLd from "../json-ld";
import { countries, years } from "../lib/calendars";
import { breadcrumbList, pageMetadata } from "../lib/seo";
import CountryDirectory from "./country-directory";

export const revalidate = 86400;

export const metadata = pageMetadata(
  "Country index | Holiday Atlas",
  "Find nationwide public-holiday calendars by country, territory and year.",
  "/countries",
);

export default function Countries() {
  const currentYear = new Date().getUTCFullYear();
  const defaultYear = years.reduce((closest, year) =>
    Math.abs(year - currentYear) < Math.abs(closest - currentYear) ? year : closest
  );
  return (
    <main id="main-content" className="internal-page">
      <JsonLd graph={[breadcrumbList([{ name: "Home", path: "/" }, { name: "Country index", path: "/countries" }])]} />
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link><span aria-hidden="true">/</span><span aria-current="page">Country index</span>
      </nav>
      <header className="page-intro">
        <h1>Country index</h1>
        <p>Find public holiday calendars for countries and territories.</p>
      </header>
      <CountryDirectory countries={countries} years={years} defaultYear={defaultYear} />
    </main>
  );
}
