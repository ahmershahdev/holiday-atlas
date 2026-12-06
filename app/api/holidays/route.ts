import { getHolidaysOnDate } from "../../lib/calendars";
import { isAtlasDate } from "../../lib/dates";

export async function GET(request: Request) {
  const date = new URL(request.url).searchParams.get("date");
  if (!isAtlasDate(date)) return Response.json({ error: "Choose a date in the atlas." }, { status: 400 });

  return Response.json(await getHolidaysOnDate(date), {
    headers: { "Cache-Control": "public, max-age=300, must-revalidate" },
  });
}
