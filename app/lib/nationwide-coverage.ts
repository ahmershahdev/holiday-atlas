import index from "../holiday-index.json";
import references from "../nationwide-references.json";

const partialYears: Record<string, number[]> = index.partialYears;
const coverageReferences: Record<string, { source: string; note: string }> = references;

export function isPartialCountryYear(code: string, year: number) {
  return partialYears[code]?.includes(year) ?? false;
}

export function countryCoverageReference(code: string) {
  return coverageReferences[code];
}
