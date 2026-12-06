import CalendarStory from "./calendar-story";
import HolidayExplorer from "./holiday-explorer";
import { getStory } from "./lib/story";
import { pageMetadata } from "./lib/seo";

export const revalidate = 3600;
export const metadata = pageMetadata(
  "Holiday Atlas — Public holidays around the world",
  "Explore public holidays around the world on an interactive 3D globe and browse yearly country calendars.",
  "/",
);

export default async function Home() {
  const chapters = await getStory();
  return (
    <main id="main-content">
      <HolidayExplorer />
      <CalendarStory chapters={chapters} />
    </main>
  );
}
