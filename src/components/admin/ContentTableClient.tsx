"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ExternalLink,
  Film,
  Flame,
  Loader2,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
  Tv,
} from "lucide-react";
import { useStreamStore } from "@/store/useStreamStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ContentForm } from "@/components/admin/ContentForm";
import { VideoUploadPanel } from "@/components/admin/VideoUploadPanel";
import { useToast } from "@/hooks/use-toast";
import type { ContentItem, UploadedVideo } from "@/types";

interface ContentTableClientProps {
  initialItems: ContentItem[];
  initialVideos: UploadedVideo[];
}

export function ContentTableClient({
  initialItems,
  initialVideos,
}: ContentTableClientProps) {
  const router = useRouter();
  const { toast } = useToast();
  const hydrateSession = useStreamStore((s) => s.hydrateSession);

  const [items, setItems] = useState<ContentItem[]>(initialItems);
  const [videos, setVideos] = useState<UploadedVideo[]>(initialVideos);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | "movie" | "series">("all");
  const [flagFilter, setFlagFilter] = useState<
    "all" | "featured" | "trending" | "top10"
  >("all");
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [prefilledVideoUrl, setPrefilledVideoUrl] = useState<string | undefined>(
    undefined
  );
  const [modalFormKey, setModalFormKey] = useState(0);
  const [deleteTarget, setDeleteTarget] = useState<ContentItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const handleVideoUploaded = (uploaded: UploadedVideo) => {
    setVideos((prev) => [
      uploaded,
      ...prev.filter((v) => v.url !== uploaded.url),
    ]);
  };

  const handleOpenAddModal = (videoUrl?: string) => {
    setPrefilledVideoUrl(videoUrl);
    setModalFormKey((k) => k + 1);
    setAddModalOpen(true);
  };

  const castSuggestions = useMemo(() => {
    const set = new Set<string>();
    for (const item of items) {
      for (const person of item.cast) {
        set.add(person);
      }
    }
    return Array.from(set);
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (typeFilter !== "all" && item.type !== typeFilter) return false;
      if (flagFilter === "featured" && !item.featured) return false;
      if (flagFilter === "trending" && !item.trending) return false;
      if (flagFilter === "top10" && typeof item.top10Rank !== "number")
        return false;
      if (!q) return true;
      return [
        item.title,
        item.slug,
        item.director,
        item.maturityRating,
        ...item.genres,
      ]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [items, search, typeFilter, flagFilter]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(
        `/api/admin/content/${encodeURIComponent(deleteTarget.id)}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        toast({
          title: "Delete failed",
          description: data.error || "Could not delete content item.",
          variant: "destructive",
        });
        return;
      }

      setItems((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      await hydrateSession();
      toast({
        title: "Content deleted",
        description: `"${deleteTarget.title}" was removed from the catalog.`,
      });
      setDeleteTarget(null);
      router.refresh();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Content Management
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Manage movies, series, ratings, genres, and merchandising placements ({items.length} titles).
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            asChild
            variant="outline"
            className="border-white/10 bg-[#141414] text-zinc-200 hover:bg-white/10 hover:text-white"
          >
            <Link href="/admin/content/new">
              <ExternalLink className="mr-2 h-4 w-4 text-zinc-400" />
              Full Page Form
            </Link>
          </Button>
          <Button
            type="button"
            onClick={() => handleOpenAddModal()}
            className="bg-[#e50914] hover:bg-[#f6121d] text-white font-semibold"
          >
            <Plus className="mr-2 h-4 w-4" />
            Add Content
          </Button>
        </div>
      </div>

      {/* Upload Video Section */}
      <VideoUploadPanel
        videos={videos}
        onVideoUploaded={handleVideoUploaded}
        onUseVideo={(video) => handleOpenAddModal(video.url)}
      />

      {/* Filters Toolbar */}
      <Card className="bg-[#141414] border-white/10">
        <CardContent className="p-4 flex flex-col md:flex-row md:items-center gap-3">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title, genre, director, rating..."
              className="pl-9 bg-[#0a0a0c] border-white/10 text-white placeholder:text-zinc-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(["all", "movie", "series"] as const).map((t) => (
              <Button
                key={t}
                type="button"
                size="sm"
                variant={typeFilter === t ? "default" : "outline"}
                onClick={() => setTypeFilter(t)}
                className={
                  typeFilter === t
                    ? "bg-[#e50914] hover:bg-[#f6121d] text-white"
                    : "border-white/10 bg-[#0a0a0c] text-zinc-300 hover:bg-white/10 hover:text-white"
                }
              >
                {t === "all" ? "All Types" : t === "movie" ? "Movies" : "Series"}
              </Button>
            ))}

            <select
              value={flagFilter}
              onChange={(e) =>
                setFlagFilter(
                  e.target.value as "all" | "featured" | "trending" | "top10"
                )
              }
              aria-label="Filter by placement"
              className="h-9 rounded-md border border-white/10 bg-[#0a0a0c] px-3 text-xs font-medium text-zinc-200 focus:outline-none focus:ring-2 focus:ring-[#e50914]"
            >
              <option value="all">All Placements</option>
              <option value="featured">Featured Only</option>
              <option value="trending">Trending Only</option>
              <option value="top10">Top 10 Ranked</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Content Table */}
      <Card className="bg-[#141414] border-white/10 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/10 bg-[#0a0a0c]/80 text-[11px] uppercase tracking-wider text-zinc-400">
              <tr>
                <th className="px-4 py-3.5 font-semibold">Title</th>
                <th className="px-4 py-3.5 font-semibold">Type</th>
                <th className="px-4 py-3.5 font-semibold">Genres</th>
                <th className="px-4 py-3.5 font-semibold">Rating</th>
                <th className="px-4 py-3.5 font-semibold text-center">
                  Featured
                </th>
                <th className="px-4 py-3.5 font-semibold text-center">
                  Trending
                </th>
                <th className="px-4 py-3.5 font-semibold text-center">
                  Top 10
                </th>
                <th className="px-4 py-3.5 font-semibold text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filteredItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-12 text-center text-sm text-zinc-500"
                  >
                    No content matches your current filters.
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-white/[0.03] transition-colors"
                  >
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3 min-w-[200px]">
                        <img
                          src={item.posterUrl}
                          alt={item.title}
                          className="h-12 w-9 rounded object-cover bg-zinc-900 border border-white/10 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-white">
                            {item.title}
                          </p>
                          <p className="truncate text-xs text-zinc-500">
                            {item.releaseYear} · {item.durationMinutes}m
                            {item.type === "series" && item.seasonsCount
                              ? ` · ${item.seasonsCount}S`
                              : ""}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3.5">
                      <Badge
                        variant="outline"
                        className="border-white/15 bg-white/5 text-zinc-200 capitalize gap-1"
                      >
                        {item.type === "series" ? (
                          <Tv className="h-3 w-3 text-sky-400" />
                        ) : (
                          <Film className="h-3 w-3 text-amber-400" />
                        )}
                        {item.type}
                      </Badge>
                    </td>

                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap gap-1 max-w-[220px]">
                        {item.genres.slice(0, 3).map((g) => (
                          <span
                            key={g}
                            className="rounded bg-white/5 border border-white/10 px-2 py-0.5 text-[11px] text-zinc-300"
                          >
                            {g}
                          </span>
                        ))}
                        {item.genres.length > 3 && (
                          <span className="text-[11px] text-zinc-500">
                            +{item.genres.length - 3}
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <span className="rounded border border-white/15 px-1.5 py-0.5 text-[11px] font-semibold text-zinc-200">
                          {item.maturityRating}
                        </span>
                        <span className="text-xs font-semibold text-amber-400">
                          ★ {item.score.toFixed(1)}
                        </span>
                      </div>
                    </td>

                    <td className="px-4 py-3.5 text-center">
                      {item.featured ? (
                        <Badge className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/20 gap-1">
                          <Star className="h-3 w-3 fill-emerald-400 text-emerald-400" />
                          Yes
                        </Badge>
                      ) : (
                        <span className="text-xs text-zinc-600">—</span>
                      )}
                    </td>

                    <td className="px-4 py-3.5 text-center">
                      {item.trending ? (
                        <Badge className="bg-[#e50914]/20 text-[#ff4d56] border border-[#e50914]/30 hover:bg-[#e50914]/20 gap-1">
                          <Flame className="h-3 w-3" />
                          Yes
                        </Badge>
                      ) : (
                        <span className="text-xs text-zinc-600">—</span>
                      )}
                    </td>

                    <td className="px-4 py-3.5 text-center">
                      {typeof item.top10Rank === "number" ? (
                        <span className="inline-flex h-6 min-w-[28px] items-center justify-center rounded bg-[#e50914]/15 border border-[#e50914]/30 px-1.5 text-xs font-bold text-[#ff4d56]">
                          #{item.top10Rank}
                        </span>
                      ) : (
                        <span className="text-xs text-zinc-600">—</span>
                      )}
                    </td>

                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          asChild
                          variant="outline"
                          size="sm"
                          className="h-8 border-white/10 bg-white/5 text-zinc-200 hover:bg-white/15 hover:text-white"
                        >
                          <Link href={`/admin/content/${item.id}/edit`}>
                            <Pencil className="mr-1.5 h-3.5 w-3.5" />
                            Edit
                          </Link>
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setDeleteTarget(item)}
                          className="h-8 border-red-500/20 bg-red-500/10 text-red-400 hover:bg-red-500/20 hover:text-red-300"
                        >
                          <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                          Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Add Content Modal */}
      <Dialog open={addModalOpen} onOpenChange={setAddModalOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-[#0a0a0c] border-white/10 text-white">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-white">
              Add New Content
            </DialogTitle>
            <DialogDescription className="text-zinc-400">
              Create a new movie or series entry in the StreamFlix catalog.
            </DialogDescription>
          </DialogHeader>
          <ContentForm
            key={modalFormKey}
            mode="create"
            compact
            initialVideoUrl={prefilledVideoUrl}
            availableVideos={videos}
            castSuggestions={castSuggestions}
            onVideoUploaded={handleVideoUploaded}
            onCancel={() => {
              setAddModalOpen(false);
              setPrefilledVideoUrl(undefined);
            }}
            onSuccess={(created) => {
              setItems((prev) => [created, ...prev]);
              setAddModalOpen(false);
              setPrefilledVideoUrl(undefined);
              router.refresh();
            }}
          />
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeleteTarget(null);
        }}
      >
        <DialogContent className="bg-[#141414] border-white/10 text-white">
          <DialogHeader>
            <DialogTitle>Delete Content</DialogTitle>
            <DialogDescription className="text-zinc-400">
              Are you sure you want to delete{" "}
              <span className="font-semibold text-white">
                {deleteTarget?.title}
              </span>
              ? This will also remove it from user watchlists and watch history.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={deleting}
              onClick={() => setDeleteTarget(null)}
              className="border-white/10 bg-white/5 text-zinc-200 hover:bg-white/10"
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={deleting}
              onClick={handleConfirmDelete}
              className="bg-[#e50914] hover:bg-[#f6121d] text-white"
            >
              {deleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Delete Title
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
