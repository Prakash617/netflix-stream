"use client";

import Link from "next/link";
import { Check, Info, Play, Plus, Star, X } from "lucide-react";
import type { ContentItem, WatchHistoryItem } from "@/types";
import { useStreamStore } from "@/store/useStreamStore";
import { cn, formatDuration, formatMinutes } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";

interface ContentCardProps {
  content: ContentItem;
  watchProgress?: WatchHistoryItem;
  rank?: number;
  variant?: "landscape" | "poster";
  className?: string;
}

export function ContentCard({
  content,
  watchProgress,
  rank,
  variant = "landscape",
  className,
}: ContentCardProps) {
  const { toast } = useToast();
  const openDetailModal = useStreamStore((s) => s.openDetailModal);
  const watchlist = useStreamStore((s) => s.watchlist);
  const toggleWatchlist = useStreamStore((s) => s.toggleWatchlist);
  const removeFromHistory = useStreamStore((s) => s.removeFromHistory);

  const isInList = watchlist.includes(content.id);
  const progressPercent = watchProgress
    ? Math.min(
        100,
        Math.max(
          4,
          Math.round(
            (watchProgress.progressSeconds /
              Math.max(1, watchProgress.durationSeconds)) *
              100
          )
        )
      )
    : 0;

  const playHref =
    content.type === "series" && watchProgress?.episodeId
      ? `/watch/${content.id}?episode=${encodeURIComponent(
          watchProgress.episodeId
        )}`
      : `/watch/${content.id}`;

  const handleToggleWatchlist = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const added = await toggleWatchlist(content.id);
    toast({
      title: added ? "Added to My List" : "Removed from My List",
      description: content.title,
    });
  };

  const handleOpenInfo = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    openDetailModal(content);
  };

  const handleRemoveHistory = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    await removeFromHistory(content.id);
    toast({
      title: "Removed from Continue Watching",
      description: content.title,
    });
  };

  const imageUrl =
    variant === "poster" ? content.posterUrl : content.backdropUrl;

  return (
    <div
      className={cn(
        "group relative shrink-0 select-none",
        rank ? "flex items-end" : "",
        className
      )}
    >
      {typeof rank === "number" && (
        <span
          aria-hidden="true"
          className="top10-rank -mr-4 z-0 text-[110px] sm:text-[130px] font-black leading-[0.82] tracking-tighter"
        >
          {rank}
        </span>
      )}

      <Card
        onClick={() => openDetailModal(content)}
        className={cn(
          "relative z-10 overflow-hidden bg-[#141414] border-white/10 cursor-pointer transition-all duration-300 ease-out",
          "group-hover:scale-[1.04] group-hover:z-20 group-hover:border-white/30 group-hover:shadow-2xl group-hover:shadow-black/80",
          variant === "poster"
            ? "w-[155px] sm:w-[175px] aspect-[2/3]"
            : "w-[240px] sm:w-[270px] aspect-video"
        )}
      >
        <img
          src={imageUrl}
          alt={content.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />

        {/* Default subtle gradient & title */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />

        {/* Top badges */}
        <div className="absolute top-2 left-2 right-2 flex items-center justify-between gap-1">
          <span className="rounded bg-black/70 backdrop-blur-sm px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-zinc-200 border border-white/10">
            {content.type === "series" ? "Series" : "Movie"}
          </span>

          {watchProgress ? (
            <button
              type="button"
              onClick={handleRemoveHistory}
              title="Remove from Continue Watching"
              aria-label={`Remove ${content.title} from Continue Watching`}
              className="flex h-6 w-6 items-center justify-center rounded-full bg-black/70 text-zinc-300 opacity-0 group-hover:opacity-100 hover:bg-black hover:text-white transition-all"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : (
            <span className="inline-flex items-center gap-0.5 rounded bg-black/70 backdrop-blur-sm px-1.5 py-0.5 text-[10px] font-semibold text-amber-400">
              <Star className="h-2.5 w-2.5 fill-current" />
              {content.score.toFixed(1)}
            </span>
          )}
        </div>

        {/* Bottom Info & Hover Overlay Actions */}
        <div className="absolute inset-x-0 bottom-0 p-3 flex flex-col justify-end">
          {/* Quick Action Buttons visible on hover / focus-within */}
          <div className="mb-2 flex items-center gap-1.5 opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200">
            <Link
              href={playHref}
              onClick={(e) => e.stopPropagation()}
              aria-label={`Play ${content.title}`}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-black hover:bg-zinc-200 transition-colors shadow"
            >
              <Play className="h-4 w-4 fill-current ml-0.5" />
            </Link>

            <button
              type="button"
              onClick={handleToggleWatchlist}
              aria-label={
                isInList
                  ? `Remove ${content.title} from My List`
                  : `Add ${content.title} to My List`
              }
              className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-900/90 text-white border border-white/25 hover:border-white transition-colors"
            >
              {isInList ? (
                <Check className="h-4 w-4 text-emerald-400" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={handleOpenInfo}
              aria-label={`More info about ${content.title}`}
              className="ml-auto flex h-8 w-8 items-center justify-center rounded-full bg-zinc-900/90 text-white border border-white/25 hover:border-white transition-colors"
            >
              <Info className="h-4 w-4" />
            </button>
          </div>

          <h3 className="text-sm font-bold text-white truncate drop-shadow">
            {content.title}
          </h3>

          <div className="mt-0.5 flex items-center gap-2 text-[11px] text-zinc-300">
            <span className="font-semibold text-emerald-400">
              {content.matchPercent}%
            </span>
            <span className="rounded border border-zinc-500/80 px-1 text-[10px]">
              {content.maturityRating}
            </span>
            <span className="truncate text-zinc-400">
              {watchProgress
                ? `${formatDuration(watchProgress.progressSeconds)} left`
                : content.type === "series"
                ? `${content.seasonsCount ?? 1}S`
                : formatMinutes(content.durationMinutes)}
            </span>
          </div>

          <p className="mt-0.5 hidden group-hover:block text-[10px] text-zinc-400 truncate">
            {content.genres.slice(0, 3).join(" • ")}
          </p>
        </div>

        {/* Continue Watching Progress Bar */}
        {watchProgress && (
          <div className="absolute inset-x-0 bottom-0 h-1 bg-zinc-800">
            <div
              className="h-full bg-[#e50914] transition-all"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        )}
      </Card>
    </div>
  );
}
