"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  FastForward,
  Gauge,
  ListVideo,
  Loader2,
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Settings,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type { ContentItem, Episode, PlaybackSpeed, VideoQuality } from "@/types";
import { useStreamStore } from "@/store/useStreamStore";
import { cn, formatDuration } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";

const PLAYBACK_SPEEDS: PlaybackSpeed[] = [0.5, 0.75, 1, 1.25, 1.5, 2];
const QUALITY_OPTIONS: { label: VideoQuality; detail: string }[] = [
  { label: "Auto", detail: "Adaptive HDR" },
  { label: "4K", detail: "2160p • 16 Mbps" },
  { label: "1080p", detail: "Full HD • 8 Mbps" },
  { label: "720p", detail: "HD • 4 Mbps" },
];

interface VideoPlayerProps {
  content: ContentItem;
  initialEpisodeId?: string;
}

export function VideoPlayer({ content, initialEpisodeId }: VideoPlayerProps) {
  const router = useRouter();
  const { toast } = useToast();

  const catalog = useStreamStore((s) => s.catalog);
  const watchHistory = useStreamStore((s) => s.watchHistory);
  const updateWatchProgress = useStreamStore((s) => s.updateWatchProgress);
  const setCurrentVideo = useStreamStore((s) => s.setCurrentVideo);
  const patchCurrentVideo = useStreamStore((s) => s.patchCurrentVideo);

  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hideControlsTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSavedRef = useRef<number>(0);

  const episodes = useMemo(() => content.episodes ?? [], [content.episodes]);

  const activeEpisode: Episode | undefined = useMemo(() => {
    if (!episodes.length) return undefined;
    if (initialEpisodeId) {
      const match = episodes.find((e) => e.id === initialEpisodeId);
      if (match) return match;
    }
    return episodes[0];
  }, [episodes, initialEpisodeId]);

  const nextTarget = useMemo(() => {
    if (activeEpisode && episodes.length > 0) {
      const currentIdx = episodes.findIndex((e) => e.id === activeEpisode.id);
      if (currentIdx >= 0 && currentIdx < episodes.length - 1) {
        const nextEp = episodes[currentIdx + 1];
        return {
          kind: "episode" as const,
          title: `S${nextEp.season}:E${nextEp.episodeNumber} ${nextEp.title}`,
          subtitle: nextEp.description,
          thumbnailUrl: nextEp.thumbnailUrl,
          href: `/watch/${content.id}?episode=${encodeURIComponent(nextEp.id)}`,
        };
      }
    }

    const recommended = catalog.find(
      (item) =>
        item.id !== content.id &&
        item.genres.some((g) => content.genres.includes(g))
    );
    if (recommended) {
      return {
        kind: "content" as const,
        title: recommended.title,
        subtitle: recommended.tagline,
        thumbnailUrl: recommended.backdropUrl,
        href: `/watch/${recommended.id}`,
      };
    }
    return null;
  }, [activeEpisode, episodes, catalog, content]);

  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const rawStreamUrl = activeEpisode ? activeEpisode.videoUrl : content.videoUrl;

  // Fetch signed URL from R2 proxy API when source changes
  useEffect(() => {
    let cancelled = false;
    async function fetchSignedUrl() {
      try {
        const res = await fetch(`/api/video/sign?key=${encodeURIComponent(rawStreamUrl)}`);
        if (res.ok) {
          const data = await res.json();
          if (!cancelled) setSignedUrl(data.url);
        } else {
          // Fall back to raw URL (works for public URLs like truefilesize CDN)
          if (!cancelled) setSignedUrl(rawStreamUrl);
        }
      } catch {
        if (!cancelled) setSignedUrl(rawStreamUrl);
      }
    }
    fetchSignedUrl();
    return () => { cancelled = true; };
  }, [rawStreamUrl]);

  const streamUrl = signedUrl ?? rawStreamUrl;
  const introStart =
    activeEpisode?.introStartSeconds ?? content.introStartSeconds ?? 5;
  const introEnd =
    activeEpisode?.introEndSeconds ?? content.introEndSeconds ?? 20;

  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(true);
  const [mediaError, setMediaError] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(
    activeEpisode?.durationSeconds ?? content.durationMinutes * 60
  );
  const [bufferedEnd, setBufferedEnd] = useState(0);
  const [volume, setVolume] = useState(0.85);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState<PlaybackSpeed>(1);
  const [quality, setQuality] = useState<VideoQuality>("Auto");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [episodesOpen, setEpisodesOpen] = useState(false);
  const [autoPlayCountdown, setAutoPlayCountdown] = useState<number | null>(
    null
  );
  const [countdownDismissed, setCountdownDismissed] = useState(false);

  const showSkipIntro =
    currentTime >= introStart && currentTime < introEnd && duration > introEnd + 2;

  const resetHideTimer = useCallback(() => {
    setControlsVisible(true);
    if (hideControlsTimer.current) {
      clearTimeout(hideControlsTimer.current);
    }
    hideControlsTimer.current = setTimeout(() => {
      if (videoRef.current && !videoRef.current.paused && !episodesOpen) {
        setControlsVisible(false);
      }
    }, 3200);
  }, [episodesOpen]);

  const syncProgressNow = useCallback(() => {
    const video = videoRef.current;
    if (!video || !Number.isFinite(video.duration) || video.duration <= 0) return;
    updateWatchProgress({
      contentId: content.id,
      episodeId: activeEpisode?.id,
      progressSeconds: video.currentTime,
      durationSeconds: video.duration,
    });
  }, [content.id, activeEpisode?.id, updateWatchProgress]);

  // Register active player in Zustand store
  useEffect(() => {
    setCurrentVideo({
      contentId: content.id,
      episodeId: activeEpisode?.id,
      isPlaying: false,
      currentTime: 0,
      duration: activeEpisode?.durationSeconds ?? content.durationMinutes * 60,
      volume: 0.85,
      muted: false,
      playbackRate: 1,
      quality: "Auto",
    });
    return () => {
      syncProgressNow();
      setCurrentVideo(null);
    };
  }, [content.id, activeEpisode?.id, activeEpisode?.durationSeconds, content.durationMinutes, setCurrentVideo, syncProgressNow]);

  // Reset per-episode states when source changes
  useEffect(() => {
    setAutoPlayCountdown(null);
    setCountdownDismissed(false);
    setMediaError(false);
    setIsBuffering(true);
    setCurrentTime(0);
    lastSavedRef.current = 0;
  }, [streamUrl]);

  // Next episode countdown tick
  useEffect(() => {
    if (autoPlayCountdown === null) return;
    if (autoPlayCountdown <= 0) {
      if (nextTarget) {
        router.push(nextTarget.href);
      }
      return;
    }
    const timer = setTimeout(() => {
      setAutoPlayCountdown((prev) => (prev !== null ? prev - 1 : null));
    }, 1000);
    return () => clearTimeout(timer);
  }, [autoPlayCountdown, nextTarget, router]);

  // Fullscreen listener
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().catch(() => {
        setIsPlaying(false);
      });
    } else {
      video.pause();
      syncProgressNow();
    }
    resetHideTimer();
  }, [resetHideTimer, syncProgressNow]);

  const seekBy = useCallback(
    (delta: number) => {
      const video = videoRef.current;
      if (!video) return;
      const maxTime = Number.isFinite(video.duration) ? video.duration : duration;
      const next = Math.min(maxTime, Math.max(0, video.currentTime + delta));
      video.currentTime = next;
      setCurrentTime(next);
      resetHideTimer();
    },
    [duration, resetHideTimer]
  );

  const handleSeek = (values: number[]) => {
    const video = videoRef.current;
    const next = values[0] ?? 0;
    if (video) {
      video.currentTime = next;
    }
    setCurrentTime(next);
    resetHideTimer();
  };

  const handleVolumeChange = (values: number[]) => {
    const nextVol = values[0] ?? 0;
    const video = videoRef.current;
    if (video) {
      video.volume = nextVol;
      video.muted = nextVol === 0;
    }
    setVolume(nextVol);
    setIsMuted(nextVol === 0);
    patchCurrentVideo({ volume: nextVol, muted: nextVol === 0 });
  };

  const toggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    const nextMuted = !isMuted;
    video.muted = nextMuted;
    setIsMuted(nextMuted);
    if (!nextMuted && volume === 0) {
      video.volume = 0.7;
      setVolume(0.7);
    }
    patchCurrentVideo({ muted: nextMuted });
  }, [isMuted, volume, patchCurrentVideo]);

  const toggleFullscreen = useCallback(async () => {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore if fullscreen denied
    }
  }, []);

  const handleSpeedChange = (speed: PlaybackSpeed) => {
    if (videoRef.current) {
      videoRef.current.playbackRate = speed;
    }
    setPlaybackRate(speed);
    patchCurrentVideo({ playbackRate: speed });
    toast({
      title: `Playback speed: ${speed}x`,
    });
  };

  const handleQualityChange = (nextQuality: VideoQuality) => {
    setQuality(nextQuality);
    patchCurrentVideo({ quality: nextQuality });
    toast({
      title: `Stream quality set to ${nextQuality}`,
      description:
        nextQuality === "Auto"
          ? "Adjusting bitrate automatically to your connection."
          : `Streaming locked to ${nextQuality}.`,
    });
  };

  const handleSkipIntro = () => {
    const video = videoRef.current;
    if (video) {
      video.currentTime = introEnd;
      setCurrentTime(introEnd);
    }
    toast({ title: "Skipped intro" });
  };

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.code === "Space" || e.key.toLowerCase() === "k") {
        e.preventDefault();
        togglePlay();
      } else if (e.key === "ArrowRight" || e.key.toLowerCase() === "l") {
        e.preventDefault();
        seekBy(10);
      } else if (e.key === "ArrowLeft" || e.key.toLowerCase() === "j") {
        e.preventDefault();
        seekBy(-10);
      } else if (e.key.toLowerCase() === "m") {
        e.preventDefault();
        toggleMute();
      } else if (e.key.toLowerCase() === "f") {
        e.preventDefault();
        toggleFullscreen();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [togglePlay, seekBy, toggleMute, toggleFullscreen]);

  const handleLoadedMetadata = () => {
    const video = videoRef.current;
    if (!video) return;
    setIsBuffering(false);
    if (Number.isFinite(video.duration) && video.duration > 0) {
      setDuration(video.duration);
    }
    video.volume = volume;
    video.playbackRate = playbackRate;

    // Restore saved progress if available and not near the end
    const saved = watchHistory.find(
      (entry) =>
        entry.contentId === content.id &&
        (!activeEpisode || entry.episodeId === activeEpisode.id)
    );
    if (
      saved &&
      saved.progressSeconds > 5 &&
      saved.progressSeconds < video.duration - 15
    ) {
      video.currentTime = saved.progressSeconds;
      setCurrentTime(saved.progressSeconds);
    }

    video
      .play()
      .then(() => {
        setIsPlaying(true);
        resetHideTimer();
      })
      .catch(() => {
        // Browser autoplay blocked — show play control clearly
        setIsPlaying(false);
        setControlsVisible(true);
      });
  };

  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video) return;
    const now = video.currentTime;
    setCurrentTime(now);

    if (video.buffered.length > 0) {
      setBufferedEnd(video.buffered.end(video.buffered.length - 1));
    }

    // Trigger next episode countdown near end of video
    if (
      nextTarget &&
      !countdownDismissed &&
      autoPlayCountdown === null &&
      Number.isFinite(video.duration) &&
      video.duration > 15 &&
      video.duration - now <= 12
    ) {
      setAutoPlayCountdown(10);
    }

    // Periodic progress persistence every 5 seconds
    if (Math.abs(now - lastSavedRef.current) >= 5) {
      lastSavedRef.current = now;
      syncProgressNow();
    }
  };

  const handleEnded = () => {
    setIsPlaying(false);
    setControlsVisible(true);
    syncProgressNow();
    if (nextTarget && !countdownDismissed && autoPlayCountdown === null) {
      setAutoPlayCountdown(8);
    }
  };

  const bufferedPercent =
    duration > 0 ? Math.min(100, (bufferedEnd / duration) * 100) : 0;

  return (
    <div
      ref={containerRef}
      onMouseMove={resetHideTimer}
      onMouseLeave={() => {
        if (isPlaying && !episodesOpen) setControlsVisible(false);
      }}
      className="relative h-screen w-screen overflow-hidden bg-black select-none"
    >
      {/* HTML5 Video Element */}
      <video
        ref={videoRef}
        src={streamUrl}
        poster={activeEpisode?.thumbnailUrl || content.backdropUrl}
        playsInline
        preload="metadata"
        onClick={togglePlay}
        onDoubleClick={toggleFullscreen}
        onLoadedMetadata={handleLoadedMetadata}
        onTimeUpdate={handleTimeUpdate}
        onPlay={() => {
          setIsPlaying(true);
          patchCurrentVideo({ isPlaying: true });
        }}
        onPause={() => {
          setIsPlaying(false);
          setControlsVisible(true);
          patchCurrentVideo({ isPlaying: false });
        }}
        onWaiting={() => setIsBuffering(true)}
        onCanPlay={() => setIsBuffering(false)}
        onEnded={handleEnded}
        onError={() => {
          setMediaError(true);
          setIsBuffering(false);
          setControlsVisible(true);
        }}
        className="h-full w-full object-contain bg-black cursor-pointer"
      />

      {/* Buffering Spinner */}
      {isBuffering && !mediaError && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/25">
          <Loader2 className="h-12 w-12 animate-spin text-[#e50914]" />
        </div>
      )}

      {/* Center Play Overlay when Paused */}
      {!isPlaying && !isBuffering && !mediaError && (
        <button
          type="button"
          onClick={togglePlay}
          aria-label="Play video"
          className="absolute inset-0 m-auto flex h-20 w-20 items-center justify-center rounded-full bg-black/65 border-2 border-white/80 text-white backdrop-blur-sm hover:scale-110 hover:bg-[#e50914] hover:border-[#e50914] transition-all"
        >
          <Play className="h-9 w-9 fill-current ml-1" />
        </button>
      )}

      {/* Network Error Fallback */}
      {mediaError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/85 px-6 text-center">
          <AlertCircle className="h-12 w-12 text-[#e50914] mb-3" />
          <h2 className="text-xl font-bold text-white">
            Stream Temporarily Unavailable
          </h2>
          <p className="mt-1.5 max-w-md text-sm text-zinc-400">
            The sample video stream could not be reached from your current network. You can retry or return to the catalog.
          </p>
          <div className="mt-5 flex items-center gap-3">
            <Button
              onClick={() => {
                setMediaError(false);
                setIsBuffering(true);
                videoRef.current?.load();
              }}
              className="bg-[#e50914] hover:bg-[#f6121d] text-white"
            >
              Retry Stream
            </Button>
            <Button
              variant="secondary"
              asChild
              className="bg-white/15 text-white hover:bg-white/25"
            >
              <Link href="/">Return Home</Link>
            </Button>
          </div>
        </div>
      )}

      {/* Top Gradient Header */}
      <div
        className={cn(
          "absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-4 bg-gradient-to-b from-black/85 via-black/40 to-transparent px-4 sm:px-8 pt-5 pb-12 transition-opacity duration-300",
          controlsVisible ? "opacity-100" : "opacity-0 pointer-events-none"
        )}
      >
        <div className="flex items-center gap-3 min-w-0">
          <Button
            asChild
            variant="ghost"
            size="icon"
            className="text-white hover:bg-white/15 shrink-0"
          >
            <Link href="/" aria-label="Back to browse">
              <ArrowLeft className="h-6 w-6" />
            </Link>
          </Button>
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-bold text-white truncate">
              {content.title}
            </h1>
            <p className="text-xs text-zinc-300 truncate">
              {activeEpisode
                ? `Season ${activeEpisode.season} • Episode ${activeEpisode.episodeNumber}: ${activeEpisode.title}`
                : `${content.releaseYear} • ${content.maturityRating} • ${content.genres.join(
                    ", "
                  )}`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden sm:inline-flex items-center rounded bg-white/15 px-2 py-0.5 text-[11px] font-semibold text-zinc-100 border border-white/15">
            {quality}
          </span>
          {playbackRate !== 1 && (
            <span className="inline-flex items-center rounded bg-[#e50914]/80 px-2 py-0.5 text-[11px] font-bold text-white">
              {playbackRate}x
            </span>
          )}
        </div>
      </div>

      {/* Skip Intro Floating CTA */}
      {showSkipIntro && (
        <div className="absolute right-6 sm:right-10 bottom-28 z-30 animate-slide-up">
          <Button
            onClick={handleSkipIntro}
            size="lg"
            className="bg-white/95 text-black hover:bg-white font-bold shadow-2xl border border-white/40 px-5"
          >
            <FastForward className="mr-2 h-4 w-4" />
            Skip Intro
          </Button>
        </div>
      )}

      {/* Next Episode Auto-Play Countdown Card */}
      {autoPlayCountdown !== null && nextTarget && (
        <div className="absolute right-4 sm:right-8 bottom-28 z-30 w-80 sm:w-96 rounded-xl bg-[#141414]/95 border border-white/15 p-4 shadow-2xl backdrop-blur-md animate-slide-up">
          <div className="flex items-start justify-between gap-2 mb-2.5">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#e50914]">
                {nextTarget.kind === "episode" ? "Next Episode" : "Up Next"} in{" "}
                {autoPlayCountdown}s
              </p>
              <h3 className="text-sm font-bold text-white line-clamp-1 mt-0.5">
                {nextTarget.title}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => {
                setAutoPlayCountdown(null);
                setCountdownDismissed(true);
              }}
              aria-label="Cancel auto-play"
              className="rounded p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex gap-3 items-center">
            <img
              src={nextTarget.thumbnailUrl}
              alt={nextTarget.title}
              className="h-16 w-28 rounded-md object-cover shrink-0 border border-white/10"
            />
            <p className="text-xs text-zinc-400 line-clamp-3">
              {nextTarget.subtitle}
            </p>
          </div>

          <div className="mt-3.5 flex items-center gap-2">
            <Button
              size="sm"
              onClick={() => router.push(nextTarget.href)}
              className="flex-1 bg-white text-black hover:bg-zinc-200 font-bold"
            >
              <Play className="mr-1.5 h-3.5 w-3.5 fill-current" />
              Play Now
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setAutoPlayCountdown(null);
                setCountdownDismissed(true);
              }}
              className="bg-white/10 hover:bg-white/20 text-white"
            >
              Cancel
            </Button>
          </div>
        </div>
      )}

      {/* Episodes Slide-Over Drawer (for TV Series) */}
      {episodesOpen && episodes.length > 0 && (
        <div className="absolute right-0 top-0 bottom-0 z-40 w-80 sm:w-96 bg-[#0a0a0c]/95 border-l border-white/10 backdrop-blur-xl flex flex-col">
          <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
            <div>
              <h2 className="text-base font-bold text-white">Episodes</h2>
              <p className="text-xs text-zinc-400">{content.title}</p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setEpisodesOpen(false)}
              className="text-zinc-300 hover:bg-white/10"
            >
              <X className="h-5 w-5" />
            </Button>
          </div>
          <ScrollArea className="flex-1 p-4">
            <div className="space-y-3">
              {episodes.map((ep) => {
                const isCurrent = activeEpisode?.id === ep.id;
                return (
                  <button
                    key={ep.id}
                    type="button"
                    onClick={() => {
                      setEpisodesOpen(false);
                      router.push(
                        `/watch/${content.id}?episode=${encodeURIComponent(
                          ep.id
                        )}`
                      );
                    }}
                    className={cn(
                      "w-full text-left flex gap-3 rounded-lg p-2.5 border transition-all",
                      isCurrent
                        ? "bg-[#e50914]/15 border-[#e50914]/50"
                        : "bg-[#141414] border-white/5 hover:border-white/20"
                    )}
                  >
                    <img
                      src={ep.thumbnailUrl}
                      alt={ep.title}
                      className="h-16 w-24 rounded object-cover shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-white truncate">
                        {ep.episodeNumber}. {ep.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-zinc-400 line-clamp-2">
                        {ep.description}
                      </p>
                      <p className="mt-1 text-[10px] text-zinc-500">
                        {formatDuration(ep.durationSeconds)}
                        {isCurrent ? " • Playing" : ""}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </ScrollArea>
        </div>
      )}

      {/* Bottom Controls Bar */}
      <div
        className={cn(
          "absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/95 via-black/70 to-transparent px-4 sm:px-8 pt-12 pb-5 transition-opacity duration-300",
          controlsVisible ? "opacity-100" : "opacity-0 pointer-events-none"
        )}
      >
        {/* Interactive Seek Bar with Buffered Track */}
        <div className="mb-3 space-y-1.5">
          <div className="relative flex items-center">
            <div
              className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 h-1.5 rounded-full bg-white/25 transition-all"
              style={{ width: `${bufferedPercent}%` }}
            />
            <Slider
              value={[Math.min(currentTime, duration || 1)]}
              min={0}
              max={duration || 100}
              step={0.5}
              onValueChange={handleSeek}
              aria-label="Video seek bar"
              className="relative z-10 cursor-pointer [&>span:first-child]:h-1.5 [&>span:first-child]:bg-white/20 [&>span:first-child>span]:bg-[#e50914] [&_[role=slider]]:h-4 [&_[role=slider]]:w-4 [&_[role=slider]]:border-[#e50914] [&_[role=slider]]:bg-white"
            />
          </div>

          <div className="flex items-center justify-between text-xs font-medium text-zinc-300 tabular-nums">
            <span>{formatDuration(currentTime)}</span>
            <span>-{formatDuration(Math.max(0, duration - currentTime))}</span>
          </div>
        </div>

        {/* Control Buttons Row */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Left Controls: Play, Seek ±10s, Volume */}
          <div className="flex items-center gap-1 sm:gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={togglePlay}
              aria-label={isPlaying ? "Pause" : "Play"}
              className="text-white hover:bg-white/15 h-10 w-10"
            >
              {isPlaying ? (
                <Pause className="h-5 w-5 fill-current" />
              ) : (
                <Play className="h-5 w-5 fill-current ml-0.5" />
              )}
            </Button>

            <Button
              variant="ghost"
              size="icon"
              onClick={() => seekBy(-10)}
              aria-label="Rewind 10 seconds"
              title="Rewind 10s (J / ←)"
              className="text-white hover:bg-white/15 h-9 w-9"
            >
              <RotateCcw className="h-4 w-4" />
            </Button>

            <Button
              variant="ghost"
              size="icon"
              onClick={() => seekBy(10)}
              aria-label="Forward 10 seconds"
              title="Forward 10s (L / →)"
              className="text-white hover:bg-white/15 h-9 w-9"
            >
              <RotateCw className="h-4 w-4" />
            </Button>

            {/* Volume Controls */}
            <div className="flex items-center gap-2 ml-1">
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleMute}
                aria-label={isMuted ? "Unmute" : "Mute"}
                className="text-white hover:bg-white/15 h-9 w-9"
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="h-5 w-5 text-zinc-400" />
                ) : (
                  <Volume2 className="h-5 w-5" />
                )}
              </Button>
              <div className="hidden sm:block w-24">
                <Slider
                  value={[isMuted ? 0 : volume]}
                  min={0}
                  max={1}
                  step={0.02}
                  onValueChange={handleVolumeChange}
                  aria-label="Volume"
                  className="cursor-pointer [&>span:first-child]:h-1 [&>span:first-child]:bg-white/25 [&>span:first-child>span]:bg-white [&_[role=slider]]:h-3 [&_[role=slider]]:w-3"
                />
              </div>
            </div>
          </div>

          {/* Right Controls: Next Episode, Episodes List, Speed, Quality, Fullscreen */}
          <div className="flex items-center gap-1 sm:gap-2">
            {nextTarget && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => router.push(nextTarget.href)}
                className="text-zinc-200 hover:bg-white/15 hover:text-white text-xs gap-1.5"
                title={`Up Next: ${nextTarget.title}`}
              >
                <SkipForward className="h-4 w-4" />
                <span className="hidden md:inline">
                  {nextTarget.kind === "episode" ? "Next Ep" : "Up Next"}
                </span>
              </Button>
            )}

            {episodes.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setEpisodesOpen((o) => !o)}
                className="text-zinc-200 hover:bg-white/15 hover:text-white text-xs gap-1.5"
              >
                <ListVideo className="h-4 w-4" />
                <span className="hidden md:inline">Episodes</span>
              </Button>
            )}

            {/* Playback Speed Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-zinc-200 hover:bg-white/15 hover:text-white text-xs gap-1.5"
                  aria-label="Playback speed"
                >
                  <Gauge className="h-4 w-4" />
                  <span>{playbackRate}x</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                side="top"
                className="w-40 bg-[#141414]/95 border-white/15 text-white backdrop-blur-md"
              >
                <DropdownMenuLabel className="text-xs text-zinc-400">
                  Playback Speed
                </DropdownMenuLabel>
                <DropdownMenuSeparator className="bg-white/10" />
                {PLAYBACK_SPEEDS.map((speed) => (
                  <DropdownMenuItem
                    key={speed}
                    onClick={() => handleSpeedChange(speed)}
                    className="flex items-center justify-between cursor-pointer focus:bg-white/10"
                  >
                    <span>
                      {speed === 1 ? "Normal (1x)" : `${speed}x`}
                    </span>
                    {playbackRate === speed && (
                      <Check className="h-3.5 w-3.5 text-[#e50914]" />
                    )}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Quality Selection Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-zinc-200 hover:bg-white/15 hover:text-white text-xs gap-1.5"
                  aria-label="Video quality"
                >
                  <Settings className="h-4 w-4" />
                  <span className="hidden sm:inline">{quality}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                side="top"
                className="w-48 bg-[#141414]/95 border-white/15 text-white backdrop-blur-md"
              >
                <DropdownMenuLabel className="text-xs text-zinc-400">
                  Video Quality
                </DropdownMenuLabel>
                <DropdownMenuSeparator className="bg-white/10" />
                {QUALITY_OPTIONS.map((opt) => (
                  <DropdownMenuItem
                    key={opt.label}
                    onClick={() => handleQualityChange(opt.label)}
                    className="flex items-center justify-between cursor-pointer focus:bg-white/10"
                  >
                    <div>
                      <div className="text-xs font-semibold">{opt.label}</div>
                      <div className="text-[10px] text-zinc-400">
                        {opt.detail}
                      </div>
                    </div>
                    {quality === opt.label && (
                      <Check className="h-3.5 w-3.5 text-[#e50914]" />
                    )}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Fullscreen Toggle */}
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
              title="Fullscreen (F)"
              className="text-white hover:bg-white/15 h-9 w-9"
            >
              {isFullscreen ? (
                <Minimize className="h-5 w-5" />
              ) : (
                <Maximize className="h-5 w-5" />
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
