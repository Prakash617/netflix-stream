import fs from "fs";
import path from "path";
import crypto from "crypto";
import {
  DEFAULT_WATCH_HISTORY,
  DEFAULT_WATCHLIST,
  SEED_CONTENT,
} from "@/data/seed";
import { ADMIN_EMAIL, hashPassword, isAdminEmail } from "@/lib/auth";
import type {
  AdminActivityItem,
  AdminStats,
  AdminUserSummary,
  ContentItem,
  GenreStat,
  MostWatchedItem,
  ProgressBucket,
  StoredUser,
  UserProfile,
  WatchHistoryItem,
} from "@/types";

export interface DataStore {
  users: StoredUser[];
  guestWatchlist: string[];
  guestWatchHistory: WatchHistoryItem[];
  content: ContentItem[];
  activityLog: AdminActivityItem[];
}

const DATA_DIR = path.join(process.cwd(), ".data");
const STORE_PATH = path.join(DATA_DIR, "store.json");

function createDefaultAdminUser(): StoredUser {
  return {
    id: "user-admin-1",
    name: "StreamFlix Admin",
    email: ADMIN_EMAIL,
    passwordHash: hashPassword("admin1234"),
    avatarColor: "#e50914",
    plan: "Ultra HD 4K",
    createdAt: "2026-01-01T00:00:00.000Z",
    watchlist: [],
    watchHistory: [],
  };
}

function createInitialStore(): DataStore {
  const adminUser = createDefaultAdminUser();

  const demoUser: StoredUser = {
    id: "user-demo-1",
    name: "Alex Rivera",
    email: "demo@streamflix.io",
    passwordHash: hashPassword("demo1234"),
    avatarColor: "#2563eb",
    plan: "Ultra HD 4K",
    createdAt: "2026-01-15T10:00:00.000Z",
    watchlist: [...DEFAULT_WATCHLIST],
    watchHistory: [...DEFAULT_WATCH_HISTORY],
  };

  return {
    users: [adminUser, demoUser],
    guestWatchlist: [...DEFAULT_WATCHLIST],
    guestWatchHistory: [...DEFAULT_WATCH_HISTORY],
    content: SEED_CONTENT.map((item) => ({
      ...item,
      genres: [...item.genres],
      cast: [...item.cast],
      episodes: item.episodes ? item.episodes.map((ep) => ({ ...ep })) : undefined,
    })),
    activityLog: [],
  };
}

let cachedStore: DataStore | null = null;

export function readStore(): DataStore {
  if (cachedStore) return cachedStore;

  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, "utf8");
      const parsed = JSON.parse(raw) as Partial<DataStore>;
      if (parsed && Array.isArray(parsed.users)) {
        let needsPersist = false;

        const users = [...parsed.users];
        if (!users.some((u) => isAdminEmail(u.email))) {
          users.unshift(createDefaultAdminUser());
          needsPersist = true;
        }

        const content = Array.isArray(parsed.content)
          ? parsed.content
          : SEED_CONTENT.map((item) => ({
              ...item,
              genres: [...item.genres],
              cast: [...item.cast],
              episodes: item.episodes
                ? item.episodes.map((ep) => ({ ...ep }))
                : undefined,
            }));
        if (!Array.isArray(parsed.content)) {
          needsPersist = true;
        }

        const activityLog = Array.isArray(parsed.activityLog)
          ? parsed.activityLog
          : [];
        if (!Array.isArray(parsed.activityLog)) {
          needsPersist = true;
        }

        cachedStore = {
          users,
          guestWatchlist: Array.isArray(parsed.guestWatchlist)
            ? parsed.guestWatchlist
            : [...DEFAULT_WATCHLIST],
          guestWatchHistory: Array.isArray(parsed.guestWatchHistory)
            ? parsed.guestWatchHistory
            : [...DEFAULT_WATCH_HISTORY],
          content,
          activityLog,
        };

        if (needsPersist) {
          persistStore(cachedStore);
        }
        return cachedStore;
      }
    }
  } catch {
    // Fall back to fresh store if corrupted
  }

  cachedStore = createInitialStore();
  persistStore(cachedStore);
  return cachedStore;
}

