import Link from "next/link";
import {
  Activity,
  ArrowRight,
  BarChart3,
  Bookmark,
  Clock,
  Film,
  Flame,
  Pencil,
  Play,
  Plus,
  Star,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import { getAdminStats, getAllContent } from "@/lib/store";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { AdminActivityItem } from "@/types";

export const dynamic = "force-dynamic";

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Recently";
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getActivityIcon(type: AdminActivityItem["type"]) {
  switch (type) {
    case "watch":
      return <Play className="h-3.5 w-3.5 text-[#e50914]" />;
    case "user_joined":
      return <UserPlus className="h-3.5 w-3.5 text-emerald-400" />;
    case "content_created":
      return <Plus className="h-3.5 w-3.5 text-sky-400" />;
    case "content_updated":
      return <Pencil className="h-3.5 w-3.5 text-amber-400" />;
    case "content_deleted":
      return <Trash2 className="h-3.5 w-3.5 text-red-400" />;
  }
}

export default function AdminDashboardPage() {
  const stats = getAdminStats();
  const catalog = getAllContent();
  const featuredItems = catalog.filter((c) => c.featured);
  const topRanked = catalog
    .filter((c) => typeof c.top10Rank === "number")
    .sort((a, b) => (a.top10Rank ?? 99) - (b.top10Rank ?? 99))
    .slice(0, 5);

  const statCards = [
    {
      label: "Total Content",
      value: stats.totalContent,
      sublabel: `${stats.moviesCount} movies · ${stats.seriesCount} series`,
      icon: Film,
      href: "/admin/content",
      accent: "text-[#e50914]",
      bg: "bg-[#e50914]/15",
    },
    {
      label: "Total Users",
      value: stats.totalUsers,
      sublabel: `${stats.ultraHdUsers} Ultra HD 4K · ${stats.standardUsers} Standard`,
      icon: Users,
      href: "/admin/users",
      accent: "text-sky-400",
      bg: "bg-sky-500/15",
    },
    {
      label: "Watchlist Items",
      value: stats.totalWatchlistItems,
      sublabel: `${stats.totalWatchHistoryEntries} watch history entries`,
      icon: Bookmark,
      href: "/admin/analytics",
      accent: "text-amber-400",
      bg: "bg-amber-500/15",
    },
    {
      label: "Featured Titles",
      value: stats.featuredCount,
      sublabel: `${stats.trendingCount} trending · ${stats.top10Count} in Top 10`,
      icon: Star,
      href: "/admin/content",
      accent: "text-emerald-400",
      bg: "bg-emerald-500/15",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Admin Dashboard
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Monitor catalog health, user activity, and streaming performance.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Button
            asChild
            variant="outline"
            className="border-white/10 bg-[#141414] text-zinc-200 hover:bg-white/10 hover:text-white"
          >
            <Link href="/admin/analytics">
              <BarChart3 className="mr-2 h-4 w-4 text-[#e50914]" />
              Analytics
            </Link>
          </Button>
          <Button
            asChild
            className="bg-[#e50914] hover:bg-[#f6121d] text-white font-semibold"
          >
            <Link href="/admin/content/new">
              <Plus className="mr-2 h-4 w-4" />
              Add Content
            </Link>
          </Button>
        </div>
      </div>

      {/* KPI Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link key={card.label} href={card.href} className="group block">
              <Card className="bg-[#141414] border-white/10 transition-all group-hover:border-white/25 group-hover:bg-[#18181b]">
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
                  <p className="mt-1.5 text-xs text-zinc-400">
                    {card.sublabel}
                  </p>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Recent Activity */}
        <Card className="bg-[#141414] border-white/10 lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between border-b border-white/10 pb-4">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-[#e50914]" />
              <CardTitle className="text-base font-semibold text-white">
                Recent Activity
              </CardTitle>
            </div>
            <Badge
              variant="secondary"
              className="bg-white/5 text-zinc-300 border border-white/10"
            >
              Last {stats.recentActivity.length} events
            </Badge>
          </CardHeader>
          <CardContent className="pt-4">
            {stats.recentActivity.length === 0 ? (
              <p className="py-8 text-center text-sm text-zinc-500">
                No recent activity recorded yet.
              </p>
            ) : (
              <div className="divide-y divide-white/5">
                {stats.recentActivity.map((event) => (
                  <div
                    key={event.id}
                    className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/5 border border-white/10">
                        {getActivityIcon(event.type)}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-white">
                          {event.title}
                        </p>
                        <p className="truncate text-xs text-zinc-400">
                          {event.subtitle}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 flex items-center gap-1 text-[11px] text-zinc-500">
                      <Clock className="h-3 w-3" />
                      {formatTimestamp(event.timestamp)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Right Column: Featured & Top 10 Snapshot */}
        <div className="space-y-6">
          <Card className="bg-[#141414] border-white/10">
            <CardHeader className="flex flex-row items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-2">
                <Star className="h-4 w-4 text-emerald-400" />
                <CardTitle className="text-base font-semibold text-white">
                  Featured Hero Titles
                </CardTitle>
              </div>
              <Link
                href="/admin/content"
                className="text-xs font-medium text-[#e50914] hover:underline flex items-center gap-1"
              >
                Manage
                <ArrowRight className="h-3 w-3" />
              </Link>
            </CardHeader>
            <CardContent className="pt-4 space-y-3">
              {featuredItems.length === 0 ? (
                <p className="text-xs text-zinc-500 py-4 text-center">
                  No featured titles selected. Mark a title as Featured in Content Management.
                </p>
              ) : (
                featuredItems.map((item) => (
                  <Link
                    key={item.id}
                    href={`/admin/content/${item.id}/edit`}
                    className="flex items-center gap-3 rounded-lg bg-[#0a0a0c] p-2.5 border border-white/10 hover:border-white/25 transition-colors"
                  >
                    <img
                      src={item.posterUrl}
                      alt={item.title}
                      className="h-12 w-9 rounded object-cover bg-zinc-900 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-white">
                        {item.title}
                      </p>
                      <p className="text-xs text-zinc-400">
                        {item.type === "series" ? "Series" : "Movie"} ·{" "}
                        {item.releaseYear} · ★ {item.score.toFixed(1)}
                      </p>
                    </div>
                  </Link>
                ))
              )}
            </CardContent>
          </Card>

          <Card className="bg-[#141414] border-white/10">
            <CardHeader className="flex flex-row items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-2">
                <Flame className="h-4 w-4 text-[#e50914]" />
                <CardTitle className="text-base font-semibold text-white">
                  Top 10 Leaders
                </CardTitle>
              </div>
              <Link
                href="/admin/content"
                className="text-xs font-medium text-zinc-400 hover:text-white"
              >
                View all
              </Link>
            </CardHeader>
            <CardContent className="pt-4 space-y-2.5">
              {topRanked.length === 0 ? (
                <p className="text-xs text-zinc-500 py-4 text-center">
                  No ranked Top 10 titles yet.
                </p>
              ) : (
                topRanked.map((item) => (
                  <Link
                    key={item.id}
                    href={`/admin/content/${item.id}/edit`}
                    className="flex items-center justify-between gap-3 rounded-md px-2 py-1.5 hover:bg-white/5 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-[#e50914]/15 text-xs font-bold text-[#ff4d56]">
                        #{item.top10Rank}
                      </span>
                      <span className="truncate text-sm text-zinc-200">
                        {item.title}
                      </span>
                    </div>
                    <span className="text-xs text-zinc-500 shrink-0">
                      ★ {item.score.toFixed(1)}
                    </span>
                  </Link>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
