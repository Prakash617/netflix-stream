"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  CheckCircle2,
  Film,
  FileVideo,
  FolderOpen,
  Loader2,
  Plus,
  Save,
  Tv,
  Upload,
  X,
} from "lucide-react";
import { GENRES, SAMPLE_VIDEOS } from "@/data/seed";
import { cn, formatFileSize } from "@/lib/utils";
import {
  isClientValidMp4,
  uploadVideoFile,
} from "@/lib/video-upload-client";
import { useStreamStore } from "@/store/useStreamStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import type {
  ContentItem,
  ContentType,
  MaturityRating,
  UploadedVideo,
} from "@/types";

const MATURITY_RATINGS: MaturityRating[] = [
  "G",
  "PG",
  "PG-13",
  "R",
  "TV-PG",
  "TV-14",
  "TV-MA",
];

const SAMPLE_VIDEO_OPTIONS = [
  { label: "Tears of Steel (5 MB)", url: SAMPLE_VIDEOS.tearsOfSteel },
  { label: "Big Buck Bunny (10 MB)", url: SAMPLE_VIDEOS.bigBuckBunny },
  { label: "Elephants Dream (30 MB)", url: SAMPLE_VIDEOS.elephantsDream },
  { label: "Sintel (100 MB)", url: SAMPLE_VIDEOS.sintel },
];

interface ContentFormProps {
  mode: "create" | "edit";
  initialData?: ContentItem;
  initialVideoUrl?: string;
  availableVideos?: UploadedVideo[];
  castSuggestions?: string[];
  onSuccess?: (item: ContentItem) => void;
  onVideoUploaded?: (video: UploadedVideo) => void;
  onCancel?: () => void;
  compact?: boolean;
}

function toSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-lg border border-white/10 bg-[#0a0a0c] px-4 py-3">
      <div>
        <p className="text-sm font-medium text-white">{label}</p>
        <p className="text-xs text-zinc-400">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus:outline-none focus:ring-2 focus:ring-[#e50914] focus:ring-offset-2 focus:ring-offset-[#141414]",
          checked ? "bg-[#e50914]" : "bg-zinc-700"
        )}
      >
        <span
          className={cn(
            "pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform",
            checked ? "translate-x-5" : "translate-x-0.5"
          )}
        />
      </button>
    </div>
  );
}

