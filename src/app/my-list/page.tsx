"use client";

import Link from "next/link";
import { Bookmark, Compass } from "lucide-react";
import { useStreamStore } from "@/store/useStreamStore";
import { ContentCard } from "@/components/content/ContentCard";
import { Button } from "@/components/ui/button";

export default function MyListPage() {
  const catalog = useStreamStore((s) => s.catalog);
  const watchlist = useStreamStore((s) => s.watchlist);

  const items = watchlist
    .map((id) => catalog.find((item) => item.id === id))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  return (
    <div className="px-4 sm:px-6 lg:px-10 pt-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#e50914]">
            <Bookmark className="h-3.5 w-3.5" />
            Personal Watchlist
          </div>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            My List
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            {items.length} saved title{items.length === 1 ? "" : "s"} ready to stream.
          </p>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-white/10 bg-[#141414]/80 py-20 px-4 text-center">
          <Bookmark className="h-10 w-10 text-zinc-600 mb-3" />
          <h2 className="text-lg font-semibold text-white">
            Your watchlist is empty
          </h2>
          <p className="mt-1 max-w-md text-sm text-zinc-400">
            Click the plus button on any movie or series to bookmark it here for quick access.
          </p>
          <Button
            asChild
            className="mt-5 bg-[#e50914] hover:bg-[#f6121d] text-white"
          >
            <Link href="/browse">
              <Compass className="mr-2 h-4 w-4" />
              Browse Catalog
            </Link>
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-5">
          {items.map((item) => (
            <ContentCard
              key={item.id}
              content={item}
              className="w-full [&>div]:w-full"
            />
          ))}
        </div>
      )}
    </div>
  );
}