export function persistStore(store: DataStore): void {
  cachedStore = store;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), "utf8");
  } catch {
    // In read-only environments, keep operating in-memory
  }
}

function recordActivity(
  store: DataStore,
  entry: Omit<AdminActivityItem, "id" | "timestamp">
): void {
  store.activityLog.unshift({
    id: `act-${crypto.randomUUID()}`,
    ...entry,
    timestamp: new Date().toISOString(),
  });
  if (store.activityLog.length > 50) {
    store.activityLog = store.activityLog.slice(0, 50);
  }
}

export function toPublicUser(user: StoredUser): UserProfile {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    avatarColor: user.avatarColor,
    plan: user.plan,
    createdAt: user.createdAt,
  };
}

export function toAdminUserSummary(user: StoredUser): AdminUserSummary {
  return {
    ...toPublicUser(user),
    watchlistCount: user.watchlist.length,
    watchHistoryCount: user.watchHistory.length,
    isAdmin: isAdminEmail(user.email),
  };
}

export function findUserByEmail(email: string): StoredUser | undefined {
  const normalized = email.trim().toLowerCase();
  return readStore().users.find((u) => u.email.toLowerCase() === normalized);
}

export function findUserById(id: string): StoredUser | undefined {
  return readStore().users.find((u) => u.id === id);
}

