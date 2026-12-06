import { NextRequest, NextResponse } from "next/server";
import { SEED_CONTENT } from "@/data/seed";
import { getSessionFromCookies } from "@/lib/auth";
import { getUserWatchlist, toggleUserWatchlist } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = getSessionFromCookies();
  const ids = getUserWatchlist(session?.userId);
  const items = ids
    .map((id) => SEED_CONTENT.find((c) => c.id === id))
    .filter(Boolean);

  return NextResponse.json({ watchlist: ids, items });
}

export async function POST(request: NextRequest) {
  try {
    const session = getSessionFromCookies();
    const body = (await request.json()) as {
      contentId?: string;
      action?: "add" | "remove" | "toggle";
    };

    if (!body.contentId) {
      return NextResponse.json(
        { error: "contentId is required" },
        { status: 400 }
      );
    }

    const exists = SEED_CONTENT.some((c) => c.id === body.contentId);
    if (!exists) {
      return NextResponse.json(
        { error: "Invalid contentId" },
        { status: 404 }
      );
    }

    const result = toggleUserWatchlist(
      body.contentId,
      body.action || "toggle",
      session?.userId
    );

    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Failed to update watchlist" },
      { status: 400 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const session = getSessionFromCookies();
  const { searchParams } = new URL(request.url);
  const contentId = searchParams.get("contentId");

  if (!contentId) {
    return NextResponse.json(
      { error: "contentId query parameter is required" },
      { status: 400 }
    );
  }

  const result = toggleUserWatchlist(contentId, "remove", session?.userId);
  return NextResponse.json(result);
}
