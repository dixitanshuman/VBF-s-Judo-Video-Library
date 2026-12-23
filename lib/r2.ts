import { AwsClient } from "aws4fetch";

const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET, R2_ENDPOINT } = process.env;
export const storageReady = !!(R2_ACCESS_KEY_ID && R2_SECRET_ACCESS_KEY && R2_BUCKET && (R2_ACCOUNT_ID || R2_ENDPOINT));

export async function signedUrl(method: "GET" | "PUT" | "HEAD", key: string, seconds: number, downloadAs?: string) {
  const aws = new AwsClient({ accessKeyId: R2_ACCESS_KEY_ID!, secretAccessKey: R2_SECRET_ACCESS_KEY!, service: "s3", region: "auto" });
  const base = R2_ENDPOINT || `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`;
  const url = `${base}/${R2_BUCKET}/${key}?X-Amz-Expires=${seconds}` +
    (downloadAs ? `&response-content-disposition=${encodeURIComponent(`attachment;filename="${downloadAs}"`)}` : "");
  return (await aws.sign(url, { method, aws: { signQuery: true } })).url;
}
