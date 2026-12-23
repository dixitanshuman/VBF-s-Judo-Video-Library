import { currentUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { signedUrl, storageReady } from "@/lib/r2";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await currentUser())) return Response.json({ error: "Sign in first" }, { status: 401 });
  const { id } = await params;
  const [m] = /^\d{1,9}$/.test(id) ? await sql`select video_key from matches where id = ${id}` : [];
  if (!m?.video_key || !storageReady) return Response.json({ error: "No video" }, { status: 404 });
  return Response.json({ url: await signedUrl("GET", m.video_key, 7200) }, { headers: { "Cache-Control": "no-store" } });
}
