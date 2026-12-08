import fs from "fs";
import path from "path";
import type { UploadedVideo } from "@/types";

export type { UploadedVideo };

export const PUBLIC_VIDEOS_DIR = path.join(process.cwd(), "public", "videos");

const ALLOWED_MP4_MIME_TYPES = new Set([
  "video/mp4",
  "application/mp4",
]);

const GENERIC_BINARY_MIME_TYPES = new Set([
  "",
  "application/octet-stream",
]);

export function isValidMp4File(filename: string, mimeType: string): boolean {
  const ext = path.extname(filename || "").toLowerCase();
  const normalizedMime = (mimeType || "").trim().toLowerCase();

  if (ALLOWED_MP4_MIME_TYPES.has(normalizedMime)) {
    return true;
  }

  if (ext === ".mp4" && GENERIC_BINARY_MIME_TYPES.has(normalizedMime)) {
    return true;
  }

  return false;
}

export function buildUniqueVideoFilename(originalName: string): string {
  const baseWithExt = path.basename(originalName || "video.mp4");
  const ext = path.extname(baseWithExt);
  const rawBase = ext ? baseWithExt.slice(0, -ext.length) : baseWithExt;
  const sanitizedBase =
    rawBase
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^[-.]+|[-.]+$/g, "")
      .slice(0, 80) || "video";

  return `${Date.now()}-${sanitizedBase}.mp4`;
}

export function ensureVideosDirectory(): void {
  if (!fs.existsSync(PUBLIC_VIDEOS_DIR)) {
    fs.mkdirSync(PUBLIC_VIDEOS_DIR, { recursive: true });
  }
}

export function listPublicVideos(): UploadedVideo[] {
  try {
    if (!fs.existsSync(PUBLIC_VIDEOS_DIR)) {
      return [];
    }

    const entries = fs.readdirSync(PUBLIC_VIDEOS_DIR);
    const videos: Array<UploadedVideo & { mtimeMs: number }> = [];

    for (const filename of entries) {
      if (!filename.toLowerCase().endsWith(".mp4")) continue;
      const fullPath = path.join(PUBLIC_VIDEOS_DIR, filename);
      try {
        const stat = fs.statSync(fullPath);
        if (!stat.isFile()) continue;
        videos.push({
          filename,
          url: `/videos/${filename}`,
          size: stat.size,
          uploadedAt: stat.mtime.toISOString(),
          mtimeMs: stat.mtimeMs,
        });
      } catch {
        // Skip unreadable entries
      }
    }

    videos.sort((a, b) => b.mtimeMs - a.mtimeMs);
    return videos.map(({ filename, url, size, uploadedAt }) => ({
      filename,
      url,
      size,
      uploadedAt,
    }));
  } catch {
    return [];
  }
}

export async function saveUploadedVideo(file: File): Promise<UploadedVideo> {
  ensureVideosDirectory();

  const filename = buildUniqueVideoFilename(file.name);
  const targetPath = path.join(PUBLIC_VIDEOS_DIR, filename);
  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  await fs.promises.writeFile(targetPath, buffer);

  return {
    filename,
    url: `/videos/${filename}`,
    size: buffer.byteLength,
    uploadedAt: new Date().toISOString(),
  };
}
