import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import {
  deleteContent,
  getContentById,
  slugifyTitle,
  updateContent,
} from "@/lib/store";
import type { ContentItem, ContentType, MaturityRating } from "@/types";

export const dynamic = "force-dynamic";

const VALID_TYPES: ContentType[] = ["movie", "series"];
const VALID_RATINGS: MaturityRating[] = [
  "G",
  "PG",
  "PG-13",
  "R",
  "TV-14",
  "TV-MA",
  "TV-PG",
];

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const item = getContentById(params.id);
  if (!item) {
    return NextResponse.json({ error: "Content not found" }, { status: 404 });
  }

  return NextResponse.json({ item });
}

async function handleUpdate(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const existing = getContentById(params.id);
  if (!existing) {
    return NextResponse.json({ error: "Content not found" }, { status: 404 });
  }

  try {
    const body = (await request.json()) as Partial<ContentItem>;
    const patch: Partial<ContentItem> = {};

    if (body.title !== undefined) {
      const title = body.title.trim();
      if (!title) {
        return NextResponse.json(
          { error: "Title cannot be empty." },
          { status: 400 }
        );
      }
      patch.title = title;
    }

    if (body.slug !== undefined) {
      patch.slug = slugifyTitle(body.slug || body.title || existing.title);
    }
    if (body.tagline !== undefined) patch.tagline = body.tagline.trim();
    if (body.description !== undefined)
      patch.description = body.description.trim();
    if (body.type !== undefined && VALID_TYPES.includes(body.type)) {
      patch.type = body.type;
      if (body.type === "movie") {
        patch.seasonsCount = undefined;
      }
    }
    if (body.posterUrl !== undefined) patch.posterUrl = body.posterUrl.trim();
    if (body.backdropUrl !== undefined)
      patch.backdropUrl = body.backdropUrl.trim();
    if (body.videoUrl !== undefined) patch.videoUrl = body.videoUrl.trim();
    if (Array.isArray(body.genres)) {
      const genres = body.genres.map((g) => String(g).trim()).filter(Boolean);
      if (genres.length === 0) {
        return NextResponse.json(
          { error: "Please select at least one genre." },
          { status: 400 }
        );
      }
      patch.genres = genres;
    }
    if (
      body.maturityRating !== undefined &&
      VALID_RATINGS.includes(body.maturityRating)
    ) {
      patch.maturityRating = body.maturityRating;
    }
    if (body.score !== undefined && Number.isFinite(Number(body.score))) {
      patch.score = Math.min(
        10,
        Math.max(0, Number(Number(body.score).toFixed(1)))
      );
    }
    if (
      body.matchPercent !== undefined &&
      Number.isFinite(Number(body.matchPercent))
    ) {
      patch.matchPercent = Math.min(
        100,
        Math.max(0, Math.round(Number(body.matchPercent)))
      );
    }
    if (
      body.releaseYear !== undefined &&
      Number.isFinite(Number(body.releaseYear))
    ) {
      patch.releaseYear = Math.min(
        2100,
        Math.max(1900, Math.round(Number(body.releaseYear)))
      );
    }
    if (
      body.durationMinutes !== undefined &&
      Number.isFinite(Number(body.durationMinutes))
    ) {
      patch.durationMinutes = Math.max(
        1,
        Math.round(Number(body.durationMinutes))
      );
    }
    if ("seasonsCount" in body) {
      const effectiveType = patch.type ?? existing.type;
      if (
        effectiveType === "series" &&
        body.seasonsCount !== undefined &&
        body.seasonsCount !== null &&
        Number.isFinite(Number(body.seasonsCount))
      ) {
        patch.seasonsCount = Math.max(1, Math.floor(Number(body.seasonsCount)));
      } else if (effectiveType === "movie") {
        patch.seasonsCount = undefined;
      }
    }
    if (Array.isArray(body.cast)) {
      patch.cast = body.cast.map((c) => String(c).trim()).filter(Boolean);
    }
    if (body.director !== undefined) patch.director = body.director.trim();
    if (body.trending !== undefined) patch.trending = Boolean(body.trending);
    if (body.newRelease !== undefined)
      patch.newRelease = Boolean(body.newRelease);
    if (body.featured !== undefined) patch.featured = Boolean(body.featured);
    if ("top10Rank" in body) {
      const raw = body.top10Rank;
      if (
        raw === undefined ||
        raw === null ||
        String(raw).trim() === ""
      ) {
        patch.top10Rank = undefined;
      } else if (Number.isFinite(Number(raw))) {
        const rank = Math.floor(Number(raw));
        patch.top10Rank = rank >= 1 && rank <= 10 ? rank : undefined;
      }
    }

    const updated = updateContent(existing.id, patch);
    if (!updated) {
      return NextResponse.json({ error: "Content not found" }, { status: 404 });
    }

    return NextResponse.json({ item: updated });
  } catch {
    return NextResponse.json(
      { error: "Failed to update content item." },
      { status: 400 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  context: { params: { id: string } }
) {
  return handleUpdate(request, context);
}

export async function PATCH(
  request: NextRequest,
  context: { params: { id: string } }
) {
  return handleUpdate(request, context);
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const deleted = deleteContent(params.id);
  if (!deleted) {
    return NextResponse.json({ error: "Content not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
