"use client";

import { useState } from "react";
import type { CalendarOption, WorkingRules } from "../lib/calendar-catalog";

export type PlannerRow = WorkingRules & { id: string };

const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const groups = { country: "Countries and territories", region: "Australian regions", market: "Exchanges" } as const;

function withDefaults(calendar: CalendarOption): PlannerRow {
  return { id: calendar.id, ...(calendar.rules ?? { zone: "", open: "09:00", close: "17:00", weekend: [] }) };
}

export default function PlannerForm({ calendars, timeZones, initial, start, end, firstDate, lastDate, limit }: {
  calendars: CalendarOption[]; timeZones: string[]; initial: PlannerRow[]; start: string; end: string; firstDate: string; lastDate: string; limit: number;
}) {
  const [rows, setRows] = useState(initial);

  function update(index: number, values: Partial<PlannerRow>) {
    setRows((previous) => previous.map((row, position) => position === index ? { ...row, ...values } : row));
  }

  function addCalendar() {
    const next = calendars.find((calendar) => calendar.rules && rows.every(({ id }) => id !== calendar.id));
    if (next) setRows((previous) => [...previous, withDefaults(next)]);
  }

  return (
    <form action="/planner" className="planner-form calendar-tool-form">
      <div className="calendar-tool-dates">
        <label>Start date <input type="date" name="start" defaultValue={start} min={firstDate} max={lastDate} required /></label>
        <label>End date <input type="date" name="end" defaultValue={end} min={firstDate} max={lastDate} required /></label>
      </div>
      <datalist id="planner-time-zones">
        {timeZones.map((zone) => <option key={zone} value={zone} />)}
      </datalist>
      {rows.map((row, index) => {
        const selected = calendars.find(({ id }) => id === row.id);
        return (
          <fieldset className="calendar-tool-card" key={index}>
            <legend>{selected?.name ?? "Choose a calendar"}</legend>
            <div className="calendar-tool-fields">
              <label>Calendar
                <select name="calendar" value={row.id} onChange={(event) => {
                  const calendar = calendars.find(({ id }) => id === event.target.value);
                  if (calendar) update(index, withDefaults(calendar));
                }}>
                  {Object.entries(groups).map(([type, label]) => (
                    <optgroup label={label} key={type}>
                      {calendars.filter((calendar) => calendar.type === type).map(({ id, name }) => (
                        <option key={id} value={id} disabled={rows.some((other, position) => position !== index && other.id === id)}>{name}</option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </label>
              <label>Time zone
                <input name="zone" list="planner-time-zones" value={row.zone} onChange={(event) => update(index, { zone: event.target.value })}
                  placeholder="e.g. Europe/London" readOnly={selected?.type === "market"} required maxLength={80} />
              </label>
              <label>Opens <input name="open" type="time" value={row.open} required onChange={(event) => update(index, { open: event.target.value })} /></label>
              <label>Closes <input name="close" type="time" value={row.close} required onChange={(event) => update(index, { close: event.target.value })} /></label>
            </div>
            <fieldset className="calendar-tool-weekend">
              <legend>{selected?.rules || row.zone ? "Weekend days" : "Set weekend days for this calendar"}</legend>
              {days.map((label, day) => (
                <label key={label}><input type="checkbox" name={`weekend-${index}`} value={day} checked={row.weekend.includes(day)} onChange={(event) => {
                  const weekend = event.target.checked ? [...row.weekend, day] : row.weekend.filter((selectedDay) => selectedDay !== day);
                  update(index, { weekend });
                }} /> {label}</label>
              ))}
            </fieldset>
            {rows.length > 1 && <button className="text-action" type="button" onClick={() => setRows((previous) => previous.filter((_, position) => position !== index))}>
              Remove {selected?.name ?? "calendar"}
            </button>}
          </fieldset>
        );
      })}
      <div className="calendar-tool-actions">
        <button type="submit" className="primary-action">Find shared hours</button>
        <button type="button" className="text-action" disabled={rows.length >= limit} onClick={addCalendar}>Add calendar</button>
      </div>
    </form>
  );
}
