"use client";

import Link from "next/link";
import { Check, Play, Plus, Star } from "lucide-react";
import { useStreamStore } from "@/store/useStreamStore";
import { formatDuration, formatMinutes } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";

export function ContentDetailDialog() {
  const { toast } = useToast();
  const content = useStreamStore((s) => s.selectedContent);
  const closeDetailModal = useStreamStore((s) => s.closeDetailModal);
  const openDetailModal = useStreamStore((s) => s.openDetailModal);
  const catalog = useStreamStore((s) => s.catalog);
  const watchlist = useStreamStore((s) => s.watchlist);
  const watchHistory = useStreamStore((s) => s.watchHistory);
  const toggleWatchlist = useStreamStore((s) => s.toggleWatchlist);

  if (!content) return null;

  const isInWatchlist = watchlist.includes(content.id);
  const historyItem = watchHistory.find((h) => h.contentId === content.id);
  const playHref =
    content.type === "series" && historyItem?.episodeId
      ? `/watch/${content.id}?episode=${encodeURIComponent(historyItem.episodeId)}`
      : `/watch/${content.id}`;

  const similarTitles = catalog
    .filter(
      (item) =>
        item.id !== content.id &&
        item.genres.some((g) => content.genres.includes(g))
    )
    .slice(0, 6);

  const handleToggleList = async () => {
    const added = await toggleWatchlist(content.id);
    toast({
      title: added ? "Added to My List" : "Removed from My List",
      description: content.title,
    });
  };

  return (
    <Dialog open={Boolean(content)} onOpenChange={(open) => !open && closeDetailModal()}>
      <DialogContent className="max-w-3xl p-0 overflow-hidden bg-[#141414] border-white/10 text-zinc-100 max-h-[90vh]">
        <DialogTitle className="sr-only">{content.title}</DialogTitle>
        <DialogDescription className="sr-only">
          {content.description}
        </DialogDescription>

        <ScrollArea className="max-h-[90vh]">
          {/* Hero Preview Header */}
          <div className="relative h-64 sm:h-80 w-full overflow-hidden">
            <img
              src={content.backdropUrl}
              alt={content.title}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#141414] via-[#141414]/40 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-6">
              <div className="flex flex-wrap items-center gap-2 mb-2">
                {content.top10Rank && (
                  <Badge className="bg-[#e50914] text-white border-0 font-bold">
                    #{content.top10Rank} in Top 10
                  </Badge>
                )}
                <Badge
                  variant="secondary"
                  className="bg-white/15 text-white border-0 uppercase text-[10px]"
                >
                  {content.type === "series" ? "Series" : "Movie"}
                </Badge>
                <Badge
                  variant="outline"
                  className="border-white/25 text-zinc-200 text-[10px]"
                >
                  4K Ultra HD
                </Badge>
              </div>

              <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                {content.title}
              </h2>
              <p className="mt-1 text-sm text-zinc-300 italic">{content.tagline}</p>

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <Button
                  asChild
                  size="lg"
                  className="bg-white text-black hover:bg-zinc-200 font-bold"
                  onClick={() => closeDetailModal()}
                >
                  <Link href={playHref}>
                    <Play className="mr-2 h-4 w-4 fill-current" />
                    {historyItem ? "Resume" : "Play"}
                  </Link>
                </Button>

                <Button
                  variant="secondary"
                  size="lg"
                  onClick={handleToggleList}
                  className="bg-white/15 text-white hover:bg-white/25 border border-white/15"
                >
                  {isInWatchlist ? (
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
          </div>

          {/* Metadata & Description */}
          <div className="p-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="md:col-span-2 space-y-3">
                <div className="flex flex-wrap items-center gap-3 text-sm">
                  <span className="font-semibold text-emerald-400">
                    {content.matchPercent}% Match
                  </span>
                  <span className="text-zinc-300">{content.releaseYear}</span>
                  <span className="rounded border border-zinc-600 px-1.5 py-0.5 text-xs text-zinc-300">
                    {content.maturityRating}
                  </span>
                  <span className="text-zinc-300">
                    {content.type === "series"
                      ? `${content.seasonsCount ?? 1} Season${
                          (content.seasonsCount ?? 1) > 1 ? "s" : ""
                        }`
                      : formatMinutes(content.durationMinutes)}
                  </span>
                  <span className="inline-flex items-center gap-1 text-amber-400 font-medium">
                    <Star className="h-3.5 w-3.5 fill-current" />
                    {content.score.toFixed(1)}
                  </span>
                </div>
                <p className="text-sm leading-relaxed text-zinc-200">
                  {content.description}
                </p>
              </div>

              <div className="space-y-2 text-xs text-zinc-400">
                <div>
                  <span className="text-zinc-500">Cast: </span>
                  <span className="text-zinc-200">{content.cast.join(", ")}</span>
                </div>
                <div>
                  <span className="text-zinc-500">Director: </span>
                  <span className="text-zinc-200">{content.director}</span>
                </div>
                <div>
                  <span className="text-zinc-500">Genres: </span>
                  <span className="text-zinc-200">{content.genres.join(", ")}</span>
                </div>
              </div>
            </div>

            {/* Episodes for Series */}
            {content.type === "series" && content.episodes && content.episodes.length > 0 && (
              <>
                <Separator className="bg-white/10" />
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-white">Episodes</h3>
                    <span className="text-xs text-zinc-400">
                      Season 1 • {content.episodes.length} Episodes
                    </span>
                  </div>
                  <div className="space-y-2.5">
                    {content.episodes.map((ep) => {
                      const isCurrentEp = historyItem?.episodeId === ep.id;
                      return (
                        <Link
                          key={ep.id}
                          href={`/watch/${content.id}?episode=${encodeURIComponent(ep.id)}`}
                          onClick={() => closeDetailModal()}
                          className="group flex flex-col sm:flex-row gap-4 rounded-lg bg-[#1c1c20]/80 p-3 border border-white/5 hover:border-white/20 hover:bg-[#232329] transition-all"
                        >
                          <div className="relative h-28 sm:h-20 sm:w-36 shrink-0 overflow-hidden rounded-md bg-zinc-900">
                            <img
                              src={ep.thumbnailUrl}
                              alt={ep.title}
                              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                            />
                            <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity">
                              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-black">
                                <Play className="h-4 w-4 fill-current ml-0.5" />
                              </span>
                            </div>
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <h4 className="text-sm font-semibold text-white truncate">
                                {ep.episodeNumber}. {ep.title}
                                {isCurrentEp && (
                                  <span className="ml-2 text-[11px] font-medium text-[#e50914]">
                                    Watching
                                  </span>
                                )}
                              </h4>
                              <span className="text-xs text-zinc-400 shrink-0">
                                {formatDuration(ep.durationSeconds)}
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-zinc-400 line-clamp-2">
                              {ep.description}
                            </p>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {/* Similar Titles */}
            {similarTitles.length > 0 && (
              <>
                <Separator className="bg-white/10" />
                <div className="space-y-3">
                  <h3 className="text-lg font-bold text-white">More Like This</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {similarTitles.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => openDetailModal(item)}
                        className="group text-left overflow-hidden rounded-lg bg-[#1c1c20] border border-white/5 hover:border-white/20 transition-all"
                      >
                        <div className="relative aspect-video w-full overflow-hidden">
                          <img
                            src={item.backdropUrl}
                            alt={item.title}
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                          <span className="absolute bottom-2 left-2 text-xs font-semibold text-white line-clamp-1">
                            {item.title}
                          </span>
                        </div>
                        <div className="p-2.5">
                          <div className="flex items-center justify-between text-[11px] text-zinc-400">
                            <span className="text-emerald-400 font-medium">
                              {item.matchPercent}% Match
                            </span>
                            <span>{item.releaseYear}</span>
                          </div>
                          <p className="mt-1 text-[11px] text-zinc-400 line-clamp-2">
                            {item.description}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
