import "server-only";
import crypto from "crypto";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const ALLOWED_IMAGE_TYPES = new Map<string, string>([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
]);

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

function getS3Config() {
  const endpoint = process.env.S3_ENDPOINT;
  const bucket = process.env.S3_BUCKET;
  const accessKeyId = process.env.S3_ACCESS_KEY_ID;
  const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY;

  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) {
    throw new Error("Missing S3 storage environment variables");
  }

  return {
    endpoint,
    bucket,
    region: process.env.S3_REGION ?? "auto",
    forcePathStyle: process.env.S3_FORCE_PATH_STYLE === "true",
    credentials: { accessKeyId, secretAccessKey },
  };
}

let s3Client: S3Client | null = null;

function getS3Client(): { client: S3Client; bucket: string } {
  const config = getS3Config();
  if (!s3Client) {
    s3Client = new S3Client({
      endpoint: config.endpoint,
      region: config.region,
      forcePathStyle: config.forcePathStyle,
      credentials: config.credentials,
    });
  }
  return { client: s3Client, bucket: config.bucket };
}

export async function createPresignedImageUpload(params: {
  folder: "products" | "categories" | "collections" | "hero";
  contentType: string;
  sizeBytes: number;
}) {
  const ext = ALLOWED_IMAGE_TYPES.get(params.contentType);
  if (!ext) {
    throw new Error("Only JPEG, PNG, and WebP images are allowed");
  }
  if (params.sizeBytes <= 0 || params.sizeBytes > MAX_UPLOAD_BYTES) {
    throw new Error("Image must be between 1 byte and 5 MB");
  }

  const { client, bucket } = getS3Client();
  const objectKey = `${params.folder}/${crypto.randomUUID()}.${ext}`;

  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: objectKey,
    ContentType: params.contentType,
    ContentLength: params.sizeBytes,
  });

  const uploadUrl = await getSignedUrl(client, command, { expiresIn: 120 });

  return { uploadUrl, objectKey };
}

export async function deleteStoredImage(objectKey: string): Promise<void> {
  const { client, bucket } = getS3Client();
  await client.send(
    new DeleteObjectCommand({
      Bucket: bucket,
      Key: objectKey,
    }),
  );
}

export async function getStoredImage(objectKey: string) {
  const { client, bucket } = getS3Client();
  return client.send(
    new GetObjectCommand({
      Bucket: bucket,
      Key: objectKey,
    }),
  );
}
