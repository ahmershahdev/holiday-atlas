"use client";

import Link from "next/link";
import { useState } from "react";
import { calendarPath } from "../lib/calendar-path";

export default function CountryDirectory({ countries, years }: {
  countries: { code: string; name: string }[];
  years: number[];
}) {
  const [query, setQuery] = useState("");
  const [year, setYear] = useState(years[0]);
  const normalizedQuery = query.trim().toLocaleLowerCase("en");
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
          <select value={year} onChange={(event) => setYear(Number(event.target.value))}>
            {years.map((option) => <option key={option}>{option}</option>)}
          </select>
        </label>
      </div>
      {matches.length > 0 ? (
        <ul className="country-directory">
          {matches.map(({ code, name }) => (
            <li key={code}>
              <Link href={calendarPath(code, year)} prefetch={false}>
                <span className={`country-flag fi fi-${code.toLowerCase()}`} aria-hidden="true" />
                {name}
              </Link>
            </li>
          ))}
        </ul>
      ) : <p role="status">No matching countries or territories.</p>}
    </>
  );
}
