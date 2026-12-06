import { NextResponse } from "next/server";
import { SEED_CONTENT } from "@/data/seed";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const item = SEED_CONTENT.find(
    (entry) => entry.id === params.id || entry.slug === params.id
  );

  if (!item) {
    return NextResponse.json({ error: "Content not found" }, { status: 404 });
  }

  const related = SEED_CONTENT.filter(
    (other) =>
      other.id !== item.id &&
      other.genres.some((g) => item.genres.includes(g))
  )
    .sort((a, b) => b.score - a.score)
    .slice(0, 6);

  return NextResponse.json({ item, related });
}
