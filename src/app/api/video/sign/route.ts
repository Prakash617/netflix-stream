import { NextRequest, NextResponse } from "next/server";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export const runtime = "nodejs";

function isR2Configured() {
  return Boolean(
    process.env.R2_ENDPOINT &&
      process.env.R2_ACCESS_KEY_ID &&
      process.env.R2_SECRET_ACCESS_KEY &&
      process.env.R2_BUCKET_NAME
  );
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const key = searchParams.get("key");
  const expiresIn = Number(searchParams.get("expires")) || 3600;

  if (!key) {
    return NextResponse.json({ error: "Missing 'key' query parameter" }, { status: 400 });
  }

  // If R2 is not configured, return the raw URL directly (works for public CDN URLs)
  if (!isR2Configured()) {
    return NextResponse.json({ url: key, expiresIn });
  }

  try {
    const { S3Client } = await import("@aws-sdk/client-s3");
    const { r2Bucket } = await import("@/lib/r2");

    const client = new S3Client({
      endpoint: process.env.R2_ENDPOINT,
      region: "auto",
      credentials: {
        accessKeyId: process.env.R2_ACCESS_KEY_ID!,
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
      },
      forcePathStyle: true,
    });

    const command = new GetObjectCommand({
      Bucket: r2Bucket,
      Key: key,
    });

    const signedUrl = await getSignedUrl(client, command, { expiresIn });

    return NextResponse.json({ url: signedUrl, expiresIn });
  } catch (error) {
    console.error("R2 signed URL error:", error);
    // Fall back to raw URL on error
    return NextResponse.json({ url: key, expiresIn });
  }
}
