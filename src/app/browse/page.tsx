"use client";

import { Suspense, useMemo, useState, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Compass } from "lucide-react";
import { GENRES } from "@/data/seed";
import { useStreamStore } from "@/store/useStreamStore";
import { ContentCard } from "@/components/content/ContentCard";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

function BrowseContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const catalog = useStreamStore((s) => s.catalog);

  const paramGenre = searchParams.get("genre") || "All";
  const paramSort = searchParams.get("sort") || "rating";

  const [selectedGenre, setSelectedGenre] = useState(paramGenre);
  const [typeFilter, setTypeFilter] = useState<"all" | "movie" | "series">("all");
  const [sortBy, setSortBy] = useState<string>(paramSort);

  useEffect(() => {
    setSelectedGenre(paramGenre);
  }, [paramGenre]);

  const filtered = useMemo(() => {
    let list = [...catalog];
    if (selectedGenre !== "All") {
      list = list.filter((item) =>
        item.genres.some((g) => g.toLowerCase() === selectedGenre.toLowerCase())
      );
    }
    if (typeFilter !== "all") {
      list = list.filter((item) => item.type === typeFilter);
    }
    if (sortBy === "newest") {
      list.sort((a, b) => b.releaseYear - a.releaseYear);
    } else if (sortBy === "title") {
      list.sort((a, b) => a.title.localeCompare(b.title));
    } else {
      list.sort((a, b) => b.score - a.score);
    }
    return list;
  }, [catalog, selectedGenre, typeFilter, sortBy]);

  const handleSelectGenre = (genre: string) => {
    setSelectedGenre(genre);
    if (genre === "All") {
      router.replace("/browse");
    } else {
      router.replace(`/browse?genre=${encodeURIComponent(genre)}`);
    }
  };

  return (
    <div className="px-4 sm:px-6 lg:px-10 pt-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#e50914]">
            <Compass className="h-4 w-4" />
            Catalog Explorer
          </div>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            {selectedGenre === "All"
              ? "Browse by Genre"
              : `${selectedGenre} Movies & Series`}
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Showing {filtered.length} curated title{filtered.length === 1 ? "" : "s"}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(["all", "movie", "series"] as const).map((t) => (
            <Button
              key={t}
              size="sm"
              variant={typeFilter === t ? "default" : "secondary"}
              onClick={() => setTypeFilter(t)}
              className={cn(
                typeFilter === t
                  ? "bg-[#e50914] hover:bg-[#f6121d] text-white"
                  : "bg-[#141414] border border-white/10 text-zinc-300 hover:bg-white/10"
              )}
            >
              {t === "all" ? "All" : t === "movie" ? "Movies" : "TV Series"}
            </Button>
          ))}

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort catalog"
            className="h-9 rounded-md bg-[#141414] border border-white/10 px-3 text-xs font-medium text-zinc-200 focus:outline-none focus:ring-2 focus:ring-[#e50914]"
          >
            <option value="rating">Highest Rated</option>
            <option value="newest">Newest Releases</option>
            <option value="title">A – Z</option>
          </select>
        </div>
      </div>

      {/* Genre Selector Pills */}
      <div className="flex flex-wrap gap-2">
        {["All", ...GENRES].map((genre) => (
          <button
            key={genre}
            type="button"
            onClick={() => handleSelectGenre(genre)}
            className={cn(
              "rounded-full px-4 py-1.5 text-xs font-semibold transition-all border",
              selectedGenre.toLowerCase() === genre.toLowerCase()
                ? "bg-white text-black border-white shadow"
                : "bg-[#141414] text-zinc-300 border-white/10 hover:border-white/30 hover:text-white"
            )}
          >
            {genre}
          </button>
        ))}
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-5">
        {filtered.map((item) => (
          <ContentCard
            key={item.id}
            content={item}
            className="w-full [&>div]:w-full"
          />
        ))}
      </div>
    </div>
  );
}

export default function BrowsePage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-sm text-zinc-400">Loading catalog...</div>
      }
    >
      <BrowseContent />
    </Suspense>
  );
}
