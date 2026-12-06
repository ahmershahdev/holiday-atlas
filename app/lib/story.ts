export type Chapter = {
  id: string;
  title: string;
  body: string;
  sourceLabel: string;
  sourceUrl: string;
};

const chapters: Chapter[] = [
  {
    id: "moon",
    title: "The moon sets the date",
    body: "Eid al-Fitr begins with Shawwal, the tenth month of the Islamic calendar. The date moves through the Gregorian year because lunar months follow the phases of the moon. Communities can start Shawwal on different evenings depending on how they determine the first sighting of the crescent.",
    sourceLabel: "Islamic calendar",
    sourceUrl: "https://www.timeanddate.com/calendar/islamic-calendar.html",
  },
  {
    id: "weekend",
    title: "The weekend shifts",
    body: "Saturday and Sunday form a familiar weekend, but they are one arrangement. In Saudi Arabia, the weekend falls on Friday and Saturday. The same date can be a working day in one country and part of the weekend in another, even when neither calendar marks a public holiday.",
    sourceLabel: "Saudi working week",
    sourceUrl: "https://my.gov.sa/en/news/6250",
  },
  {
    id: "markets",
    title: "Markets keep their own hours",
    body: "A trading calendar tracks full closures as well as shortened trading days. The New York Stock Exchange, for example, lists a full closure for Thanksgiving and an early close on the following Friday. Check the exchange’s own schedule when a deadline depends on trading hours.",
    sourceLabel: "NYSE trading hours",
    sourceUrl: "https://www.nyse.com/trade/hours-calendars",
  },
];

function isChapter(value: unknown): value is Chapter {
  if (!value || typeof value !== "object") return false;
  const chapter = value as Partial<Chapter>;
  return [chapter.id, chapter.title, chapter.body, chapter.sourceLabel].every(
    (field) => typeof field === "string" && field.trim().length > 0
  ) && typeof chapter.sourceUrl === "string" && /^https:\/\//i.test(chapter.sourceUrl);
}

export async function getStory(): Promise<Chapter[]> {
  const project = process.env.ATLAS_SANITY_PROJECT;
  const dataset = process.env.ATLAS_SANITY_DATASET;
  if (!project || !dataset) return chapters;
  if (!/^[a-z0-9]+$/.test(project) || !/^[a-z0-9_-]+$/.test(dataset)) return chapters;

  const url = new URL(`https://${project}.api.sanity.io/v2025-02-19/data/query/${dataset}`);
  url.searchParams.set("query", '*[_type == "atlasChapter"] | order(order asc) {"id": _id, title, body, sourceLabel, sourceUrl}');
  try {
    const response = await fetch(url, {
      next: { revalidate: 3600, tags: ["atlas-story"] },
      signal: AbortSignal.timeout(5000),
      redirect: "error",
      headers: process.env.ATLAS_SANITY_TOKEN ? { Authorization: `Bearer ${process.env.ATLAS_SANITY_TOKEN}` } : undefined,
    });
    if (response.ok) {
      const { result } = await response.json();
      if (Array.isArray(result) && result.length > 0 && result.every(isChapter)) return result;
    }
  } catch {
    return chapters;
  }
  return chapters;
}
