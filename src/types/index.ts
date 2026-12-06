export type ContentType = "movie" | "series";

export type MaturityRating = "G" | "PG" | "PG-13" | "R" | "TV-14" | "TV-MA" | "TV-PG";

export interface Episode {
  id: string;
  season: number;
  episodeNumber: number;
  title: string;
  description: string;
  durationSeconds: number;
  thumbnailUrl: string;
  videoUrl: string;
  introStartSeconds?: number;
  introEndSeconds?: number;
}

export interface ContentItem {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  description: string;
  type: ContentType;
  posterUrl: string;
  backdropUrl: string;
  videoUrl: string;
  genres: string[];
  maturityRating: MaturityRating;
  score: number; // e.g. 8.9
  matchPercent: number; // e.g. 98
  releaseYear: number;
  durationMinutes: number; // movie runtime or avg episode length
  seasonsCount?: number;
  episodes?: Episode[];
  cast: string[];
  director: string;
  trending?: boolean;
  newRelease?: boolean;
  featured?: boolean;
  top10Rank?: number;
  introStartSeconds?: number;
  introEndSeconds?: number;
  accentColor?: string;
}

export interface WatchHistoryItem {
  contentId: string;
  episodeId?: string;
  progressSeconds: number;
  durationSeconds: number;
  updatedAt: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  avatarColor: string;
  plan: "Standard" | "Ultra HD 4K";
  createdAt: string;
}

export interface StoredUser extends UserProfile {
  passwordHash: string;
  watchlist: string[];
  watchHistory: WatchHistoryItem[];
}

export type VideoQuality = "Auto" | "720p" | "1080p" | "4K";

export type PlaybackSpeed = 0.5 | 0.75 | 1 | 1.25 | 1.5 | 2;
