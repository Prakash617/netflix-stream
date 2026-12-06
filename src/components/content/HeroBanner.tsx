"use client";

import Link from "next/link";
import { Check, Info, Play, Plus, Star } from "lucide-react";
import type { ContentItem } from "@/types";
import { useStreamStore } from "@/store/useStreamStore";
import { formatMinutes } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";

interface HeroBannerProps {
  content: ContentItem;
}

export function HeroBanner({ content }: HeroBannerProps) {
  const { toast } = useToast();
  const openDetailModal = useStreamStore((s) => s.openDetailModal);
  const watchlist = useStreamStore((s) => s.watchlist);
  const toggleWatchlist = useStreamStore((s) => s.toggleWatchlist);

  const isInList = watchlist.includes(content.id);

  const handleWatchlist = async () => {
    const added = await toggleWatchlist(content.id);
    toast({
      title: added ? "Added to My List" : "Removed from My List",
      description: content.title,
    });
  };

  return (
    <section className="relative -mt-16 min-h-[520px] sm:min-h-[580px] lg:min-h-[640px] w-full overflow-hidden flex items-end">
      {/* Backdrop Image */}
      <img
        src={content.backdropUrl}
        alt={content.title}
        className="absolute inset-0 h-full w-full object-cover object-center scale-[1.02]"
      />

      {/* Cinematic Vignette Overlays */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#0a0a0c] via-[#0a0a0c]/75 to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0c] via-[#0a0a0c]/30 to-transparent" />

      {/* Content */}
      <div className="relative z-10 w-full max-w-3xl px-4 sm:px-6 lg:px-10 pb-12 sm:pb-16 pt-28 animate-fade-in">
        <div className="flex flex-wrap items-center gap-2.5 mb-3">
          <Badge className="bg-[#e50914] hover:bg-[#e50914] text-white border-0 font-bold tracking-wide uppercase text-[10px]">
            Featured Original
          </Badge>
          {content.top10Rank && (
            <Badge
              variant="secondary"
              className="bg-white/10 text-zinc-100 border border-white/15 text-[11px]"
            >
              #{content.top10Rank} Today
            </Badge>
          )}
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-400">
            <Star className="h-3.5 w-3.5 fill-current" />
            {content.score.toFixed(1)}
          </span>
        </div>

        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-white drop-shadow-md">
          {content.title}
        </h1>

        <p className="mt-2 text-base sm:text-lg font-medium text-zinc-200">
          {content.tagline}
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-3 text-xs sm:text-sm text-zinc-300">
          <span className="font-semibold text-emerald-400">
            {content.matchPercent}% Match
          </span>
          <span>{content.releaseYear}</span>
          <span className="rounded border border-zinc-500 px-1.5 py-0.5 text-[11px] font-semibold">
            {content.maturityRating}
          </span>
          <span>
            {content.type === "series"
              ? `${content.seasonsCount ?? 1} Seasons`
              : formatMinutes(content.durationMinutes)}
          </span>
          <span className="hidden sm:inline text-zinc-400">
            {content.genres.join(" • ")}
          </span>
        </div>

        <p className="mt-4 max-w-xl text-sm sm:text-base leading-relaxed text-zinc-300 line-clamp-3">
          {content.description}
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Button
            asChild
            size="lg"
            className="bg-white text-black hover:bg-zinc-200 font-bold px-6 shadow-xl"
          >
            <Link href={`/watch/${content.id}`}>
              <Play className="mr-2 h-5 w-5 fill-current" />
              Play Now
            </Link>
          </Button>

          <Button
            size="lg"
            variant="secondary"
            onClick={() => openDetailModal(content)}
            className="bg-zinc-700/75 hover:bg-zinc-700 text-white border border-white/10 backdrop-blur-sm font-semibold px-6"
          >
            <Info className="mr-2 h-5 w-5" />
            More Info
          </Button>

          <Button
            size="lg"
            variant="outline"
            onClick={handleWatchlist}
            className="bg-black/40 border-white/20 hover:bg-white/15 text-white backdrop-blur-sm"
            aria-label={isInList ? "Remove from My List" : "Add to My List"}
          >
            {isInList ? (
              <>
                <Check className="mr-2 h-4 w-4 text-emerald-400" />
                In My List
              </>
            ) : (
              <>
                <Plus className="mr-2 h-4 w-4" />
                My List
              </>
            )}
          </Button>
        </div>
      </div>
    </section>
  );
}
