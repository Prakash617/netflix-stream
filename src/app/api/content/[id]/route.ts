import { NextResponse } from "next/server";
import { getAllContent, getContentById } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const item = getContentById(params.id);

  if (!item) {
    return NextResponse.json({ error: "Content not found" }, { status: 404 });
  }

  const related = getAllContent()
    .filter(
      (other) =>
        other.id !== item.id &&
        other.genres.some((g) => item.genres.includes(g))
    )
    .sort((a, b) => b.score - a.score)
    .slice(0, 6);

  return NextResponse.json({ item, related });
}
