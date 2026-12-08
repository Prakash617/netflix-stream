import type { UploadedVideo } from "@/types";

export interface VideoUploadResponse {
  success: true;
  url: string;
  size: number;
  filename: string;
  uploadedAt: string;
}

export function isClientValidMp4(file: File): boolean {
  const nameOk = file.name.toLowerCase().endsWith(".mp4");
  const type = (file.type || "").toLowerCase();
  if (type === "video/mp4" || type === "application/mp4") {
    return true;
  }
  return nameOk && (type === "" || type === "application/octet-stream");
}

export function uploadVideoFile(
  file: File,
  onProgress?: (percent: number) => void
): Promise<UploadedVideo> {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append("video", file);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/admin/upload");

    xhr.upload.addEventListener("progress", (event) => {
      if (event.lengthComputable && onProgress) {
        const pct = Math.min(99, Math.round((event.loaded / event.total) * 100));
        onProgress(pct);
      }
    });

    xhr.addEventListener("load", () => {
      let data: Partial<VideoUploadResponse> & { error?: string } = {};
      try {
        data = JSON.parse(xhr.responseText);
      } catch {
        // Non-JSON error response
      }

      if (xhr.status >= 200 && xhr.status < 300 && data.success && data.url) {
        onProgress?.(100);
        const filename =
          data.filename || data.url.split("/").pop() || file.name;
        resolve({
          filename,
          url: data.url,
          size: typeof data.size === "number" ? data.size : file.size,
          uploadedAt: data.uploadedAt || new Date().toISOString(),
        });
        return;
      }

      reject(
        new Error(
          data.error || `Upload failed with status ${xhr.status || 500}.`
        )
      );
    });

    xhr.addEventListener("error", () => {
      reject(new Error("Network error while uploading video."));
    });

    xhr.addEventListener("abort", () => {
      reject(new Error("Video upload was cancelled."));
    });

    xhr.send(formData);
  });
}
