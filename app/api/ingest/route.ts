import { randomBytes } from "node:crypto";
import { hashToken } from "@/lib/auth";
import { sql } from "@/lib/db";
import { signedUrl, storageReady } from "@/lib/r2";

// Used by tools/upload_clips.py. "prepare" saves the match details and returns an upload link;
// "complete" checks that the file really arrived before the site starts using it.
const slug = (s: string) => s.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "x";
const bad = (error: string, status = 400) => Response.json({ error }, { status });

export async function POST(req: Request) {
  const token = req.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  const [key] = await sql`select 1 from upload_keys k join users u on u.id = k.user_id
    where k.token_hash = ${hashToken(token)} and u.active and u.role = 'admin'`;
  if (!key) return bad("The upload key is not valid", 401);

  let b: Record<string, unknown>;
  try { b = Object(await req.json()); } catch { return bad("Send JSON"); }
  const text = (k: string) => (b[k] == null ? "" : String(b[k]).trim().slice(0, 500)) || null;
  const int = (k: string) => { const v = text(k); return v && /^\d{1,9}$/.test(v) ? Number(v) : null; };

  // Athlete photos are named by roster ID and a fingerprint of the file, so an unchanged photo is not sent twice.
  if (b.action === "photo" || b.action === "photo-complete") {
    const rosterId = text("roster_id") ?? "", print = text("fingerprint") ?? "";
    if (!/^JD\d{3}$/.test(rosterId) || !/^[0-9a-f]{16}$/.test(print)) return bad("A photo must be named by roster ID, such as JD001.webp");
    const [a] = await sql`select id, photo_key from athletes where roster_id = ${rosterId}`;
    if (!a) return bad(`${rosterId} is not in the library's roster`);
    const path = `photos/${rosterId.toLowerCase()}-${print}.webp`;
    if (b.action === "photo") return Response.json({ has_photo: a.photo_key === path, storage: storageReady, put_url: storageReady ? await signedUrl("PUT", path, 900) : null });
    const head = await fetch(await signedUrl("HEAD", path, 60), { method: "HEAD", cache: "no-store" });
    if (!head.ok || Number(head.headers.get("content-length")) !== int("bytes")) return bad("The stored photo is missing or incomplete", 409);
    await sql`update athletes set photo_key = ${path} where id = ${a.id}`;
    return Response.json({ ok: true });
  }

  if (b.action === "complete") {
    const [m] = await sql`select id from matches where id = ${int("id")}`;
    const path = text("key") ?? "", bytes = int("bytes") ?? Number(b.bytes);
    if (!m || !/^\d{4}\/[a-z0-9/-]+\.mp4$/.test(path) || !Number.isSafeInteger(bytes)) return bad("Unknown match or file");
    const head = await fetch(await signedUrl("HEAD", path, 60), { method: "HEAD", cache: "no-store" });
    if (!head.ok || Number(head.headers.get("content-length")) !== bytes) return bad("The stored file is missing or incomplete", 409);
    await sql`update matches set video_key = ${path}, video_bytes = ${bytes}, video_seconds = ${Number(b.seconds) || null}, video_at = now() where id = ${m.id}`;
    return Response.json({ ok: true });
  }

  const event = text("event"), year = int("year"), athlete = text("athlete"), weight = text("weight"), round = text("round"), opponent = text("opponent");
  if (!event || !year || !athlete || !weight || !round || !opponent) return bad("event, year, athlete, weight, round and opponent are required");
  if (!/^[+-]\d{2,3}$/.test(weight)) return bad("weight must look like -57 or +78");
  const result = text("result"), youtube = text("youtube_id");
  if (result && result !== "Won" && result !== "Lost") return bad("result must be Won or Lost");
  if (youtube && !/^[\w-]{11}$/.test(youtube)) return bad("youtube_id must be the 11-character video id");
  const start = int("youtube_start"), end = int("youtube_end");
  if (start != null && end != null && end <= start) return bad("youtube_end must be after youtube_start");

  const m = await sql.begin(async (tx) => {
    const [e] = await tx`insert into events (name, slug, year) values (${event}, ${slug(event)}, ${year})
      on conflict (name) do update set year = excluded.year returning id, slug`;
    const [a] = await tx`insert into athletes (name, state) values (${athlete}, ${text("state") ?? ""})
      on conflict (name, state) do update set name = excluded.name returning id`;
    // A blank cell in the list never wipes a value that is already saved.
    const [row] = await tx`
      insert into matches as m (event_id, athlete_id, weight_class, round, opponent, contest_no, mat, result, contest_seconds, note, youtube_id, youtube_start, youtube_end)
      values (${e.id}, ${a.id}, ${weight}, ${round}, ${opponent}, ${int("contest_no")}, ${text("mat")}, ${result}, ${int("contest_seconds")}, ${text("note")}, ${youtube}, ${start}, ${end})
      on conflict (event_id, athlete_id, weight_class, round) do update set opponent = excluded.opponent,
        contest_no = coalesce(excluded.contest_no, m.contest_no), mat = coalesce(excluded.mat, m.mat),
        result = coalesce(excluded.result, m.result), contest_seconds = coalesce(excluded.contest_seconds, m.contest_seconds),
        note = coalesce(excluded.note, m.note), youtube_id = coalesce(excluded.youtube_id, m.youtube_id),
        youtube_start = coalesce(excluded.youtube_start, m.youtube_start), youtube_end = coalesce(excluded.youtube_end, m.youtube_end)
      returning id, video_key`;
    return { id: row.id as number, video_key: row.video_key as string | null, event: e.slug as string };
  });
  // Every upload gets a new name. Files are never overwritten, so a bad replacement cannot destroy a good clip.
  const path = `${year}/${m.event}/${weight.slice(1)}kg${weight[0] === "+" ? "-plus" : ""}/${slug(`${athlete} ${text("state") ?? ""}`)}/${slug(round)}-${randomBytes(4).toString("hex")}.mp4`;
  return Response.json({ id: m.id, key: path, has_video: !!m.video_key, storage: storageReady, put_url: storageReady ? await signedUrl("PUT", path, 21600) : null });
}
