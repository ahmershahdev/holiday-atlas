"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import index from "./holiday-index.json";
import { calendarPath } from "./lib/calendar-path";
import { addDays, firstDate, isAtlasDate, lastDate, todayInRange } from "./lib/dates";
import { isPartialCountryYear } from "./lib/nationwide-coverage";

const Globe = dynamic(() => import("./globe"), {
  ssr: false,
  loading: () => <p className="globe-fallback">Loading globe…</p>,
});

type LoadResult = { date: string; holidays: Record<string, string[]> | null };
const countryNumbers: Record<string, string> = index.countries;
const countryNames = new Intl.DisplayNames(["en"], { type: "region" });
const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "long", timeZone: "UTC" });

export default function HolidayExplorer({ initialDate, initialHolidays }: {
  initialDate: string;
  initialHolidays: Record<string, string[]>;
}) {
  const [date, setDate] = useState(initialDate);
  const [result, setResult] = useState<LoadResult>();
  const [attempt, setAttempt] = useState(0);
  const [showGlobe, setShowGlobe] = useState(false);
  const [focus, setFocus] = useState<{ id: string; country: string }>();
  const [copyStatus, setCopyStatus] = useState("");
  const globePanel = useRef<HTMLElement>(null);
  const year = date.slice(0, 4);

  useEffect(() => {
    function restoreDate() {
      const requested = new URLSearchParams(window.location.search).get("date");
      setDate(isAtlasDate(requested) ? requested : todayInRange(true));
      setCopyStatus("");
    }
    restoreDate();
    window.addEventListener("popstate", restoreDate);
    return () => window.removeEventListener("popstate", restoreDate);
  }, []);

  useEffect(() => {
    if (date === initialDate) return;
    const controller = new AbortController();

    async function loadCalendar() {
      try {
        const response = await fetch(`/api/holidays?date=${date}`, { signal: controller.signal });
        if (!response.ok) throw new Error("Holiday calendar unavailable");
        const holidays: Record<string, string[]> = await response.json();
        if (!controller.signal.aborted) setResult({ date, holidays });
      } catch {
        if (!controller.signal.aborted) setResult({ date, holidays: null });
      }
    }

    void loadCalendar();
    return () => controller.abort();
  }, [attempt, date, initialDate]);

  const current = date === initialDate ? { date, holidays: initialHolidays } : result?.date === date ? result : undefined;
  const holidays = current?.holidays;
  const entries = useMemo(() => Object.entries(holidays ?? {})
    .map(([code, names]) => ({ code, country: countryNames.of(code) ?? code, names }))
    .sort((a, b) => a.country.localeCompare(b.country, "en")), [holidays]);
  const highlighted = useMemo(() => new Set(entries.map(({ code }) => countryNumbers[code])), [entries]);

  function stepDate(days: number) {
    if (date) exploreDate(addDays(date, days));
  }

  function exploreDate(value: string) {
    if (!isAtlasDate(value)) return;
    const url = new URL(window.location.href);
    url.searchParams.set("date", value);
    window.history.replaceState(null, "", url);
    setDate(value);
    setShowGlobe(true);
    setCopyStatus("");
  }

  async function copyDate() {
    const url = new URL(window.location.href);
    url.searchParams.set("date", date);
    try {
      await navigator.clipboard.writeText(url.href);
      setCopyStatus("Date link copied.");
    } catch {
      window.history.replaceState(null, "", url);
      setCopyStatus("The date link is in your address bar.");
    }
  }

  function focusCountry(code: string, country: string) {
    setFocus({ id: countryNumbers[code], country });
    setShowGlobe(true);
    globePanel.current?.scrollIntoView({ block: "nearest" });
  }

  return (
    <>
        <div className="explorer">
          <section className="globe-intro" aria-labelledby="globe-title">
            <h1 id="globe-title">The world takes <em>a day off.</em></h1>
            <p>Explore public holidays around the world. Pick a date to see where they’re observed.</p>
            <div className="date-label">
              <label htmlFor="holiday-date">Explore a date</label>
              <button className="today" type="button" onClick={() => exploreDate(todayInRange(true))}>Today</button>
            </div>
            <div className="date-controls">
              <button type="button" aria-label="Previous day" disabled={!date || date <= firstDate} onClick={() => stepDate(-1)}>←</button>
              <input
                id="holiday-date"
                type="date"
                value={date}
                min={firstDate}
                max={lastDate}
                onChange={(event) => exploreDate(event.target.value)}
              />
              <button type="button" aria-label="Next day" disabled={!date || date >= lastDate} onClick={() => stepDate(1)}>→</button>
            </div>
            <p role="status" className="result-summary">
              {!current ? "Loading public holidays…" : !current.holidays ? "The holiday calendar could not load." :
                entries.length === 0 ? "No public holidays in the dataset for this date." :
                `${entries.length} ${entries.length === 1 ? "country or territory" : "countries and territories"} with public holidays`}
            </p>
            {current?.holidays === null && <button className="today retry" type="button" onClick={() => {
              setResult(undefined);
              setAttempt((previous) => previous + 1);
            }}>Try again</button>}
            <div className="share-date">
              <button className="text-action" type="button" disabled={!date} onClick={copyDate}>Copy date link</button>
              <a className="text-action" href={date ? `/compare?start=${date}` : "/compare"}>Compare calendars</a>
              <span role="status">{copyStatus}</span>
            </div>
          </section>
          <section className="globe-panel" ref={globePanel} aria-label="Interactive holiday globe">
            <div className="globe-stage" onWheelCapture={(event) => event.stopPropagation()}>
              {showGlobe ? <Globe highlighted={highlighted} focus={focus} /> : (
                <button className="globe-preview-button" type="button" onClick={() => setShowGlobe(true)} aria-label="Rotate globe">
                  <picture>
                    <source media="(max-width: 540px)" srcSet="/earth-preview-small.webp" />
                    <img className="earth-preview" src="/earth-preview.webp" alt="" width={768} height={768} fetchPriority="high" />
                  </picture>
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
                    <h3><a href={calendarPath(code, year)}>{country}</a></h3>
                    {names.map((name) => <p key={name}>{name}</p>)}
                    {isPartialCountryYear(code, Number(year)) && <p>Estimated dates from a partial calendar</p>}
                  </div>
                  <button className="focus-country" type="button" aria-label={`Show ${country} on the globe`} onClick={() => focusCountry(code, country)}>⌖</button>
                </li>
              ))}
            </ul>
          ) : <p className="results-empty">{!current ? "Loading holidays…" : current.holidays ? "No recorded public holidays on this date." : "Select a date or retry the calendar above."}</p>}
        </section>
    </>
  );
}
