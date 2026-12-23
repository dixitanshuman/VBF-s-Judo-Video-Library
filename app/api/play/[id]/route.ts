import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { signedUrl, storageReady } from "@/lib/r2";

const part = (s: string) => s.normalize("NFKD").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "");

// Returns a playback link, or with ?download=1 sends the browser to a link that saves the file.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const download = new URL(req.url).searchParams.has("download");
  if (!(await currentUser())) return download ? redirect("/login") : Response.json({ error: "Sign in first" }, { status: 401 });
  const { id } = await params;
  const [m] = /^\d{1,9}$/.test(id) ? await sql`
    select m.video_key, m.weight_class, m.round, m.opponent, a.name, a.state
    from matches m join athletes a on a.id = m.athlete_id where m.id = ${id}` : [];
  if (!m?.video_key || !storageReady) return Response.json({ error: "No video" }, { status: 404 });
  if (download) {
    const file = [`${m.name} ${m.state}`, `${m.weight_class.replace("+", "over ")}kg`, m.round, `vs ${m.opponent}`].map(part).join("_");
    redirect(await signedUrl("GET", m.video_key, 300, `${file}.mp4`));
  }
  return Response.json({ url: await signedUrl("GET", m.video_key, 7200) }, { headers: { "Cache-Control": "no-store" } });
}
