"use client";

import Link from "next/link";
import { Check, Flame, Info, Play, Plus, Star } from "lucide-react";
import { useStreamStore } from "@/store/useStreamStore";
import { formatMinutes } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";

export default function Top10Page() {
  const { toast } = useToast();
  const catalog = useStreamStore((s) => s.catalog);
  const watchlist = useStreamStore((s) => s.watchlist);
  const toggleWatchlist = useStreamStore((s) => s.toggleWatchlist);
  const openDetailModal = useStreamStore((s) => s.openDetailModal);

  const top10 = catalog
    .filter((item) => typeof item.top10Rank === "number")
    .sort((a, b) => (a.top10Rank ?? 99) - (b.top10Rank ?? 99));

  return (
    <div className="px-4 sm:px-6 lg:px-10 pt-6 space-y-6">
      <div>
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#e50914]">
          <Flame className="h-4 w-4" />
          Daily Global Charts
        </div>
        <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
          Top 10 on StreamFlix Today
        </h1>
        <p className="mt-1 text-sm text-zinc-400">
          The most streamed movies and original series over the last 24 hours.
        </p>
      </div>

      <div className="space-y-4">
        {top10.map((item, idx) => {
          const rank = item.top10Rank ?? idx + 1;
          const isInList = watchlist.includes(item.id);
          return (
            <div
              key={item.id}
              className="group relative flex flex-col md:flex-row items-stretch md:items-center gap-4 sm:gap-6 rounded-xl bg-[#141414] border border-white/10 p-4 hover:border-white/25 transition-all"
            >
              <div className="flex items-center gap-4">
                <span className="top10-rank w-16 text-center text-6xl sm:text-7xl font-black leading-none shrink-0">
                  {rank}
                </span>

                <div
                  onClick={() => openDetailModal(item)}
                  className="relative h-28 w-48 sm:h-32 sm:w-56 shrink-0 overflow-hidden rounded-lg cursor-pointer"
                >
                  <img
                    src={item.backdropUrl}
                    alt={item.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                </div>
              </div>

              <div className="flex-1 min-w-0 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge className="bg-white/10 text-zinc-200 border-0 text-[10px] uppercase">
                    {item.type === "series" ? "Series" : "Movie"}
                  </Badge>
                  <span className="text-xs font-semibold text-emerald-400">
                    {item.matchPercent}% Match
                  </span>
                  <span className="text-xs text-zinc-400">{item.releaseYear}</span>
                  <span className="rounded border border-zinc-600 px-1.5 py-0.5 text-[10px] text-zinc-300">
                    {item.maturityRating}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-400">
                    <Star className="h-3 w-3 fill-current" />
                    {item.score.toFixed(1)}
                  </span>
                </div>

                <h2
                  onClick={() => openDetailModal(item)}
                  className="text-xl font-bold text-white cursor-pointer hover:text-[#e50914] transition-colors"
                >
                  {item.title}
                </h2>
                <p className="text-sm text-zinc-400 line-clamp-2">
                  {item.description}
                </p>
                <div className="text-xs text-zinc-500">
                  {item.genres.join(" • ")} •{" "}
                  {item.type === "series"
                    ? `${item.seasonsCount ?? 1} Seasons`
                    : formatMinutes(item.durationMinutes)}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Button
                  asChild
                  className="bg-white text-black hover:bg-zinc-200 font-bold"
                >
                  <Link href={`/watch/${item.id}`}>
                    <Play className="mr-1.5 h-4 w-4 fill-current" />
                    Play
                  </Link>
                </Button>

                <Button
                  variant="secondary"
                  size="icon"
                  onClick={async () => {
                    const added = await toggleWatchlist(item.id);
                    toast({
                      title: added ? "Added to My List" : "Removed from My List",
                      description: item.title,
                    });
                  }}
                  aria-label="Toggle My List"
                  className="bg-white/10 hover:bg-white/20 text-white"
                >
                  {isInList ? (
                    <Check className="h-4 w-4 text-emerald-400" />
                  ) : (
                    <Plus className="h-4 w-4" />
                  )}
                </Button>

                <Button
                  variant="secondary"
                  size="icon"
                  onClick={() => openDetailModal(item)}
                  aria-label="More Info"
                  className="bg-white/10 hover:bg-white/20 text-white"
                >
                  <Info className="h-4 w-4" />
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
