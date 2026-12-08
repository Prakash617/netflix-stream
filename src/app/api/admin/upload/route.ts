import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import {
  isValidMp4File,
  listPublicVideos,
  saveUploadedVideo,
} from "@/lib/video-upload";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const session = getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const videos = listPublicVideos();
    return NextResponse.json({ videos });
  } catch {
    return NextResponse.json(
      { error: "Failed to list uploaded videos." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const session = getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Invalid multipart/form-data payload." },
      { status: 400 }
    );
  }

  const entry = formData.get("video");
  if (!(entry instanceof File)) {
    return NextResponse.json(
      { error: 'Missing "video" file field in form data.' },
      { status: 400 }
    );
  }

  if (entry.size === 0) {
    return NextResponse.json(
      { error: "Uploaded video file is empty." },
      { status: 400 }
    );
  }

  if (!isValidMp4File(entry.name, entry.type)) {
    return NextResponse.json(
      { error: "Only MP4 video files (.mp4 / video/mp4) are supported." },
      { status: 400 }
    );
  }

  try {
    const saved = await saveUploadedVideo(entry);
    return NextResponse.json({
      success: true,
      url: saved.url,
      size: saved.size,
      filename: saved.filename,
      uploadedAt: saved.uploadedAt,
    });
  } catch (err) {
    console.error("Video upload failed:", err);
    return NextResponse.json(
      { error: "Failed to save uploaded video." },
      { status: 500 }
    );
  }
}
