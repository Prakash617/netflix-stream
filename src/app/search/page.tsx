"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Search as SearchIcon, SlidersHorizontal, X } from "lucide-react";
import { GENRES } from "@/data/seed";
import type { ContentItem } from "@/types";
import { ContentCard } from "@/components/content/ContentCard";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

function SearchContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const initialQ = searchParams.get("q") || "";

  const [query, setQuery] = useState(initialQ);
  const [selectedGenre, setSelectedGenre] = useState<string>("All");
  const [typeFilter, setTypeFilter] = useState<"all" | "movie" | "series">("all");
  const [sortBy, setSortBy] = useState<"relevance" | "newest" | "rating">("relevance");
  const [results, setResults] = useState<ContentItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setQuery(initialQ);
  }, [initialQ]);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (query.trim()) params.set("q", query.trim());
        if (selectedGenre !== "All") params.set("genre", selectedGenre);
        if (typeFilter !== "all") params.set("type", typeFilter);
        if (sortBy !== "relevance") params.set("sort", sortBy);

        const res = await fetch(`/api/content?${params.toString()}`);
        if (res.ok && active) {
          const data = await res.json();
          setResults(data.items ?? []);
        }
      } finally {
        if (active) setLoading(false);
      }
    }, 150);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, selectedGenre, typeFilter, sortBy]);

  const clearFilters = () => {
    setQuery("");
    setSelectedGenre("All");
    setTypeFilter("all");
    setSortBy("relevance");
    router.replace("/search");
  };

  return (
    <div className="px-4 sm:px-6 lg:px-10 pt-6 space-y-6">
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Search Catalog
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Find movies, original series, directors, cast, and genres.
          </p>
        </div>

        {/* Search Bar & Type Toggles */}
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search titles, actors, directors, themes..."
              className="h-11 pl-10 pr-10 bg-[#141414] border-white/10 text-white placeholder:text-zinc-500 focus-visible:ring-[#e50914]"
              autoFocus
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search query"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {(["all", "movie", "series"] as const).map((t) => (
              <Button
                key={t}
                variant={typeFilter === t ? "default" : "secondary"}
                size="sm"
                onClick={() => setTypeFilter(t)}
                className={cn(
                  "h-11 px-4 capitalize",
                  typeFilter === t
                    ? "bg-[#e50914] hover:bg-[#f6121d] text-white"
                    : "bg-[#141414] border border-white/10 text-zinc-300 hover:bg-white/10"
                )}
              >
                {t === "all" ? "All" : t === "movie" ? "Movies" : "TV Shows"}
              </Button>
            ))}

            <div className="relative flex items-center">
              <SlidersHorizontal className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-zinc-400" />
              <select
                value={sortBy}
                onChange={(e) =>
                  setSortBy(e.target.value as "relevance" | "newest" | "rating")
                }
                aria-label="Sort results"
                className="h-11 rounded-md bg-[#141414] border border-white/10 pl-8 pr-3 text-xs font-medium text-zinc-200 focus:outline-none focus:ring-2 focus:ring-[#e50914]"
              >
                <option value="relevance">Relevance</option>
                <option value="rating">Top Rated</option>
                <option value="newest">Newest</option>
              </select>
            </div>
          </div>
        </div>

        {/* Genre Filter Pills */}
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
          {["All", ...GENRES].map((genre) => (
            <button
              key={genre}
              type="button"
              onClick={() => setSelectedGenre(genre)}
              className={cn(
                "shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors border",
                selectedGenre === genre
                  ? "bg-white text-black border-white"
                  : "bg-[#141414] text-zinc-300 border-white/10 hover:border-white/30 hover:text-white"
              )}
            >
              {genre}
            </button>
          ))}
        </div>
      </div>

      {/* Results Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs text-zinc-400">
          <span>
            {loading
              ? "Searching catalog..."
              : `${results.length} title${results.length === 1 ? "" : "s"} found`}
          </span>
          {(query || selectedGenre !== "All" || typeFilter !== "all") && (
            <button
              type="button"
              onClick={clearFilters}
              className="text-[#e50914] hover:underline font-medium"
            >
              Reset filters
            </button>
          )}
        </div>

        {!loading && results.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-white/10 bg-[#141414]/70 py-16 px-4 text-center">
            <SearchIcon className="h-10 w-10 text-zinc-600 mb-3" />
            <h2 className="text-lg font-semibold text-white">
              No matching titles
            </h2>
            <p className="mt-1 max-w-md text-sm text-zinc-400">
              Try searching for another keyword, genre, or clear your active filters.
            </p>
            <Button
              onClick={clearFilters}
              className="mt-4 bg-[#e50914] hover:bg-[#f6121d] text-white"
            >
              Clear All Filters
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-5">
            {results.map((item) => (
              <ContentCard
                key={item.id}
                content={item}
                className="w-full [&>div]:w-full"
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-sm text-zinc-400">Loading search...</div>
      }
    >
      <SearchContent />
    </Suspense>
  );
}
