"use client";

import { useMemo } from "react";
import { useStreamStore } from "@/store/useStreamStore";
import type { WatchHistoryItem } from "@/types";
import { HeroBanner } from "@/components/content/HeroBanner";
import { ContentRow } from "@/components/content/ContentRow";

export default function HomePage() {
  const catalog = useStreamStore((s) => s.catalog);
  const watchlist = useStreamStore((s) => s.watchlist);
  const watchHistory = useStreamStore((s) => s.watchHistory);

  const featured = useMemo(
    () => catalog.find((item) => item.featured) || catalog[0],
    [catalog]
  );

  const historyMap = useMemo(() => {
    const map: Record<string, WatchHistoryItem> = {};
    for (const entry of watchHistory) {
      map[entry.contentId] = entry;
    }
    return map;
  }, [watchHistory]);

  const continueWatchingItems = useMemo(() => {
    return watchHistory
      .map((entry) => catalog.find((c) => c.id === entry.contentId))
      .filter((c): c is NonNullable<typeof c> => Boolean(c));
  }, [watchHistory, catalog]);

  const myListItems = useMemo(() => {
    return watchlist
      .map((id) => catalog.find((c) => c.id === id))
      .filter((c): c is NonNullable<typeof c> => Boolean(c));
  }, [watchlist, catalog]);

  const trendingItems = useMemo(
    () => catalog.filter((item) => item.trending),
    [catalog]
  );

  const newReleaseItems = useMemo(
    () => catalog.filter((item) => item.newRelease),
    [catalog]
  );

  const top10Items = useMemo(
    () =>
      catalog
        .filter((item) => typeof item.top10Rank === "number")
        .sort((a, b) => (a.top10Rank ?? 99) - (b.top10Rank ?? 99)),
    [catalog]
  );

  const sciFiThrillers = useMemo(
    () =>
      catalog.filter(
        (item) =>
          item.genres.includes("Sci-Fi") || item.genres.includes("Thriller")
      ),
    [catalog]
  );

  const actionAdventure = useMemo(
    () =>
      catalog.filter(
        (item) =>
          item.genres.includes("Action") || item.genres.includes("Adventure")
      ),
    [catalog]
  );

  return (
    <div className="space-y-4">
      {featured && <HeroBanner content={featured} />}

      <div className="-mt-8 relative z-20 space-y-4">
        {continueWatchingItems.length > 0 && (
          <ContentRow
            title="Continue Watching"
            subtitle="Pick up right where you left off"
            items={continueWatchingItems}
            historyMap={historyMap}
          />
        )}

        <ContentRow
          title="Trending Now"
          items={trendingItems}
          viewAllHref="/browse"
        />

        <ContentRow
          title="Top 10 Today"
          subtitle="Most watched titles across StreamFlix"
          items={top10Items}
          ranked
          viewAllHref="/top-10"
        />

        <ContentRow
          title="New Releases"
          items={newReleaseItems}
          viewAllHref="/browse?sort=newest"
        />

        {myListItems.length > 0 && (
          <ContentRow
            title="My List"
            subtitle="Saved to watch later"
            items={myListItems}
            viewAllHref="/my-list"
          />
        )}

        <ContentRow
          title="Sci-Fi & Mind-Bending Thrillers"
          items={sciFiThrillers}
          viewAllHref="/browse?genre=Sci-Fi"
        />

        <ContentRow
          title="Action & High-Stakes Adventures"
          items={actionAdventure}
          viewAllHref="/browse?genre=Action"
        />
      </div>
    </div>
  );
}
