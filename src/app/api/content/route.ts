import { NextRequest, NextResponse } from "next/server";
import { GENRES } from "@/data/seed";
import { getAllContent } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const query = (searchParams.get("q") || searchParams.get("search") || "")
    .trim()
    .toLowerCase();
  const genre = (searchParams.get("genre") || "").trim().toLowerCase();
  const type = (searchParams.get("type") || "").trim().toLowerCase();
  const trending = searchParams.get("trending");
  const newRelease = searchParams.get("newRelease");
  const top10 = searchParams.get("top10");
  const featured = searchParams.get("featured");
  const sort = searchParams.get("sort") || "relevance";

  let items = getAllContent();

  if (query) {
    items = items.filter((item) => {
      const haystack = [
        item.title,
        item.tagline,
        item.description,
        item.director,
        ...item.genres,
        ...item.cast,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }

  if (genre && genre !== "all") {
    items = items.filter((item) =>
      item.genres.some((g) => g.toLowerCase() === genre)
    );
  }

  if (type === "movie" || type === "series") {
    items = items.filter((item) => item.type === type);
  }

  if (trending === "true") {
    items = items.filter((item) => item.trending);
  }

  if (newRelease === "true") {
    items = items.filter((item) => item.newRelease);
  }

  if (featured === "true") {
    items = items.filter((item) => item.featured);
  }

  if (top10 === "true") {
    items = items
      .filter((item) => typeof item.top10Rank === "number")
      .sort((a, b) => (a.top10Rank ?? 99) - (b.top10Rank ?? 99));
  }

  if (sort === "newest") {
    items.sort((a, b) => b.releaseYear - a.releaseYear);
  } else if (sort === "rating") {
    items.sort((a, b) => b.score - a.score);
  } else if (sort === "title") {
    items.sort((a, b) => a.title.localeCompare(b.title));
  }

  return NextResponse.json({
    items,
    total: items.length,
    genres: GENRES,
  });
}
