"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileVideo,
  Loader2,
  PlusCircle,
  Upload,
} from "lucide-react";
import { formatFileSize } from "@/lib/utils";
import {
  isClientValidMp4,
  uploadVideoFile,
} from "@/lib/video-upload-client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import type { UploadedVideo } from "@/types";

interface VideoUploadPanelProps {
  videos: UploadedVideo[];
  onVideoUploaded: (video: UploadedVideo) => void;
  onUseVideo: (video: UploadedVideo) => void;
}

export function VideoUploadPanel({
  videos,
  onVideoUploaded,
  onUseVideo,
}: VideoUploadPanelProps) {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [justUploadedUrls, setJustUploadedUrls] = useState<string[]>([]);
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMessage("");
    setStatusMessage("");
    const file = e.target.files?.[0] ?? null;
    if (!file) {
      setSelectedFile(null);
      return;
    }
    if (!isClientValidMp4(file)) {
      setSelectedFile(null);
      setErrorMessage("Invalid file format. Please select an MP4 (.mp4) video.");
      return;
    }
    setSelectedFile(file);
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      setErrorMessage("Please select an MP4 file to upload.");
      return;
    }

    setUploading(true);
    setProgress(0);
    setErrorMessage("");
    setStatusMessage("Uploading video...");

    try {
      const uploaded = await uploadVideoFile(selectedFile, (pct) => {
        setProgress(pct);
      });

      onVideoUploaded(uploaded);
      setJustUploadedUrls((prev) => [
        uploaded.url,
        ...prev.filter((u) => u !== uploaded.url),
      ]);
      setStatusMessage(
        `Uploaded ${uploaded.filename} (${formatFileSize(uploaded.size)}) to ${uploaded.url}`
      );
      setSelectedFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      toast({
        title: "Video uploaded",
        description: `${uploaded.filename} is now available for content entries.`,
      });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to upload video.";
      setErrorMessage(msg);
      setStatusMessage("");
      toast({
        title: "Upload failed",
        description: msg,
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const handleCopyUrl = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(url);
      setTimeout(() => {
        setCopiedUrl((current) => (current === url ? null : current));
      }, 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <Card className="bg-[#141414] border-white/10">
      <CardContent className="p-5 space-y-5">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#e50914]/15 border border-[#e50914]/30 text-[#e50914]">
              <Upload className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">
                Upload Video
              </h2>
              <p className="text-xs text-zinc-400">
                Upload MP4 files directly to <code className="text-zinc-300">public/videos/</code> and attach them to catalog titles.
              </p>
            </div>
          </div>

          <Badge
            variant="outline"
            className="border-white/15 bg-white/5 text-zinc-300 self-start sm:self-auto"
          >
            <FileVideo className="mr-1.5 h-3.5 w-3.5 text-[#e50914]" />
            {videos.length} {videos.length === 1 ? "video" : "videos"} stored
          </Badge>
        </div>

        {/* Upload Controls */}
        <div className="rounded-lg border border-dashed border-white/15 bg-[#0a0a0c] p-4 space-y-3">
          <div className="flex flex-col md:flex-row md:items-center gap-3">
            <div className="flex-1 min-w-0">
              <label htmlFor="admin-video-upload" className="sr-only">
                Select MP4 video file
              </label>
              <input
                ref={fileInputRef}
                id="admin-video-upload"
                type="file"
                accept=".mp4,video/mp4"
                disabled={uploading}
                onChange={handleFileChange}
                className="block w-full text-xs text-zinc-300 file:mr-3 file:rounded-md file:border file:border-white/10 file:bg-[#141414] file:px-3.5 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-white/10 cursor-pointer disabled:opacity-50"
              />
            </div>

            <Button
              type="button"
              disabled={!selectedFile || uploading}
              onClick={handleUpload}
              className="bg-[#e50914] hover:bg-[#f6121d] text-white font-semibold shrink-0"
            >
              {uploading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Uploading ({progress}%)
                </>
              ) : (
                <>
                  <Upload className="mr-2 h-4 w-4" />
                  Upload Video
                </>
              )}
            </Button>
          </div>

          {selectedFile && !uploading && (
            <p className="text-xs text-zinc-400">
              Ready to upload:{" "}
              <span className="font-medium text-white">{selectedFile.name}</span>{" "}
              ({formatFileSize(selectedFile.size)})
            </p>
          )}

          {uploading && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-zinc-400">{statusMessage}</span>
                <span className="font-mono font-medium text-white">
                  {progress}%
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full bg-[#e50914] transition-all duration-150"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {!uploading && statusMessage && (
            <div className="flex items-center gap-2 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
              <span className="truncate">{statusMessage}</span>
            </div>
          )}

          {errorMessage && (
            <div className="flex items-center gap-2 rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
              <span>{errorMessage}</span>
            </div>
          )}
        </div>

        {/* Recently Uploaded & Available Videos */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Recently Uploaded Videos
            </h3>
            <span className="text-[11px] text-zinc-500">
              Newest first · Click &ldquo;Use this video&rdquo; to fill into the content form
            </span>
          </div>

          {videos.length === 0 ? (
            <div className="rounded-lg border border-white/10 bg-[#0a0a0c] px-4 py-6 text-center text-xs text-zinc-500">
              No MP4 videos uploaded yet. Upload your first video above.
            </div>
          ) : (
            <div className="divide-y divide-white/5 rounded-lg border border-white/10 bg-[#0a0a0c] max-h-64 overflow-y-auto">
              {videos.map((video) => {
                const isNew = justUploadedUrls.includes(video.url);
                return (
                  <div
                    key={video.url}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 hover:bg-white/[0.02] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <FileVideo className="h-4 w-4 shrink-0 text-[#e50914]" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="truncate text-sm font-medium text-white">
                            {video.filename}
                          </p>
                          {isNew && (
                            <Badge className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/20 text-[10px] px-1.5 py-0">
                              New
                            </Badge>
                          )}
                        </div>
                        <p className="truncate font-mono text-xs text-zinc-400">
                          {video.url} · {formatFileSize(video.size)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-auto">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleCopyUrl(video.url)}
                        title="Copy video URL"
                        className="h-8 border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10 hover:text-white px-2.5"
                      >
                        {copiedUrl === video.url ? (
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </Button>
                      <Button
                        asChild
                        variant="outline"
                        size="sm"
                        title="Open in full-page content form"
                        className="h-8 border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10 hover:text-white px-2.5"
                      >
                        <Link
                          href={`/admin/content/new?videoUrl=${encodeURIComponent(video.url)}`}
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => onUseVideo(video)}
                        className="h-8 bg-[#e50914] hover:bg-[#f6121d] text-white font-medium"
                      >
                        <PlusCircle className="mr-1.5 h-3.5 w-3.5" />
                        Use this video
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
