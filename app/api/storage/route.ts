import { signedUrl, storageReady } from "@/lib/r2";

export const dynamic = "force-dynamic";

// Asks the bucket for a file that never exists. "NoSuchKey" proves the address, keys and bucket name all work.
export async function GET() {
  if (!storageReady) return Response.json({ storage: "settings missing" }, { status: 503 });
  try {
    const res = await fetch(await signedUrl("GET", "storage-check", 60), { cache: "no-store" });
    const code = (await res.text()).match(/<Code>(\w+)<\/Code>/)?.[1] ?? `status ${res.status}`;
    return code === "NoSuchKey" ? Response.json({ storage: "ok" }) : Response.json({ storage: code }, { status: 503 });
  } catch {
    return Response.json({ storage: "unreachable" }, { status: 503 });
  }
}
