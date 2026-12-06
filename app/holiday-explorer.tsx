"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import index from "./holiday-index.json";
import { calendarPath } from "./lib/calendar-path";

const Globe = dynamic(() => import("./globe"), {
  ssr: false,
  loading: () => <p className="globe-fallback">Loading globe…</p>,
});

type Calendar = Record<string, Record<string, string[]>>;
type LoadResult = { year: string; calendar: Calendar | null };
const countryNumbers: Record<string, string> = index.countries;
const countryNames = new Intl.DisplayNames(["en"], { type: "region" });
const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "long", timeZone: "UTC" });
const minDate = `${index.years[0]}-01-01`;
const maxDate = `${index.years.at(-1)}-12-31`;

function localToday() {
  const now = new Date();
  const date = new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
  return date < minDate ? minDate : date > maxDate ? maxDate : date;
}

export default function HolidayExplorer() {
  const [date, setDate] = useState("");
  const [result, setResult] = useState<LoadResult>();
  const [attempt, setAttempt] = useState(0);
  const [showGlobe, setShowGlobe] = useState(false);
  const year = date.slice(0, 4);

  useEffect(() => {
    setDate(localToday());
  }, []);

  useEffect(() => {
    if (!year) return;
    const controller = new AbortController();

    async function loadCalendar() {
      try {
        const response = await fetch(`/holidays/${year}.json`, { signal: controller.signal });
        if (!response.ok) throw new Error("Holiday calendar unavailable");
        const calendar: Calendar = await response.json();
        if (!controller.signal.aborted) setResult({ year, calendar });
      } catch {
        if (!controller.signal.aborted) setResult({ year, calendar: null });
      }
    }

    void loadCalendar();
    return () => controller.abort();
  }, [attempt, year]);

  const current = result?.year === year ? result : undefined;
  const holidays = current?.calendar?.[date];
  const entries = useMemo(() => Object.entries(holidays ?? {})
    .map(([code, names]) => ({ code, country: countryNames.of(code) ?? code, names }))
    .sort((a, b) => a.country.localeCompare(b.country, "en")), [holidays]);
  const highlighted = useMemo(() => new Set(entries.map(({ code }) => countryNumbers[code])), [entries]);

  function stepDate(days: number) {
    const next = new Date(date + "T00:00:00Z");
    next.setUTCDate(next.getUTCDate() + days);
    exploreDate(next.toISOString().slice(0, 10));
  }

  function exploreDate(value: string) {
    setDate(value);
    setShowGlobe(true);
  }

  return (
    <>
        <div className="explorer">
          <section className="globe-intro" aria-labelledby="globe-title">
            <h1 id="globe-title">The world takes <em>a day off.</em></h1>
            <p>Explore public holidays around the world. Pick a date to see where they’re observed.</p>
            <div className="date-label">
              <label htmlFor="holiday-date">Explore a date</label>
              <button className="today" type="button" onClick={() => exploreDate(localToday())}>Today</button>
            </div>
            <div className="date-controls">
              <button type="button" aria-label="Previous day" disabled={!date || date <= minDate} onClick={() => stepDate(-1)}>←</button>
              <input
                id="holiday-date"
                type="date"
                value={date}
                min={minDate}
                max={maxDate}
                onChange={(event) => {
                  const value = event.target.value;
                  if (value >= minDate && value <= maxDate) exploreDate(value);
                }}
              />
              <button type="button" aria-label="Next day" disabled={!date || date >= maxDate} onClick={() => stepDate(1)}>→</button>
            </div>
            <p role="status" className="result-summary">
              {!current ? "Loading public holidays…" : !current.calendar ? "The holiday calendar could not load." :
                entries.length === 0 ? "No public holidays in the dataset for this date." :
                `${entries.length} ${entries.length === 1 ? "country or territory" : "countries and territories"} with public holidays`}
            </p>
            {current?.calendar === null && <button className="today retry" type="button" onClick={() => {
              setResult(undefined);
              setAttempt((previous) => previous + 1);
            }}>Try again</button>}
          </section>
          <section className="globe-panel" aria-label="Interactive holiday globe">
            <div className="globe-stage" onWheelCapture={(event) => event.stopPropagation()}>
              {showGlobe ? <Globe highlighted={highlighted} /> : (
                <button className="globe-preview-button" type="button" onClick={() => setShowGlobe(true)} aria-label="Rotate globe">
                  <Image
                    className="earth-preview"
                    src="/earth-preview.webp"
                    alt=""
                    width={768}
                    height={768}
                    preload
                    unoptimized
                  />
                </button>
              )}
            </div>
            <div className="globe-caption">
              {showGlobe ? (
                <>
                  <span className="legend"><span aria-hidden="true" />Public holiday</span>
                  <span>Drag to rotate · Pinch or use + / − to zoom</span>
                </>
              ) : (
                <button className="globe-launch" type="button" onClick={() => setShowGlobe(true)}>
                  Rotate globe <span aria-hidden="true">↗</span>
                </button>
              )}
            </div>
          </section>
        </div>

        <section id="results" className="results" aria-labelledby="results-title" tabIndex={-1}>
          <div className="results-heading">
            {date && <p>Public holidays</p>}
            <h2 id="results-title">{date ? dateFormat.format(new Date(date)) : "Public holidays"}</h2>
          </div>
          {entries.length > 0 ? (
            <ul className="holiday-list" aria-label="Countries and territories with public holidays">
              {entries.map(({ code, country, names }) => (
                <li key={code}>
                  <span className={`country-flag fi fi-${code.toLowerCase()}`} aria-hidden="true" />
                  <div>
                    <h3><Link href={calendarPath(code, year)} prefetch={false}>{country}</Link></h3>
                    {names.map((name) => <p key={name}>{name}</p>)}
                  </div>
                </li>
              ))}
            </ul>
          ) : <p className="results-empty">{!current ? "Loading holidays…" : current.calendar ? "No recorded public holidays on this date." : "Select a date or retry the calendar above."}</p>}
        </section>
    </>
  );
}
