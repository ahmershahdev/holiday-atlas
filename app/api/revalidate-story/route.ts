import { createHash, timingSafeEqual } from "node:crypto";
import { revalidatePath, revalidateTag } from "next/cache";

function digest(value: string) {
  return createHash("sha256").update(value).digest();
}

export async function POST(request: Request) {
  const headers = { "Cache-Control": "no-store" };
  const secret = process.env.ATLAS_REVALIDATION_SECRET;
  if (!secret || secret.length < 32) {
    return Response.json({ error: "Story revalidation is disabled." }, { status: 503, headers });
  }
  const authorization = request.headers.get("authorization") ?? "";
  if (!timingSafeEqual(digest(authorization), digest(`Bearer ${secret}`))) {
    return Response.json({ error: "Unauthorized." }, { status: 401, headers });
  }

  revalidateTag("atlas-story", { expire: 0 });
  revalidatePath("/");
  revalidatePath("/llms-full.txt");
  return Response.json({ revalidated: true }, { headers });
}