export function ContentForm({
  mode,
  initialData,
  initialVideoUrl,
  availableVideos,
  castSuggestions = [],
  onSuccess,
  onVideoUploaded,
  onCancel,
  compact = false,
}: ContentFormProps) {
  const router = useRouter();
  const { toast } = useToast();
  const hydrateSession = useStreamStore((s) => s.hydrateSession);

  const [title, setTitle] = useState(initialData?.title ?? "");
  const [slug, setSlug] = useState(initialData?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(mode === "edit");
  const [tagline, setTagline] = useState(initialData?.tagline ?? "");
  const [description, setDescription] = useState(initialData?.description ?? "");
  const [type, setType] = useState<ContentType>(initialData?.type ?? "movie");
  const [posterUrl, setPosterUrl] = useState(
    initialData?.posterUrl ??
      "https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=600&q=80"
  );
  const [backdropUrl, setBackdropUrl] = useState(
    initialData?.backdropUrl ??
      "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=1600&q=85"
  );
  const [videoUrl, setVideoUrl] = useState(
    initialData?.videoUrl ?? initialVideoUrl ?? SAMPLE_VIDEOS.tearsOfSteel
  );
  const [videos, setVideos] = useState<UploadedVideo[]>(availableVideos ?? []);
  const [videoSourceMode, setVideoSourceMode] = useState<"select" | "upload">(
    "select"
  );
  const [selectedVideoFile, setSelectedVideoFile] = useState<File | null>(null);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState("");
  const [uploadSuccess, setUploadSuccess] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (availableVideos) {
      setVideos(availableVideos);
      return;
    }
    let cancelled = false;
    fetch("/api/admin/upload")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { videos?: UploadedVideo[] } | null) => {
        if (!cancelled && data && Array.isArray(data.videos)) {
          setVideos(data.videos);
        }
      })
      .catch(() => {
        // Ignore background fetch failure
      });
    return () => {
      cancelled = true;
    };
  }, [availableVideos]);

  const handleVideoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError("");
    setUploadSuccess("");
    const file = e.target.files?.[0] ?? null;
    if (!file) {
      setSelectedVideoFile(null);
      return;
    }
    if (!isClientValidMp4(file)) {
      setSelectedVideoFile(null);
      setUploadError("Please select a valid MP4 video file (.mp4).");
      return;
    }
    setSelectedVideoFile(file);
  };

  const handleUploadNewVideo = async () => {
    if (!selectedVideoFile) {
      setUploadError("Please choose an MP4 file first.");
      return;
    }
    setUploadError("");
    setUploadSuccess("");
    setUploadingVideo(true);
    setUploadProgress(0);

    try {
      const uploaded = await uploadVideoFile(selectedVideoFile, (pct) => {
        setUploadProgress(pct);
      });
      setVideos((prev) => [
        uploaded,
        ...prev.filter((item) => item.url !== uploaded.url),
      ]);
      setVideoUrl(uploaded.url);
      setUploadSuccess(`Uploaded "${uploaded.filename}" and set as Video URL.`);
      setSelectedVideoFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      onVideoUploaded?.(uploaded);
      toast({
        title: "Video uploaded",
        description: `${uploaded.filename} (${formatFileSize(uploaded.size)}) is ready to use.`,
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to upload video.";
      setUploadError(message);
      toast({
        title: "Upload failed",
        description: message,
        variant: "destructive",
      });
    } finally {
      setUploadingVideo(false);
    }
  };
  const [genres, setGenres] = useState<string[]>(
    initialData?.genres ?? ["Drama"]
  );
  const [customGenre, setCustomGenre] = useState("");
  const [maturityRating, setMaturityRating] = useState<MaturityRating>(
    initialData?.maturityRating ?? "PG-13"
  );
  const [score, setScore] = useState(String(initialData?.score ?? 8.2));
  const [matchPercent, setMatchPercent] = useState(
    String(initialData?.matchPercent ?? 94)
  );
  const [releaseYear, setReleaseYear] = useState(
    String(initialData?.releaseYear ?? new Date().getFullYear())
  );
  const [durationMinutes, setDurationMinutes] = useState(
    String(initialData?.durationMinutes ?? 112)
  );
  const [seasonsCount, setSeasonsCount] = useState(
    String(initialData?.seasonsCount ?? 1)
  );
  const [cast, setCast] = useState<string[]>(initialData?.cast ?? []);
  const [castInput, setCastInput] = useState("");
  const [director, setDirector] = useState(initialData?.director ?? "");
  const [trending, setTrending] = useState(Boolean(initialData?.trending));
  const [newRelease, setNewRelease] = useState(Boolean(initialData?.newRelease));
  const [featured, setFeatured] = useState(Boolean(initialData?.featured));
  const [top10Rank, setTop10Rank] = useState(
    initialData?.top10Rank !== undefined ? String(initialData.top10Rank) : ""
  );

  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const allGenreChoices = Array.from(new Set([...GENRES, ...genres]));

  const handleTitleChange = (value: string) => {
    setTitle(value);
    if (!slugTouched) {
      setSlug(toSlug(value));
    }
  };

  const toggleGenre = (genre: string) => {
    setGenres((prev) =>
      prev.includes(genre) ? prev.filter((g) => g !== genre) : [...prev, genre]
    );
  };

  const addCustomGenre = () => {
    const trimmed = customGenre.trim();
    if (!trimmed) return;
    if (!genres.includes(trimmed)) {
      setGenres((prev) => [...prev, trimmed]);
    }
    setCustomGenre("");
  };

  const toggleCastMember = (member: string) => {
    const trimmed = member.trim();
    if (!trimmed) return;
    setCast((prev) =>
      prev.includes(trimmed)
        ? prev.filter((c) => c !== trimmed)
        : [...prev, trimmed]
    );
  };

  const addCastFromInput = () => {
    const parts = castInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length === 0) return;
    setCast((prev) => Array.from(new Set([...prev, ...parts])));
    setCastInput("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!title.trim()) {
      setError("Title is required.");
      return;
    }
    if (genres.length === 0) {
      setError("Please select at least one genre.");
      return;
    }

    const parsedRank =
      top10Rank.trim() === "" ? undefined : Number(top10Rank.trim());
    if (
      parsedRank !== undefined &&
      (!Number.isInteger(parsedRank) || parsedRank < 1 || parsedRank > 10)
    ) {
      setError("Top 10 Rank must be a whole number between 1 and 10.");
      return;
    }

    const payload = {
      title: title.trim(),
      slug: slug.trim() || toSlug(title),
      tagline: tagline.trim(),
      description: description.trim(),
      type,
      posterUrl: posterUrl.trim(),
      backdropUrl: backdropUrl.trim(),
      videoUrl: videoUrl.trim(),
      genres,
      maturityRating,
      score: Number(score) || 8.0,
      matchPercent: Number(matchPercent) || 90,
      releaseYear: Number(releaseYear) || new Date().getFullYear(),
      durationMinutes: Number(durationMinutes) || (type === "series" ? 45 : 110),
      seasonsCount:
        type === "series" ? Math.max(1, Number(seasonsCount) || 1) : undefined,
      cast,
      director: director.trim(),
      trending,
      newRelease,
      featured,
      top10Rank: parsedRank,
    };

    setSubmitting(true);
    try {
      const endpoint =
        mode === "edit" && initialData
          ? `/api/admin/content/${encodeURIComponent(initialData.id)}`
          : "/api/admin/content";
      const method = mode === "edit" ? "PUT" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to save content.");
        setSubmitting(false);
        return;
      }

      await hydrateSession();
      toast({
        title: mode === "edit" ? "Content updated" : "Content created",
        description: `"${data.item.title}" has been saved to the catalog.`,
      });

      if (onSuccess) {
        onSuccess(data.item as ContentItem);
      } else {
        router.push("/admin/content");
        router.refresh();
      }
    } catch {
      setError("Network error while saving content.");
    } finally {
      setSubmitting(false);
    }
  };

  const filteredSuggestions = castSuggestions
    .filter((name) => !cast.includes(name))
    .slice(0, 10);

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/15 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      {/* Basic Details */}
      <div
        className={cn(
          "rounded-xl border border-white/10 bg-[#141414] space-y-4",
          compact ? "p-4" : "p-6"
        )}
      >
        <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
          Basic Information
        </h2>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-300" htmlFor="cf-title">
              Title <span className="text-[#e50914]">*</span>
            </label>
            <Input
              id="cf-title"
              required
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
              placeholder="e.g. Obsidian Horizon"
              className="bg-[#0a0a0c] border-white/10 text-white"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-300" htmlFor="cf-slug">
              Slug
            </label>
            <Input
              id="cf-slug"
              value={slug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(e.target.value);
              }}
              placeholder="obsidian-horizon"
              className="bg-[#0a0a0c] border-white/10 text-white font-mono text-xs"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-300">
              Content Type
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setType("movie")}
                className={cn(
                  "flex items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm font-medium transition-colors",
                  type === "movie"
                    ? "border-[#e50914] bg-[#e50914]/15 text-white"
                    : "border-white/10 bg-[#0a0a0c] text-zinc-400 hover:text-white"
                )}
              >
                <Film className="h-4 w-4" />
                Movie
              </button>
              <button
                type="button"
                onClick={() => setType("series")}
                className={cn(
                  "flex items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm font-medium transition-colors",
                  type === "series"
                    ? "border-[#e50914] bg-[#e50914]/15 text-white"
                    : "border-white/10 bg-[#0a0a0c] text-zinc-400 hover:text-white"
                )}
              >
                <Tv className="h-4 w-4" />
                Series
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-300" htmlFor="cf-director">
              Director
            </label>
            <Input
              id="cf-director"
              value={director}
              onChange={(e) => setDirector(e.target.value)}
              placeholder="e.g. Elena Rostova"
              className="bg-[#0a0a0c] border-white/10 text-white"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-zinc-300" htmlFor="cf-tagline">
            Tagline
          </label>
          <Input
            id="cf-tagline"
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            placeholder="Beyond the last relay station, silence has a signal."
            className="bg-[#0a0a0c] border-white/10 text-white"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-zinc-300" htmlFor="cf-description">
            Description
          </label>
          <textarea
            id="cf-description"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Synopsis of the movie or series..."
            className="flex w-full rounded-md border border-white/10 bg-[#0a0a0c] px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e50914]"
          />
        </div>
      </div>

      {/* Media URLs */}
      <div
        className={cn(
          "rounded-xl border border-white/10 bg-[#141414] space-y-4",
          compact ? "p-4" : "p-6"
        )}
      >
        <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
          Media Assets
        </h2>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <label className="text-xs font-medium text-zinc-300" htmlFor="cf-poster">
              Poster URL
            </label>
            <Input
              id="cf-poster"
              value={posterUrl}
              onChange={(e) => setPosterUrl(e.target.value)}
              placeholder="https://images.unsplash.com/..."
              className="bg-[#0a0a0c] border-white/10 text-white"
            />
            {posterUrl && (
              <img
                src={posterUrl}
                alt="Poster preview"
                className="h-24 w-16 rounded border border-white/10 object-cover bg-zinc-900"
              />
            )}
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium text-zinc-300" htmlFor="cf-backdrop">
              Backdrop URL
            </label>
            <Input
              id="cf-backdrop"
              value={backdropUrl}
              onChange={(e) => setBackdropUrl(e.target.value)}
              placeholder="https://images.unsplash.com/..."
              className="bg-[#0a0a0c] border-white/10 text-white"
            />
            {backdropUrl && (
              <img
                src={backdropUrl}
                alt="Backdrop preview"
                className="h-24 w-44 rounded border border-white/10 object-cover bg-zinc-900"
              />
            )}
          </div>
        </div>

        {/* Video Source */}
        <div className="rounded-lg border border-white/10 bg-[#0a0a0c] p-4 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-300 flex items-center gap-1.5">
                <FileVideo className="h-3.5 w-3.5 text-[#e50914]" />
                Video Source
              </h3>
              <p className="text-[11px] text-zinc-500 mt-0.5">
                Choose an uploaded MP4 from the server or upload a new file to populate Video URL.
              </p>
            </div>

            <div className="inline-flex rounded-md border border-white/10 bg-[#141414] p-0.5 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setVideoSourceMode("select")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors",
                  videoSourceMode === "select"
                    ? "bg-[#e50914] text-white"
                    : "text-zinc-400 hover:text-white"
                )}
              >
                <FolderOpen className="h-3.5 w-3.5" />
                Select Uploaded
              </button>
              <button
                type="button"
                onClick={() => setVideoSourceMode("upload")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors",
                  videoSourceMode === "upload"
                    ? "bg-[#e50914] text-white"
                    : "text-zinc-400 hover:text-white"
                )}
              >
                <Upload className="h-3.5 w-3.5" />
                Upload New
              </button>
            </div>
          </div>

          {videoSourceMode === "select" ? (
            <div className="space-y-2">
              <label
                className="text-xs font-medium text-zinc-300"
                htmlFor="cf-video-select"
              >
                Uploaded Videos ({videos.length} available in public/videos/)
              </label>
              <select
                id="cf-video-select"
                value={
                  videos.some((v) => v.url === videoUrl) ? videoUrl : ""
                }
                onChange={(e) => {
                  if (e.target.value) {
                    setVideoUrl(e.target.value);
                  }
                }}
                className="flex h-10 w-full rounded-md border border-white/10 bg-[#141414] px-3 py-2 text-sm text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e50914]"
              >
                <option value="">
                  {videos.length > 0
                    ? "— Choose a video from public/videos/ —"
                    : "No uploaded MP4 files found"}
                </option>
                {videos.map((video) => (
                  <option key={video.url} value={video.url}>
                    {video.filename} ({formatFileSize(video.size)})
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <input
                  ref={fileInputRef}
                  id="cf-video-file"
                  type="file"
                  accept=".mp4,video/mp4"
                  disabled={uploadingVideo}
                  onChange={handleVideoFileChange}
                  className="block w-full text-xs text-zinc-300 file:mr-3 file:rounded-md file:border file:border-white/10 file:bg-[#141414] file:px-3 file:py-2 file:text-xs file:font-medium file:text-white hover:file:bg-white/10 cursor-pointer disabled:opacity-50"
                />
                <Button
                  type="button"
                  disabled={!selectedVideoFile || uploadingVideo}
                  onClick={handleUploadNewVideo}
                  className="bg-[#e50914] hover:bg-[#f6121d] text-white font-semibold shrink-0"
                >
                  {uploadingVideo ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Uploading {uploadProgress}%
                    </>
                  ) : (
                    <>
                      <Upload className="mr-2 h-4 w-4" />
                      Upload MP4
                    </>
                  )}
                </Button>
              </div>

              {selectedVideoFile && !uploadingVideo && (
                <p className="text-xs text-zinc-400">
                  Selected:{" "}
                  <span className="text-white font-medium">
                    {selectedVideoFile.name}
                  </span>{" "}
                  ({formatFileSize(selectedVideoFile.size)})
                </p>
              )}

              {uploadingVideo && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-zinc-400">
                    <span>Uploading video to public/videos/...</span>
                    <span className="font-mono text-white">{uploadProgress}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full bg-[#e50914] transition-all duration-150"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {uploadError && (
                <p className="text-xs text-red-400">{uploadError}</p>
              )}

              {uploadSuccess && (
                <p className="flex items-center gap-1.5 text-xs text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  {uploadSuccess}
                </p>
              )}
            </div>
          )}

          <div className="space-y-1.5 pt-2 border-t border-white/10">
            <label
              className="text-xs font-medium text-zinc-300"
              htmlFor="cf-video"
            >
              Video URL
            </label>
            <Input
              id="cf-video"
              value={videoUrl}
              onChange={(e) => setVideoUrl(e.target.value)}
              placeholder="/videos/sample-5mb.mp4"
              className="bg-[#141414] border-white/10 text-white font-mono text-xs"
            />
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[11px] text-zinc-500 mr-1">
                Sample presets:
              </span>
              {SAMPLE_VIDEO_OPTIONS.map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => setVideoUrl(opt.url)}
                  className="rounded border border-white/10 bg-[#141414] px-2 py-0.5 text-[11px] text-zinc-300 hover:border-[#e50914]/50 hover:text-white transition-colors"
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Metadata, Ratings & Runtime */}
      <div
        className={cn(
          "rounded-xl border border-white/10 bg-[#141414] space-y-4",
          compact ? "p-4" : "p-6"
        )}
      >
        <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
          Metadata & Ratings
        </h2>

        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-300" htmlFor="cf-rating">
              Maturity Rating
            </label>
            <select
              id="cf-rating"
              value={maturityRating}
              onChange={(e) =>
                setMaturityRating(e.target.value as MaturityRating)
              }
              className="flex h-10 w-full rounded-md border border-white/10 bg-[#0a0a0c] px-3 py-2 text-sm text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e50914]"
            >
              {MATURITY_RATINGS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-300" htmlFor="cf-score">
              Score (0–10)
            </label>
            <Input
              id="cf-score"
              type="number"
              step="0.1"
              min="0"
              max="10"
              value={score}
              onChange={(e) => setScore(e.target.value)}
              className="bg-[#0a0a0c] border-white/10 text-white"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-300" htmlFor="cf-match">
              Match %
            </label>
            <Input
              id="cf-match"
              type="number"
              min="0"
              max="100"
              value={matchPercent}
              onChange={(e) => setMatchPercent(e.target.value)}
              className="bg-[#0a0a0c] border-white/10 text-white"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-300" htmlFor="cf-year">
              Release Year
            </label>
            <Input
              id="cf-year"
              type="number"
              min="1900"
              max="2100"
              value={releaseYear}
              onChange={(e) => setReleaseYear(e.target.value)}
              className="bg-[#0a0a0c] border-white/10 text-white"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-300" htmlFor="cf-duration">
              Duration (min)
            </label>
            <Input
              id="cf-duration"
              type="number"
              min="1"
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(e.target.value)}
              className="bg-[#0a0a0c] border-white/10 text-white"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-300" htmlFor="cf-top10">
              Top 10 Rank
            </label>
            <Input
              id="cf-top10"
              type="number"
              min="1"
              max="10"
              placeholder="None"
              value={top10Rank}
              onChange={(e) => setTop10Rank(e.target.value)}
              className="bg-[#0a0a0c] border-white/10 text-white"
            />
          </div>
        </div>

        {type === "series" && (
          <div className="max-w-xs space-y-1.5">
            <label className="text-xs font-medium text-zinc-300" htmlFor="cf-seasons">
              Seasons Count
            </label>
            <Input
              id="cf-seasons"
              type="number"
              min="1"
              value={seasonsCount}
              onChange={(e) => setSeasonsCount(e.target.value)}
              className="bg-[#0a0a0c] border-white/10 text-white"
            />
          </div>
        )}
      </div>

      {/* Genres Multi-select */}
      <div
        className={cn(
          "rounded-xl border border-white/10 bg-[#141414] space-y-4",
          compact ? "p-4" : "p-6"
        )}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
            Genres <span className="text-[#e50914]">*</span>
          </h2>
          <span className="text-xs text-zinc-500">
            {genres.length} selected
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {allGenreChoices.map((genre) => {
            const active = genres.includes(genre);
            return (
              <button
                key={genre}
                type="button"
                onClick={() => toggleGenre(genre)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                  active
                    ? "border-[#e50914] bg-[#e50914]/20 text-white"
                    : "border-white/10 bg-[#0a0a0c] text-zinc-400 hover:border-white/25 hover:text-white"
                )}
              >
                {active && <Check className="h-3 w-3 text-[#e50914]" />}
                {genre}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 max-w-sm">
          <Input
            value={customGenre}
            onChange={(e) => setCustomGenre(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addCustomGenre();
              }
            }}
            placeholder="Add custom genre..."
            className="h-9 bg-[#0a0a0c] border-white/10 text-sm text-white"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addCustomGenre}
            className="border-white/10 bg-white/5 text-zinc-200 hover:bg-white/10"
          >
            <Plus className="h-3.5 w-3.5 mr-1" />
            Add
          </Button>
        </div>
      </div>

      {/* Cast Multi-select */}
      <div
        className={cn(
          "rounded-xl border border-white/10 bg-[#141414] space-y-4",
          compact ? "p-4" : "p-6"
        )}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
            Cast Members
          </h2>
          <span className="text-xs text-zinc-500">{cast.length} selected</span>
        </div>

        {cast.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {cast.map((member) => (
              <Badge
                key={member}
                variant="secondary"
                className="bg-[#e50914]/15 text-white border border-[#e50914]/30 pl-3 pr-1.5 py-1 gap-1.5"
              >
                {member}
                <button
                  type="button"
                  onClick={() => toggleCastMember(member)}
                  className="rounded-full p-0.5 hover:bg-white/15"
                  aria-label={`Remove ${member}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            ))}
          </div>
        )}

        <div className="flex items-center gap-2 max-w-md">
          <Input
            value={castInput}
            onChange={(e) => setCastInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addCastFromInput();
              }
            }}
            placeholder="Type cast name(s), comma-separated..."
            className="h-9 bg-[#0a0a0c] border-white/10 text-sm text-white"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addCastFromInput}
            className="border-white/10 bg-white/5 text-zinc-200 hover:bg-white/10"
          >
            <Plus className="h-3.5 w-3.5 mr-1" />
            Add
          </Button>
        </div>

        {filteredSuggestions.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-[11px] text-zinc-500">
              Quick add from catalog cast:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {filteredSuggestions.map((person) => (
                <button
                  key={person}
                  type="button"
                  onClick={() => toggleCastMember(person)}
                  className="rounded-full border border-white/10 bg-[#0a0a0c] px-2.5 py-1 text-[11px] text-zinc-400 hover:border-white/25 hover:text-white transition-colors"
                >
                  + {person}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Placement & Discovery Toggles */}
      <div
        className={cn(
          "rounded-xl border border-white/10 bg-[#141414] space-y-3",
          compact ? "p-4" : "p-6"
        )}
      >
        <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
          Visibility & Merchandising
        </h2>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <ToggleRow
            label="Featured"
            description="Highlight in hero banner"
            checked={featured}
            onChange={setFeatured}
          />
          <ToggleRow
            label="Trending"
            description="Show in Trending Now row"
            checked={trending}
            onChange={setTrending}
          />
          <ToggleRow
            label="New Release"
            description="Display in New Releases"
            checked={newRelease}
            onChange={setNewRelease}
          />
        </div>
      </div>

      {/* Form Actions */}
      <div className="flex items-center justify-end gap-3 pt-2">
        <Button
          type="button"
          variant="outline"
          disabled={submitting}
          onClick={() => {
            if (onCancel) {
              onCancel();
            } else {
              router.push("/admin/content");
            }
          }}
          className="border-white/10 bg-[#141414] text-zinc-300 hover:bg-white/10 hover:text-white"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={submitting}
          className="bg-[#e50914] hover:bg-[#f6121d] text-white font-semibold min-w-[150px]"
        >
          {submitting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="mr-2 h-4 w-4" />
              {mode === "edit" ? "Save Changes" : "Create Content"}
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
