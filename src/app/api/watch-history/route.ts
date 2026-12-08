import { NextRequest, NextResponse } from "next/server";
import { getSessionFromCookies } from "@/lib/auth";
import {
  getAllContent,
  getContentById,
  getUserWatchHistory,
  removeUserWatchHistory,
  upsertUserWatchHistory,
} from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = getSessionFromCookies();
  const history = getUserWatchHistory(session?.userId);
  const catalog = getAllContent();
  const items = history
    .map((entry) => {
      const content = catalog.find((c) => c.id === entry.contentId);
      if (!content) return null;
      return { ...entry, content };
    })
    .filter(Boolean);

  return NextResponse.json({ watchHistory: history, items });
}

export async function POST(request: NextRequest) {
  try {
    const session = getSessionFromCookies();
    const body = (await request.json()) as {
      contentId?: string;
      episodeId?: string;
      progressSeconds?: number;
      durationSeconds?: number;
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

    const watchHistory = upsertUserWatchHistory(
      {
        contentId: body.contentId,
        episodeId: body.episodeId,
        progressSeconds: body.progressSeconds ?? 0,
        durationSeconds: body.durationSeconds ?? 100,
      },
      session?.userId
    );

    return NextResponse.json({ watchHistory });
  } catch {
    return NextResponse.json(
      { error: "Failed to save watch progress" },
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

  const watchHistory = removeUserWatchHistory(contentId, session?.userId);
  return NextResponse.json({ watchHistory });
}
