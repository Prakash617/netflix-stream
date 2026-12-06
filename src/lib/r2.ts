import { S3Client } from "@aws-sdk/client-s3";

const r2Endpoint = process.env.R2_ENDPOINT;
const r2AccessKeyId = process.env.R2_ACCESS_KEY_ID;
const r2SecretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
const r2Bucket = process.env.R2_BUCKET_NAME;
const r2PublicUrl = process.env.R2_PUBLIC_URL;

if (!r2Endpoint || !r2AccessKeyId || !r2SecretAccessKey || !r2Bucket) {
  throw new Error(
    "Missing Cloudflare R2 environment variables. Set R2_ENDPOINT, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME"
  );
}

export const r2Client = new S3Client({
  endpoint: r2Endpoint,
  region: "auto",
  credentials: {
    accessKeyId: r2AccessKeyId,
    secretAccessKey: r2SecretAccessKey,
  },
  forcePathStyle: true, // Required for R2 compatibility
});

export { r2Bucket, r2PublicUrl };
