import { NextRequest, NextResponse } from "next/server";
import { getSessionFromCookies } from "@/lib/auth";
import {
  getAllContent,
  getContentById,
  getUserWatchlist,
  toggleUserWatchlist,
} from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = getSessionFromCookies();
  const ids = getUserWatchlist(session?.userId);
  const catalog = getAllContent();
  const items = ids
    .map((id) => catalog.find((c) => c.id === id))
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

    const exists = Boolean(getContentById(body.contentId));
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
