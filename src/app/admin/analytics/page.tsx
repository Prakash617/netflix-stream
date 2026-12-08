import Link from "next/link";
import {
  BarChart3,
  Clock,
  Eye,
  Film,
  Flame,
  PlayCircle,
  TrendingUp,
} from "lucide-react";
import { getAdminStats } from "@/lib/store";
import { formatDuration } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

const BUCKET_COLORS = [
  "bg-zinc-500",
  "bg-amber-500",
  "bg-sky-500",
  "bg-emerald-500",
  "bg-[#e50914]",
];

export default function AdminAnalyticsPage() {
  const stats = getAdminStats();

  const totalWatchMinutes = Math.round(stats.totalWatchSeconds / 60);

  const summaryCards = [
    {
      label: "Watch History Entries",
      value: stats.totalWatchHistoryEntries,
      sublabel: "Across registered & guest viewers",
      icon: PlayCircle,
      accent: "text-[#e50914]",
      bg: "bg-[#e50914]/15",
    },
    {
      label: "Unique Titles Watched",
      value: stats.uniqueTitlesWatched,
      sublabel: `Out of ${stats.totalContent} catalog items`,
      icon: Eye,
      accent: "text-sky-400",
      bg: "bg-sky-500/15",
    },
    {
      label: "Avg. Completion Rate",
      value: `${stats.avgCompletionPercent}%`,
      sublabel: "Average progress per session",
      icon: TrendingUp,
      accent: "text-emerald-400",
      bg: "bg-emerald-500/15",
    },
    {
      label: "Total Stream Time",
      value:
        totalWatchMinutes >= 60
          ? `${Math.floor(totalWatchMinutes / 60)}h ${totalWatchMinutes % 60}m`
          : `${totalWatchMinutes}m`,
      sublabel: `${formatDuration(stats.totalWatchSeconds)} tracked playback`,
      icon: Clock,
      accent: "text-amber-400",
      bg: "bg-amber-500/15",
    },
  ];

  const maxGenreContent = Math.max(
    1,
    ...stats.genreStats.map((g) => g.contentCount)
  );

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
          Streaming Analytics
        </h1>
        <p className="mt-1 text-sm text-zinc-400">
          Watch history engagement, top performing titles, and playback completion distribution.
        </p>
      </div>

      {/* Top Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <Card key={card.label} className="bg-[#141414] border-white/10">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  {card.label}
                </CardTitle>
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-lg ${card.bg}`}
                >
                  <Icon className={`h-4 w-4 ${card.accent}`} />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-extrabold text-white">
                  {card.value}
                </div>
                <p className="mt-1.5 text-xs text-zinc-400">{card.sublabel}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Most Watched + Progress Distribution */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Most Watched Content Table */}
        <Card className="bg-[#141414] border-white/10 lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between border-b border-white/10 pb-4">
            <div className="flex items-center gap-2">
              <Flame className="h-4 w-4 text-[#e50914]" />
              <CardTitle className="text-base font-semibold text-white">
                Most Watched Content
              </CardTitle>
            </div>
            <span className="text-xs text-zinc-400">
              Ranked by watch sessions
            </span>
          </CardHeader>
          <CardContent className="p-0">
            {stats.mostWatchedContent.length === 0 ? (
              <div className="py-12 text-center text-sm text-zinc-500">
                No watch history data available yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-white/10 bg-[#0a0a0c]/60 text-[11px] uppercase tracking-wider text-zinc-400">
                    <tr>
                      <th className="px-4 py-3 font-semibold">#</th>
                      <th className="px-4 py-3 font-semibold">Title</th>
                      <th className="px-4 py-3 font-semibold text-right">
                        Watches
                      </th>
                      <th className="px-4 py-3 font-semibold text-right">
                        Viewers
                      </th>
                      <th className="px-4 py-3 font-semibold">Avg Progress</th>
                      <th className="px-4 py-3 font-semibold text-right">
                        Watchlist
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {stats.mostWatchedContent.map((item, idx) => (
                      <tr
                        key={item.contentId}
                        className="hover:bg-white/[0.03] transition-colors"
                      >
                        <td className="px-4 py-3.5 font-bold text-zinc-400">
                          {idx + 1}
                        </td>
                        <td className="px-4 py-3.5">
                          <Link
                            href={`/admin/content/${item.contentId}/edit`}
                            className="flex items-center gap-3 group"
                          >
                            <img
                              src={item.posterUrl}
                              alt={item.title}
                              className="h-11 w-8 rounded object-cover bg-zinc-900 shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-white group-hover:text-[#e50914] transition-colors">
                                {item.title}
                              </p>
                              <p className="text-xs text-zinc-400 capitalize">
                                {item.type} · {item.genres.slice(0, 2).join(", ")}
                              </p>
                            </div>
                          </Link>
                        </td>
                        <td className="px-4 py-3.5 text-right font-semibold text-white">
                          {item.watchCount}
                        </td>
                        <td className="px-4 py-3.5 text-right text-zinc-300">
                          {item.uniqueViewers}
                        </td>
                        <td className="px-4 py-3.5 min-w-[140px]">
                          <div className="flex items-center gap-2">
                            <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
                              <div
                                className="h-full rounded-full bg-[#e50914]"
                                style={{ width: `${item.avgProgressPercent}%` }}
                              />
                            </div>
                            <span className="w-9 text-right text-xs font-medium text-zinc-300">
                              {item.avgProgressPercent}%
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <Badge
                            variant="secondary"
                            className="bg-white/5 text-zinc-300 border border-white/10"
                          >
                            {item.watchlistSaves}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Progress Distribution */}
        <Card className="bg-[#141414] border-white/10">
          <CardHeader className="border-b border-white/10 pb-4">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-[#e50914]" />
              <CardTitle className="text-base font-semibold text-white">
                Progress Distribution
              </CardTitle>
            </div>
            <p className="text-xs text-zinc-400">
              Breakdown of watch history entries by completion bucket.
            </p>
          </CardHeader>
          <CardContent className="pt-5 space-y-4">
            {stats.progressDistribution.map((bucket, idx) => (
              <div key={bucket.range} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <div>
                    <span className="font-semibold text-white">
                      {bucket.label}
                    </span>{" "}
                    <span className="text-zinc-500">({bucket.range})</span>
                  </div>
                  <span className="font-medium text-zinc-300">
                    {bucket.count} ({bucket.percent}%)
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className={`h-full rounded-full transition-all ${BUCKET_COLORS[idx] || "bg-[#e50914]"}`}
                    style={{ width: `${bucket.percent}%` }}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Genre Distribution */}
      <Card className="bg-[#141414] border-white/10">
        <CardHeader className="border-b border-white/10 pb-4">
          <div className="flex items-center gap-2">
            <Film className="h-4 w-4 text-[#e50914]" />
            <CardTitle className="text-base font-semibold text-white">
              Catalog & Engagement by Genre
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent className="pt-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {stats.genreStats.map((g) => (
              <div
                key={g.genre}
                className="rounded-lg bg-[#0a0a0c] border border-white/10 p-3.5 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-white">
                    {g.genre}
                  </span>
                  <span className="text-xs text-zinc-400">
                    {g.contentCount} {g.contentCount === 1 ? "title" : "titles"}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-[#e50914]"
                    style={{
                      width: `${Math.round((g.contentCount / maxGenreContent) * 100)}%`,
                    }}
                  />
                </div>
                <p className="text-[11px] text-zinc-500">
                  {g.watchCount} watch {g.watchCount === 1 ? "entry" : "entries"}
                </p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
