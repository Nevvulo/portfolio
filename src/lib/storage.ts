import { PutObjectCommand, type PutObjectCommandInput, S3Client } from "@aws-sdk/client-s3";

let s3: S3Client | null = null;

/**
 * S3 client, created on first upload so a missing setting fails the request that
 * needs it (with a clear message) rather than every route that imports this file.
 */
function getS3(): { client: S3Client; endpoint: string } {
  const endpoint = process.env.S3_ENDPOINT;
  const accessKeyId = process.env.S3_ACCESS_KEY;
  const secretAccessKey = process.env.S3_SECRET_KEY;
  if (!endpoint || !accessKeyId || !secretAccessKey) {
    throw new Error("S3_ENDPOINT, S3_ACCESS_KEY and S3_SECRET_KEY must be set to upload files");
  }
  s3 ??= new S3Client({
    endpoint,
    region: "us-east-1",
    credentials: { accessKeyId, secretAccessKey },
    forcePathStyle: true, // required for MinIO
  });
  return { client: s3, endpoint };
}

const BUCKET = process.env.S3_BUCKET || "portfolio";

export async function uploadFile(
  filepath: string,
  body: Buffer | ReadableStream | NodeJS.ReadableStream,
  contentType: string,
): Promise<{ url: string }> {
  const { client, endpoint } = getS3();
  await client.send(
    new PutObjectCommand({
      Bucket: BUCKET,
      Key: filepath,
      Body: body as PutObjectCommandInput["Body"],
      ContentType: contentType,
      ACL: "public-read",
    }),
  );
  const publicUrl = process.env.S3_PUBLIC_URL || endpoint;
  return { url: `${publicUrl}/${BUCKET}/${filepath}` };
}
