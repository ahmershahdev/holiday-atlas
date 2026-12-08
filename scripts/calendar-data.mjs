import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { holidaySource, mergeSupplementalEntries, supplementalKinds } from "../app/lib/supplemental-data.mjs";

export const releasePath = "data/calendar-releases.json";
export const readJson = async (root, file) => JSON.parse(await readFile(join(root, file), "utf8"));

function validDay(date, year) {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date) || Number(date.slice(0, 4)) !== year) return false;
  const instant = new Date(`${date}T00:00:00Z`);
  return !Number.isNaN(instant.getTime()) && instant.toISOString().slice(0, 10) === date;
}

function validLabel(value) {
  return typeof value === "string" && value.trim().length > 0 && !/[\r\n]/.test(value);
}

function validSource(value) {
  const url = URL.parse(value);
  return url?.protocol === "https:" && !url.username && !url.password;
}

const compareText = (left, right) => (left < right ? -1 : Number(left > right));

export async function loadCalendarData(root) {
  const [{ years, countries, partialYears = {} }, supplemental, references] = await Promise.all([
    readJson(root, "app/holiday-index.json"),
    readJson(root, "app/supplemental-calendars.json"),
    readJson(root, "app/calendar-references.json"),
  ]);
  assert.ok(Array.isArray(years) && years.length && years.every((year, i) => Number.isInteger(year) && year >= 1900 && year <= 2099 && (!i || year === years[i - 1] + 1)), "Expected consecutive supported years");
  const directory = Object.entries(countries).sort(([left], [right]) => compareText(left, right));
  assert.ok(directory.length && directory.every(([code, number]) => /^[A-Z]{2}$/.test(code) && /^\d{3}$/.test(number)), "Invalid country index");
  const nationwide = Object.keys(partialYears).length ? await readJson(root, "app/nationwide-references.json") : {};
  for (const [code, partial] of Object.entries(partialYears)) {
    const reference = nationwide[code];
    assert.ok(Object.hasOwn(countries, code) && reference?.fallback && Number.isInteger(reference.fromYear) && validSource(reference.source), `Invalid partial calendar source for ${code}`);
    assert.ok(Array.isArray(partial) && partial.length && new Set(partial).size === partial.length && partial.every((year) => year >= reference.fromYear && years.includes(year)), `Invalid partial years for ${code}`);
  }

  const records = new Map();
  const coverage = new Set();
  function add(calendar, date, kind, entry) {
    const key = `${calendar}/${date}/${kind}`;
    const record = records.get(key) ?? { calendar, date, kind, entries: [] };
    assert.ok(!record.entries.some(({ name }) => name === entry.name), `Duplicate entry in ${key}: ${entry.name}`);
    record.entries.push(entry);
    records.set(key, record);
    coverage.add(`${calendar}/${date.slice(0, 4)}`);
  }

  for (const year of years) {
    const snapshot = await readJson(root, `public/holidays/${year}.json`);
    for (const [code, partial] of Object.entries(partialYears)) {
      if (!partial.includes(year)) continue;
      for (const [day, name] of Object.entries(nationwide[code].fallback)) {
        assert.ok(snapshot[`${year}-${day}`]?.[code]?.includes(name), `Missing reviewed fallback event for ${code} on ${year}-${day}`);
      }
    }
    for (const [date, observances] of Object.entries(snapshot)) {
      assert.ok(validDay(date, year), `Invalid snapshot date ${date}`);
      for (const [code, names] of Object.entries(observances)) {
        assert.ok(Object.hasOwn(countries, code) && Array.isArray(names) && names.length && names.every(validLabel), `Invalid holiday data for ${code} on ${date}`);
        const reference = partialYears[code]?.includes(year) ? nationwide[code] : undefined;
        if (reference) assert.deepEqual(names, [reference.fallback[date.slice(5)]], `Unexpected partial event for ${code} on ${date}`);
        for (const name of names) add(`country:${code}`, date, "holiday", { name, status: reference ? "estimated" : "bundled", source: reference?.source ?? holidaySource });
      }
    }
  }

  for (const [code, rows] of Object.entries(references)) {
    assert.ok(Object.hasOwn(supplemental, code) && Array.isArray(rows), `Invalid source calendar ${code}`);
    for (const row of rows) {
      assert.ok(years.includes(row.year) && validSource(row.source), `Invalid published source for ${code}`);
      for (const kind of supplementalKinds) {
        for (const date of row[kind]?.split(" ") ?? []) assert.ok(validDay(`${row.year}-${date}`, row.year), `Invalid ${code} reference date ${date}`);
      }
      for (const [day, name] of Object.entries(row.additionalHolidays ?? {})) {
        assert.ok(validDay(`${row.year}-${day}`, row.year) && validLabel(name), `Invalid published addition for ${code}`);
      }
    }
  }

  for (const [code, snapshots] of Object.entries(supplemental)) {
    assert.match(code, /^[A-Z]{2,4}$/);
    const market = code.length === 4;
    const calendar = `${market ? "market" : "region"}:${code}`;
    for (const year of years) {
      assert.ok(Array.isArray(snapshots[year]), `Missing ${calendar}/${year} snapshot`);
      for (const entry of snapshots[year]) {
        const validKind = market ? entry.kind === "closed" || entry.kind === "early" : entry.kind === "holiday";
        assert.ok(validKind && validDay(entry.date, year) && validLabel(entry.name), `Invalid ${calendar} event in ${year}`);
      }
      for (const { date, name, kind, confirmed, source } of mergeSupplementalEntries(supplemental, references, code, String(year))) {
        add(calendar, date, kind, { name, status: confirmed ? "confirmed" : "estimated", source });
      }
    }
  }

  for (const { entries } of records.values()) entries.sort((a, b) => compareText(a.name, b.name));
  const ordered = [...records].sort(([left], [right]) => compareText(left, right));
  const digest = createHash("sha256").update(JSON.stringify({ years, directory, records: ordered })).digest("hex");
  return { records: new Map(ordered), coverage, digest };
}

export function compareData(base, candidate) {
  const keys = [...new Set([...base.records.keys(), ...candidate.records.keys()])].sort(compareText);
  const changes = keys.flatMap((key) => {
    const old = base.records.get(key);
    const current = candidate.records.get(key);
    const before = old?.entries ?? [];
    const after = current?.entries ?? [];
    if (JSON.stringify(before) === JSON.stringify(after)) return [];
    const { calendar, date, kind } = current ?? old;
    return [{ calendar, date, kind, before, after }];
  });
  return {
    baseline: base.digest,
    candidate: candidate.digest,
    lostCoverage: [...base.coverage].filter((key) => !candidate.coverage.has(key)).sort(compareText),
    addedCoverage: [...candidate.coverage].filter((key) => !base.coverage.has(key)).sort(compareText),
    changes,
  };
}
