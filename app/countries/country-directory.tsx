"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { calendarPath } from "../lib/calendar-path";
import { isPartialCountryYear } from "../lib/nationwide-coverage";

export default function CountryDirectory({ countries, years, defaultYear, unavailableByYear }: {
  countries: { code: string; name: string }[];
  years: number[];
  defaultYear: number;
  unavailableByYear: Record<number, string[]>;
}) {
  const [query, setQuery] = useState("");
  const [year, setYear] = useState(defaultYear);
  useEffect(() => {
    function restoreYear() {
      const requested = new URLSearchParams(window.location.search).get("year");
      setYear(years.find((option) => String(option) === requested) ?? defaultYear);
    }

    restoreYear();
    window.addEventListener("popstate", restoreYear);
    return () => window.removeEventListener("popstate", restoreYear);
  }, [defaultYear, years]);

  function selectYear(value: string) {
    const selected = years.find((option) => String(option) === value);
    if (selected === undefined) return;
    const url = new URL(window.location.href);
    url.searchParams.set("year", value);
    window.history.replaceState(null, "", url);
    setYear(selected);
  }

  const normalizedQuery = query.trim().toLocaleLowerCase("en");
  const unavailable = new Set(unavailableByYear[year]);
  const matches = countries.filter(({ name, code }) =>
    name.toLocaleLowerCase("en").includes(normalizedQuery) || code.toLowerCase() === normalizedQuery
  );

  return (
    <>
      <div className="directory-filters">
        <label>Country or territory
          <input type="search" value={query} placeholder="Search countries" onChange={(event) => setQuery(event.target.value)} />
        </label>
        <label>Calendar year
          <select id="calendar-year" value={year} onChange={(event) => selectYear(event.target.value)}>
            {years.map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
        </label>
      </div>
      {matches.length > 0 ? (
        <ul className="country-directory">
          {matches.map(({ code, name }) => (
            <li key={code}>
              <Link href={calendarPath(code, year)} prefetch={false}>
                <span className={`country-flag fi fi-${code.toLowerCase()}`} aria-hidden="true" />
                <span>
                  {name}
                  {unavailable.has(code) && <small>Holiday data unavailable</small>}
                  {isPartialCountryYear(code, year) && <small>Partial holiday data</small>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : <p role="status">No matching countries or territories.</p>}
    </>
  );
}
