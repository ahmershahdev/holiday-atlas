/** @typedef {"holiday" | "closed" | "early"} Kind */
/** @typedef {{ date: string, name: string, kind: Kind }} Entry */
/** @typedef {Partial<Record<Kind, string>> & { year: number, source: string, additionalHolidays?: Record<string, string> }} Reference */

export const holidaySource = "https://github.com/vacanza/holidays";
/** @type {Kind[]} */
export const supplementalKinds = ["holiday", "closed", "early"];

/**
 * @param {Record<string, Record<string, Entry[]>>} snapshots
 * @param {Record<string, Reference[]>} references
 * @param {string} code
 * @param {string} year
 */
export function mergeSupplementalEntries(snapshots, references, code, year) {
  const entries = [...(snapshots[code]?.[year] ?? [])];
  const sources = new Map();
  for (const reference of references[code] ?? []) {
    if (String(reference.year) !== year) continue;
    for (const kind of supplementalKinds) {
      for (const day of reference[kind]?.split(" ") ?? []) sources.set(`${kind}:${year}-${day}`, reference.source);
    }
    for (const [day, name] of Object.entries(reference.additionalHolidays ?? {})) {
      const date = `${year}-${day}`;
      sources.set(`holiday:${date}`, reference.source);
      if (!entries.some((entry) => entry.kind === "holiday" && entry.date === date)) {
        entries.push({ date, name, kind: "holiday" });
      }
    }
  }

  return entries.sort((left, right) => left.date.localeCompare(right.date)).map((entry) => {
    const source = sources.get(`${entry.kind}:${entry.date}`);
    return { ...entry, confirmed: source !== undefined, source: source ?? holidaySource };
  });
}
