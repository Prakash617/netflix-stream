import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { createContent, getAllContent, slugifyTitle } from "@/lib/store";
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

function sanitizeContentPayload(
  body: Partial<ContentItem>
): { data?: Omit<ContentItem, "id">; error?: string } {
  const title = (body.title || "").trim();
  if (title.length < 1) {
    return { error: "Title is required." };
  }

  const type: ContentType = VALID_TYPES.includes(body.type as ContentType)
    ? (body.type as ContentType)
    : "movie";

  const maturityRating: MaturityRating = VALID_RATINGS.includes(
    body.maturityRating as MaturityRating
  )
    ? (body.maturityRating as MaturityRating)
    : type === "series"
      ? "TV-MA"
      : "PG-13";

  const genres = Array.isArray(body.genres)
    ? body.genres.map((g) => String(g).trim()).filter(Boolean)
    : [];

  if (genres.length === 0) {
    return { error: "Please select at least one genre." };
  }

  const cast = Array.isArray(body.cast)
    ? body.cast.map((c) => String(c).trim()).filter(Boolean)
    : [];

  const score = Number(body.score);
  const matchPercent = Number(body.matchPercent);
  const releaseYear = Number(body.releaseYear);
  const durationMinutes = Number(body.durationMinutes);
  const seasonsCount =
    type === "series" && body.seasonsCount !== undefined && body.seasonsCount !== null
      ? Math.max(1, Math.floor(Number(body.seasonsCount)))
      : undefined;

  const rawRank = body.top10Rank;
  const top10Rank =
    rawRank !== undefined &&
    rawRank !== null &&
    String(rawRank).trim() !== "" &&
    Number.isFinite(Number(rawRank)) &&
    Number(rawRank) >= 1 &&
    Number(rawRank) <= 10
      ? Math.floor(Number(rawRank))
      : undefined;

  return {
    data: {
      slug: slugifyTitle(body.slug?.trim() || title),
      title,
      tagline: (body.tagline || "").trim(),
      description: (body.description || "").trim(),
      type,
      posterUrl: (body.posterUrl || "").trim(),
      backdropUrl: (body.backdropUrl || "").trim(),
      videoUrl: (body.videoUrl || "").trim(),
      genres,
      maturityRating,
      score: Number.isFinite(score) ? Math.min(10, Math.max(0, Number(score.toFixed(1)))) : 8.0,
      matchPercent: Number.isFinite(matchPercent)
        ? Math.min(100, Math.max(0, Math.round(matchPercent)))
        : 92,
      releaseYear: Number.isFinite(releaseYear)
        ? Math.min(2100, Math.max(1900, Math.round(releaseYear)))
        : new Date().getFullYear(),
      durationMinutes: Number.isFinite(durationMinutes)
        ? Math.max(1, Math.round(durationMinutes))
        : type === "series"
          ? 45
          : 110,
      seasonsCount,
      episodes: Array.isArray(body.episodes) ? body.episodes : undefined,
      cast,
      director: (body.director || "").trim(),
      trending: Boolean(body.trending),
      newRelease: Boolean(body.newRelease),
      featured: Boolean(body.featured),
      top10Rank,
      introStartSeconds: body.introStartSeconds,
      introEndSeconds: body.introEndSeconds,
      accentColor: body.accentColor,
    },
  };
}

export async function GET(request: NextRequest) {
  const session = getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const query = (searchParams.get("q") || "").trim().toLowerCase();
  const type = (searchParams.get("type") || "").trim().toLowerCase();

  let items = getAllContent();
  if (query) {
    items = items.filter((item) =>
      [item.title, item.slug, item.director, ...item.genres, ...item.cast]
        .join(" ")
        .toLowerCase()
        .includes(query)
    );
  }
  if (type === "movie" || type === "series") {
    items = items.filter((item) => item.type === type);
  }

  return NextResponse.json({ items, total: items.length });
}

export async function POST(request: NextRequest) {
  const session = getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as Partial<ContentItem>;
    const { data, error } = sanitizeContentPayload(body);
    if (error || !data) {
      return NextResponse.json(
        { error: error || "Invalid content payload." },
        { status: 400 }
      );
    }

    const created = createContent(data);
    return NextResponse.json({ item: created }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to create content item." },
      { status: 400 }
    );
  }
}
