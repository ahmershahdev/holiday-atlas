"use client";

import { useEffect, useState } from "react";
import type { CalendarOption } from "../lib/calendar-catalog";
import type { CalendarRelease } from "../lib/calendar-releases";

const storageKey = "holiday-atlas-saved-calendars-v1";
const limit = 12;
type Preferences = { saved: string[]; read: string[] };
const empty: Preferences = { saved: [], read: [] };
type Choice = Pick<CalendarOption, "id" | "name" | "type"> & { hasFeed: boolean };
const groups = { country: "Countries and territories", region: "Australian regions", market: "Exchanges" } as const;

function readPreferences(): Preferences {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(storageKey) ?? "null");
    if (!value || typeof value !== "object") return empty;
    const { saved, read } = value as Partial<Preferences>;
    return {
      saved: Array.isArray(saved) ? [...new Set(saved.filter((id) => typeof id === "string"))].slice(0, limit) : [],
      read: Array.isArray(read) ? [...new Set(read.filter((id) => typeof id === "string"))] : [],
    };
  } catch {
    return empty;
  }
}

const feedPath = (id: string) => `/api/v1/feeds/${encodeURIComponent(id)}`;

export default function SavedCalendars({ calendars, initialSelected }: { calendars: Choice[]; initialSelected: string }) {
  const [preferences, setPreferences] = useState<Preferences>(empty);
  const [ready, setReady] = useState(false);
  const [selected, setSelected] = useState(initialSelected);
  const [releases, setReleases] = useState<CalendarRelease[]>([]);
  const [refresh, setRefresh] = useState(0);
  const [feedStatus, setFeedStatus] = useState("");
  const [requestStatus, setRequestStatus] = useState<"loading" | "error" | "done">("loading");
  const known = preferences.saved.flatMap((id) => {
    const item = calendars.find((calendar) => calendar.id === id);
    return item ? [item] : [];
  });
  const calendarQuery = new URLSearchParams(known.map(({ id }) => ["calendar", id])).toString();

  useEffect(() => {
    function sync(event?: StorageEvent) {
      if (!event || event.key === storageKey || event.key === null) setPreferences(readPreferences());
    }
    sync();
    setReady(true);
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  useEffect(() => {
    if (!calendarQuery) return;
    const controller = new AbortController();
    let pending = false;
    async function update() {
      if (pending) return;
      pending = true;
      setRequestStatus("loading");
      try {
        const response = await fetch(`/api/v1/changes?${calendarQuery}`, { signal: controller.signal });
        if (!response.ok) throw new Error("Calendar changes unavailable");
        const data: { releases: CalendarRelease[] } = await response.json();
        if (!controller.signal.aborted) {
          setReleases(data.releases.filter(({ changes }) => changes.length).reverse());
          setRequestStatus("done");
        }
      } catch {
        if (!controller.signal.aborted) setRequestStatus("error");
      } finally {
        pending = false;
      }
    }
    void update();
    window.addEventListener("focus", update);
    return () => {
      controller.abort();
      window.removeEventListener("focus", update);
    };
  }, [calendarQuery, refresh]);

  function save(next: Preferences) {
    setPreferences(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      setFeedStatus("Browser storage is unavailable. Changes apply to this page only.");
    }
  }

  async function copyFeed(calendar: Choice) {
    const url = new URL(feedPath(calendar.id), window.location.origin).href;
    try {
      await navigator.clipboard.writeText(url);
      setFeedStatus(`Subscription link copied for ${calendar.name}.`);
    } catch {
      setFeedStatus(`Subscription link for ${calendar.name}: ${url}`);
    }
  }

  const currentReleases = releases.map((release) => ({ ...release, changes: release.changes.filter(({ calendar }) => known.some(({ id }) => id === calendar)) }))
    .filter(({ changes }) => changes.length);
  const unseen = currentReleases.flatMap((release) => [...new Set(release.changes.map(({ calendar }) => `${release.id}/${calendar}`))])
    .filter((key) => !preferences.read.includes(key));

  return (
    <>
      <form className="planner-form calendar-tool-actions" onSubmit={(event) => {
        event.preventDefault();
        if (!selected || known.length >= limit || preferences.saved.includes(selected)) return;
        save({ ...preferences, saved: [...known.map(({ id }) => id), selected] });
        setSelected("");
      }}>
        <label>Calendar to follow
          <select value={selected} onChange={(event) => setSelected(event.target.value)} disabled={!ready || known.length >= limit}>
            <option value="">Choose a calendar</option>
            {Object.entries(groups).map(([type, label]) => (
              <optgroup label={label} key={type}>
                {calendars.filter((calendar) => calendar.type === type).map(({ id, name }) => (
                  <option disabled={preferences.saved.includes(id)} key={id} value={id}>{name}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <button type="submit" className="primary-action" disabled={!ready || !selected || preferences.saved.includes(selected) || known.length >= limit}>Follow calendar</button>
      </form>
      {known.length >= limit && <p role="status">You are following the maximum of 12 calendars.</p>}
      <ul className="calendar-tool-list">
        {known.map((calendar) => (
          <li key={calendar.id} className="calendar-tool-card">
            <h2>{calendar.name}</h2>
            <div className="calendar-tool-actions">
              {calendar.hasFeed ? (
                <>
                  <button type="button" className="text-action" onClick={() => void copyFeed(calendar)}>Copy subscription link</button>
                  <a href={feedPath(calendar.id)} className="text-action">Open iCalendar feed</a>
                </>
              ) : <span className="comparison-source">Holiday data unavailable.</span>}
              <button type="button" className="text-action" onClick={() => save({ ...preferences, saved: preferences.saved.filter((id) => id !== calendar.id) })}>Unfollow {calendar.name}</button>
            </div>
          </li>
        ))}
      </ul>
      <p role="status" className="calendar-tool-status">{feedStatus}</p>
      {ready && !known.length && <p className="results-empty">Follow a calendar to see its subscription link and change history.</p>}
      {known.length > 0 && (
        <section aria-labelledby="calendar-updates">
          <h2 id="calendar-updates" className="planner-title">Calendar updates</h2>
          <div className="calendar-tool-actions">
            <p role="status">{requestStatus === "loading" ? "Checking for updates…" : requestStatus === "error" ? "Calendar updates could not load." : `${unseen.length} unread calendar ${unseen.length === 1 ? "update" : "updates"}`}</p>
            <button type="button" className="text-action" onClick={() => setRefresh((previous) => previous + 1)}>Check for updates</button>
            {!!unseen.length && <button type="button" className="text-action" onClick={() => save({ ...preferences, read: [...preferences.read, ...unseen] })}>Mark all as read</button>}
          </div>
          {requestStatus === "done" && !currentReleases.length && <p className="results-empty">There are no published changes for your saved calendars.</p>}
          {currentReleases.map(({ id, publishedAt, changes }) => (
            <details className="calendar-tool-card" key={id}>
              <summary>Release {id} · {changes.length} date {changes.length === 1 ? "change" : "changes"}</summary>
              <p className="comparison-source">Published <time dateTime={publishedAt}>{publishedAt.slice(0, 10)}</time></p>
              <ul className="calendar-tool-list">
                {changes.map(({ calendar, date, kind, before, after }) => (
                  <li key={`${calendar}/${date}/${kind}`}>
                    <strong>{date} · {known.find(({ id: calendarId }) => calendarId === calendar)?.name}</strong>
                    {before.length > 0 && <p>Previous · {before.map(({ name, status }) => `${name} (${status})`).join(" · ")}</p>}
                    {after.map(({ name, status, source }) => <p key={name}>{name} ({status}) · <a className="inline-source" href={source}>Source</a></p>)}
                    {after.length === 0 && <p>Removed from the calendar.</p>}
                  </li>
                ))}
              </ul>
            </details>
          ))}
        </section>
      )}
    </>
  );
}