export function getAllUsers(): StoredUser[] {
  return [...readStore().users].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export function createUser(input: {
  name: string;
  email: string;
  password: string;
}): StoredUser {
  const store = readStore();
  const palette = ["#e50914", "#2563eb", "#16a34a", "#9333ea", "#ea580c"];
  const user: StoredUser = {
    id: `user-${crypto.randomUUID()}`,
    name: input.name.trim(),
    email: input.email.trim().toLowerCase(),
    passwordHash: hashPassword(input.password),
    avatarColor: palette[store.users.length % palette.length],
    plan: "Ultra HD 4K",
    createdAt: new Date().toISOString(),
    watchlist: [...DEFAULT_WATCHLIST.slice(0, 2)],
    watchHistory: [],
  };
  store.users.push(user);
  recordActivity(store, {
    type: "user_joined",
    title: `${user.name} joined StreamFlix`,
    subtitle: `${user.email} · ${user.plan}`,
  });
  persistStore(store);
  return user;
}

export function updateUserPlan(
  userId: string,
  plan: UserProfile["plan"]
): StoredUser | null {
  const store = readStore();
  const user = store.users.find((u) => u.id === userId);
  if (!user) return null;
  user.plan = plan;
  persistStore(store);
  return user;
}

export function deleteUser(userId: string): { ok: boolean; error?: string } {
  const store = readStore();
  const idx = store.users.findIndex((u) => u.id === userId);
  if (idx < 0) {
    return { ok: false, error: "User not found" };
  }
  if (isAdminEmail(store.users[idx].email)) {
    return { ok: false, error: "Cannot delete the primary admin account" };
  }
  store.users.splice(idx, 1);
  persistStore(store);
  return { ok: true };
}

/* ===========================
 * Content CRUD Operations
 * =========================== */

export function slugifyTitle(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || `title-${Date.now()}`;
}

export function getAllContent(): ContentItem[] {
  return [...readStore().content];
}

export function getContentById(idOrSlug: string): ContentItem | undefined {
  return readStore().content.find(
    (item) => item.id === idOrSlug || item.slug === idOrSlug
  );
}

export function createContent(
  input: Omit<ContentItem, "id"> & { id?: string }
): ContentItem {
  const store = readStore();
  const baseSlug = slugifyTitle(input.slug || input.title);
  let slug = baseSlug;
  let suffix = 2;
  while (store.content.some((item) => item.slug === slug || item.id === slug)) {
    slug = `${baseSlug}-${suffix++}`;
  }

  const id = input.id?.trim() || slug;
  const newItem: ContentItem = {
    ...input,
    id,
    slug,
    genres: input.genres.length > 0 ? input.genres : ["Drama"],
    cast: input.cast ?? [],
  };

  store.content.unshift(newItem);
  recordActivity(store, {
    type: "content_created",
    title: `Added "${newItem.title}"`,
    subtitle: `${newItem.type === "series" ? "Series" : "Movie"} · ${newItem.releaseYear} · ${newItem.maturityRating}`,
  });
  persistStore(store);
  return newItem;
}

export function updateContent(
  id: string,
  patch: Partial<ContentItem>
): ContentItem | null {
  const store = readStore();
  const idx = store.content.findIndex(
    (item) => item.id === id || item.slug === id
  );
  if (idx < 0) return null;

  const existing = store.content[idx];
  const updated: ContentItem = {
    ...existing,
    ...patch,
    id: existing.id,
  };

  store.content[idx] = updated;
  recordActivity(store, {
    type: "content_updated",
    title: `Updated "${updated.title}"`,
    subtitle: `${updated.type === "series" ? "Series" : "Movie"} · Score ${updated.score.toFixed(1)}`,
  });
  persistStore(store);
  return updated;
}

export function deleteContent(id: string): boolean {
  const store = readStore();
  const idx = store.content.findIndex(
    (item) => item.id === id || item.slug === id
  );
  if (idx < 0) return false;

  const [removed] = store.content.splice(idx, 1);

  // Clean up references in watchlists and watch history
  store.guestWatchlist = store.guestWatchlist.filter((cid) => cid !== removed.id);
  store.guestWatchHistory = store.guestWatchHistory.filter(
    (h) => h.contentId !== removed.id
  );
  for (const user of store.users) {
    user.watchlist = user.watchlist.filter((cid) => cid !== removed.id);
    user.watchHistory = user.watchHistory.filter(
      (h) => h.contentId !== removed.id
    );
  }

  recordActivity(store, {
    type: "content_deleted",
    title: `Removed "${removed.title}"`,
    subtitle: `${removed.type === "series" ? "Series" : "Movie"} deleted from catalog`,
  });
  persistStore(store);
  return true;
}

/* ===========================
 * Watchlist & Watch History
 * =========================== */

export function getUserWatchlist(userId?: string): string[] {
  const store = readStore();
  if (!userId) return [...store.guestWatchlist];
  const user = store.users.find((u) => u.id === userId);
  return user ? [...user.watchlist] : [...store.guestWatchlist];
}

export function toggleUserWatchlist(
  contentId: string,
  action: "add" | "remove" | "toggle",
  userId?: string
): { watchlist: string[]; added: boolean } {
  const store = readStore();
  const target = userId
    ? store.users.find((u) => u.id === userId)?.watchlist
    : store.guestWatchlist;

  const list = target ?? store.guestWatchlist;
  const exists = list.includes(contentId);
  let added = exists;

  if (action === "add" || (action === "toggle" && !exists)) {
    if (!exists) list.unshift(contentId);
    added = true;
  } else if (action === "remove" || (action === "toggle" && exists)) {
    const idx = list.indexOf(contentId);
    if (idx >= 0) list.splice(idx, 1);
    added = false;
  }

  persistStore(store);
  return { watchlist: [...list], added };
}

export function getUserWatchHistory(userId?: string): WatchHistoryItem[] {
  const store = readStore();
  const list = userId
    ? store.users.find((u) => u.id === userId)?.watchHistory ??
      store.guestWatchHistory
    : store.guestWatchHistory;

  return [...list].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );
}

export function upsertUserWatchHistory(
  item: Omit<WatchHistoryItem, "updatedAt">,
  userId?: string
): WatchHistoryItem[] {
  const store = readStore();
  const list = userId
    ? store.users.find((u) => u.id === userId)?.watchHistory ??
      store.guestWatchHistory
    : store.guestWatchHistory;

  const now = new Date().toISOString();
  const idx = list.findIndex((entry) => entry.contentId === item.contentId);
  const nextEntry: WatchHistoryItem = {
    contentId: item.contentId,
    episodeId: item.episodeId,
    progressSeconds: Math.max(0, Math.floor(item.progressSeconds)),
    durationSeconds: Math.max(1, Math.floor(item.durationSeconds)),
    updatedAt: now,
  };

  if (idx >= 0) {
    list[idx] = nextEntry;
  } else {
    list.unshift(nextEntry);
  }

  persistStore(store);
  return getUserWatchHistory(userId);
}

