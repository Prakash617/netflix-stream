import fs from "fs";
import path from "path";
import crypto from "crypto";
import { DEFAULT_WATCH_HISTORY, DEFAULT_WATCHLIST } from "@/data/seed";
import { hashPassword } from "@/lib/auth";
import type { StoredUser, UserProfile, WatchHistoryItem } from "@/types";

interface DataStore {
  users: StoredUser[];
  guestWatchlist: string[];
  guestWatchHistory: WatchHistoryItem[];
}

const DATA_DIR = path.join(process.cwd(), ".data");
const STORE_PATH = path.join(DATA_DIR, "store.json");

function createInitialStore(): DataStore {
  const demoUser: StoredUser = {
    id: "user-demo-1",
    name: "Alex Rivera",
    email: "demo@streamflix.io",
    passwordHash: hashPassword("demo1234"),
    avatarColor: "#e50914",
    plan: "Ultra HD 4K",
    createdAt: "2026-01-15T10:00:00.000Z",
    watchlist: [...DEFAULT_WATCHLIST],
    watchHistory: [...DEFAULT_WATCH_HISTORY],
  };

  return {
    users: [demoUser],
    guestWatchlist: [...DEFAULT_WATCHLIST],
    guestWatchHistory: [...DEFAULT_WATCH_HISTORY],
  };
}

let cachedStore: DataStore | null = null;

function readStore(): DataStore {
  if (cachedStore) return cachedStore;

  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, "utf8");
      const parsed = JSON.parse(raw) as DataStore;
      if (parsed && Array.isArray(parsed.users)) {
        cachedStore = parsed;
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

function persistStore(store: DataStore): void {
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

export function findUserByEmail(email: string): StoredUser | undefined {
  const normalized = email.trim().toLowerCase();
  return readStore().users.find((u) => u.email.toLowerCase() === normalized);
}

export function findUserById(id: string): StoredUser | undefined {
  return readStore().users.find((u) => u.id === id);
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
  persistStore(store);
  return user;
}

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
