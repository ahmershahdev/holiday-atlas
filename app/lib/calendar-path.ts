export function calendarPath(code: string, year: string | number) {
  return `/countries/${code.toLowerCase()}/${year}`;
}
