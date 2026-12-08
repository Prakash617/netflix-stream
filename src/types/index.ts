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

export interface AdminUserSummary extends UserProfile {
  watchlistCount: number;
  watchHistoryCount: number;
  isAdmin: boolean;
}

export interface AdminActivityItem {
  id: string;
  type: "watch" | "user_joined" | "content_created" | "content_updated" | "content_deleted";
  title: string;
  subtitle: string;
  timestamp: string;
}

export interface MostWatchedItem {
  contentId: string;
  title: string;
  slug: string;
  type: ContentType;
  posterUrl: string;
  genres: string[];
  watchCount: number;
  uniqueViewers: number;
  avgProgressPercent: number;
  totalWatchSeconds: number;
  watchlistSaves: number;
}

export interface ProgressBucket {
  label: string;
  range: string;
  count: number;
  percent: number;
}

export interface GenreStat {
  genre: string;
  contentCount: number;
  watchCount: number;
}

export interface UploadedVideo {
  filename: string;
  url: string;
  size: number;
  uploadedAt: string;
}

export interface AdminStats {
  totalContent: number;
  moviesCount: number;
  seriesCount: number;
  featuredCount: number;
  trendingCount: number;
  newReleaseCount: number;
  top10Count: number;
  totalUsers: number;
  ultraHdUsers: number;
  standardUsers: number;
  totalWatchlistItems: number;
  totalWatchHistoryEntries: number;
  uniqueTitlesWatched: number;
  avgCompletionPercent: number;
  totalWatchSeconds: number;
  recentActivity: AdminActivityItem[];
  mostWatchedContent: MostWatchedItem[];
  progressDistribution: ProgressBucket[];
  genreStats: GenreStat[];
}
