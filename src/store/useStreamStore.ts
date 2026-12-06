"use client";

import { create } from "zustand";
import { SEED_CONTENT } from "@/data/seed";
import type {
  ContentItem,
  PlaybackSpeed,
  UserProfile,
  VideoQuality,
  WatchHistoryItem,
} from "@/types";

export interface CurrentVideoState {
  contentId: string;
  episodeId?: string;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  muted: boolean;
  playbackRate: PlaybackSpeed;
  quality: VideoQuality;
}

interface StreamStore {
  user: UserProfile | null;
  authInitialized: boolean;
  catalog: ContentItem[];
  watchlist: string[];
  watchHistory: WatchHistoryItem[];
  selectedContent: ContentItem | null;
  currentVideo: CurrentVideoState | null;
  mobileMenuOpen: boolean;

  hydrateSession: () => Promise<void>;
  login: (
    email: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string }>;
  register: (
    name: string,
    email: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;

  toggleWatchlist: (contentId: string) => Promise<boolean>;
  updateWatchProgress: (entry: {
    contentId: string;
    episodeId?: string;
    progressSeconds: number;
    durationSeconds: number;
  }) => Promise<void>;
  removeFromHistory: (contentId: string) => Promise<void>;

  openDetailModal: (content: ContentItem) => void;
  closeDetailModal: () => void;
  setCurrentVideo: (state: CurrentVideoState | null) => void;
  patchCurrentVideo: (patch: Partial<CurrentVideoState>) => void;
  setMobileMenuOpen: (open: boolean) => void;
}

export const useStreamStore = create<StreamStore>((set, get) => ({
  user: null,
  authInitialized: false,
  catalog: SEED_CONTENT,
  watchlist: [],
  watchHistory: [],
  selectedContent: null,
  currentVideo: null,
  mobileMenuOpen: false,

  hydrateSession: async () => {
    try {
      const [sessionRes, catalogRes] = await Promise.all([
        fetch("/api/auth/session", { cache: "no-store" }),
        fetch("/api/content", { cache: "no-store" }),
      ]);

      if (sessionRes.ok) {
        const data = await sessionRes.json();
        set({
          user: data.user ?? null,
          watchlist: Array.isArray(data.watchlist) ? data.watchlist : [],
          watchHistory: Array.isArray(data.watchHistory)
            ? data.watchHistory
            : [],
          authInitialized: true,
        });
      } else {
        set({ authInitialized: true });
      }

      if (catalogRes.ok) {
        const catalogData = await catalogRes.json();
        if (Array.isArray(catalogData.items) && catalogData.items.length > 0) {
          set({ catalog: catalogData.items });
        }
      }
    } catch {
      set({ authInitialized: true });
    }
  },

  login: async (email, password) => {
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.error || "Sign in failed" };
      }
      set({
        user: data.user,
        watchlist: data.watchlist ?? [],
        watchHistory: data.watchHistory ?? [],
      });
      return { ok: true };
    } catch {
      return { ok: false, error: "Network error while signing in" };
    }
  },

  register: async (name, email, password) => {
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.error || "Registration failed" };
      }
      set({
        user: data.user,
        watchlist: data.watchlist ?? [],
        watchHistory: data.watchHistory ?? [],
      });
      return { ok: true };
    } catch {
      return { ok: false, error: "Network error while creating account" };
    }
  },

  logout: async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      set({ user: null });
      await get().hydrateSession();
    }
  },

  toggleWatchlist: async (contentId) => {
    const prev = get().watchlist;
    const isCurrentlyIn = prev.includes(contentId);
    const optimistic = isCurrentlyIn
      ? prev.filter((id) => id !== contentId)
      : [contentId, ...prev];
    set({ watchlist: optimistic });

    try {
      const res = await fetch("/api/watchlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contentId, action: "toggle" }),
      });
      if (res.ok) {
        const data = await res.json();
        set({ watchlist: data.watchlist ?? optimistic });
        return Boolean(data.added);
      }
    } catch {
      set({ watchlist: prev });
    }
    return !isCurrentlyIn;
  },

  updateWatchProgress: async (entry) => {
    const prev = get().watchHistory;
    const now = new Date().toISOString();
    const nextItem: WatchHistoryItem = {
      ...entry,
      progressSeconds: Math.max(0, Math.floor(entry.progressSeconds)),
      durationSeconds: Math.max(1, Math.floor(entry.durationSeconds)),
      updatedAt: now,
    };

    const filtered = prev.filter((item) => item.contentId !== entry.contentId);
    set({ watchHistory: [nextItem, ...filtered] });

    try {
      const res = await fetch("/api/watch-history", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(entry),
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.watchHistory)) {
          set({ watchHistory: data.watchHistory });
        }
      }
    } catch {
      // Keep optimistic progress locally
    }
  },

  removeFromHistory: async (contentId) => {
    const prev = get().watchHistory;
    set({
      watchHistory: prev.filter((item) => item.contentId !== contentId),
    });

    try {
      await fetch(
        `/api/watch-history?contentId=${encodeURIComponent(contentId)}`,
        { method: "DELETE" }
      );
    } catch {
      set({ watchHistory: prev });
    }
  },

  openDetailModal: (content) => set({ selectedContent: content }),
  closeDetailModal: () => set({ selectedContent: null }),
  setCurrentVideo: (state) => set({ currentVideo: state }),
  patchCurrentVideo: (patch) =>
    set((s) => ({
      currentVideo: s.currentVideo ? { ...s.currentVideo, ...patch } : null,
    })),
  setMobileMenuOpen: (open) => set({ mobileMenuOpen: open }),
}));