export function removeUserWatchHistory(
  contentId: string,
  userId?: string
): WatchHistoryItem[] {
  const store = readStore();
  const list = userId
    ? store.users.find((u) => u.id === userId)?.watchHistory ??
      store.guestWatchHistory
    : store.guestWatchHistory;

  const idx = list.findIndex((entry) => entry.contentId === contentId);
  if (idx >= 0) {
    list.splice(idx, 1);
    persistStore(store);
  }
  return getUserWatchHistory(userId);
}

/* ===========================
 * Admin Stats & Analytics
 * =========================== */

export function getAdminStats(): AdminStats {
  const store = readStore();
  const contentMap = new Map<string, ContentItem>();
  for (const item of store.content) {
    contentMap.set(item.id, item);
  }

  const moviesCount = store.content.filter((c) => c.type === "movie").length;
  const seriesCount = store.content.filter((c) => c.type === "series").length;
  const featuredCount = store.content.filter((c) => c.featured).length;
  const trendingCount = store.content.filter((c) => c.trending).length;
  const newReleaseCount = store.content.filter((c) => c.newRelease).length;
  const top10Count = store.content.filter(
    (c) => typeof c.top10Rank === "number"
  ).length;

  const ultraHdUsers = store.users.filter((u) => u.plan === "Ultra HD 4K").length;
  const standardUsers = store.users.filter((u) => u.plan === "Standard").length;

  // Watchlist counts across users + guest
  const watchlistCountsByContent = new Map<string, number>();
  let totalWatchlistItems = store.guestWatchlist.length;
  for (const cid of store.guestWatchlist) {
    watchlistCountsByContent.set(cid, (watchlistCountsByContent.get(cid) ?? 0) + 1);
  }
  for (const user of store.users) {
    totalWatchlistItems += user.watchlist.length;
    for (const cid of user.watchlist) {
      watchlistCountsByContent.set(
        cid,
        (watchlistCountsByContent.get(cid) ?? 0) + 1
      );
    }
  }

  // Collect all watch history entries (users + guest)
  interface EnrichedWatchEntry {
    viewerId: string;
    viewerName: string;
    entry: WatchHistoryItem;
  }

  const allWatchEntries: EnrichedWatchEntry[] = [];
  for (const user of store.users) {
    for (const entry of user.watchHistory) {
      allWatchEntries.push({
        viewerId: user.id,
        viewerName: user.name,
        entry,
      });
    }
  }
  for (const entry of store.guestWatchHistory) {
    allWatchEntries.push({
      viewerId: "guest",
      viewerName: "Guest Viewer",
      entry,
    });
  }

  // Per-content aggregation & progress buckets
  const bucketDefs = [
    { label: "Just Started", range: "0–25%", min: 0, max: 25, count: 0 },
    { label: "Early Progress", range: "25–50%", min: 25, max: 50, count: 0 },
    { label: "Halfway", range: "50–75%", min: 50, max: 75, count: 0 },
    { label: "Nearly Done", range: "75–90%", min: 75, max: 90, count: 0 },
    { label: "Completed", range: "90–100%", min: 90, max: 101, count: 0 },
  ];

  const watchByContent = new Map<
    string,
    {
      watchCount: number;
      viewers: Set<string>;
      totalPercent: number;
      totalSeconds: number;
    }
  >();

  let totalProgressPercent = 0;
  let totalWatchSeconds = 0;

  for (const { viewerId, entry } of allWatchEntries) {
    const duration = Math.max(1, entry.durationSeconds);
    const pct = Math.min(100, Math.max(0, (entry.progressSeconds / duration) * 100));
    totalProgressPercent += pct;
    totalWatchSeconds += entry.progressSeconds;

    const bucket = bucketDefs.find((b) => pct >= b.min && pct < b.max) ?? bucketDefs[4];
    bucket.count += 1;

    const current = watchByContent.get(entry.contentId) ?? {
      watchCount: 0,
      viewers: new Set<string>(),
      totalPercent: 0,
      totalSeconds: 0,
    };
    current.watchCount += 1;
    current.viewers.add(viewerId);
    current.totalPercent += pct;
    current.totalSeconds += entry.progressSeconds;
    watchByContent.set(entry.contentId, current);
  }

  const totalWatchHistoryEntries = allWatchEntries.length;
  const avgCompletionPercent =
    totalWatchHistoryEntries > 0
      ? Math.round(totalProgressPercent / totalWatchHistoryEntries)
      : 0;

  const progressDistribution: ProgressBucket[] = bucketDefs.map((b) => ({
    label: b.label,
    range: b.range,
    count: b.count,
    percent:
      totalWatchHistoryEntries > 0
        ? Math.round((b.count / totalWatchHistoryEntries) * 100)
        : 0,
  }));

  const mostWatchedContent: MostWatchedItem[] = Array.from(watchByContent.entries())
    .map(([contentId, agg]) => {
      const content = contentMap.get(contentId);
      if (!content) return null;
      return {
        contentId,
        title: content.title,
        slug: content.slug,
        type: content.type,
        posterUrl: content.posterUrl,
        genres: content.genres,
        watchCount: agg.watchCount,
        uniqueViewers: agg.viewers.size,
        avgProgressPercent: Math.round(agg.totalPercent / agg.watchCount),
        totalWatchSeconds: agg.totalSeconds,
        watchlistSaves: watchlistCountsByContent.get(contentId) ?? 0,
      };
    })
    .filter((item): item is MostWatchedItem => item !== null)
    .sort((a, b) => {
      if (b.watchCount !== a.watchCount) return b.watchCount - a.watchCount;
      return b.totalWatchSeconds - a.totalWatchSeconds;
    });

  // Genre stats
  const genreMap = new Map<string, { contentCount: number; watchCount: number }>();
  for (const item of store.content) {
    const watches = watchByContent.get(item.id)?.watchCount ?? 0;
    for (const genre of item.genres) {
      const g = genreMap.get(genre) ?? { contentCount: 0, watchCount: 0 };
      g.contentCount += 1;
      g.watchCount += watches;
      genreMap.set(genre, g);
    }
  }
  const genreStats: GenreStat[] = Array.from(genreMap.entries())
    .map(([genre, counts]) => ({
      genre,
      contentCount: counts.contentCount,
      watchCount: counts.watchCount,
    }))
    .sort((a, b) => b.watchCount - a.watchCount || b.contentCount - a.contentCount);

  // Recent Activity: combine admin activity log, watch events, and user joins
  const activityFeed: AdminActivityItem[] = [...store.activityLog];

  for (const { viewerName, entry } of allWatchEntries) {
    const content = contentMap.get(entry.contentId);
    if (!content) continue;
    const pct = Math.min(
      100,
      Math.round((entry.progressSeconds / Math.max(1, entry.durationSeconds)) * 100)
    );
    activityFeed.push({
      id: `watch-${viewerName}-${entry.contentId}-${entry.updatedAt}`,
      type: "watch",
      title: `${viewerName} watched "${content.title}"`,
      subtitle: `${pct}% completed · ${content.type === "series" ? "Series" : "Movie"}`,
      timestamp: entry.updatedAt,
    });
  }

  for (const user of store.users) {
    if (!store.activityLog.some((a) => a.type === "user_joined" && a.subtitle.includes(user.email))) {
      activityFeed.push({
        id: `join-${user.id}`,
        type: "user_joined",
        title: `${user.name} registered`,
        subtitle: `${user.email} · ${user.plan}`,
        timestamp: user.createdAt,
      });
    }
  }

  activityFeed.sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );

  return {
    totalContent: store.content.length,
    moviesCount,
    seriesCount,
    featuredCount,
    trendingCount,
    newReleaseCount,
    top10Count,
    totalUsers: store.users.length,
    ultraHdUsers,
    standardUsers,
    totalWatchlistItems,
    totalWatchHistoryEntries,
    uniqueTitlesWatched: watchByContent.size,
    avgCompletionPercent,
    totalWatchSeconds,
    recentActivity: activityFeed.slice(0, 12),
    mostWatchedContent,
    progressDistribution,
    genreStats,
  };
}
