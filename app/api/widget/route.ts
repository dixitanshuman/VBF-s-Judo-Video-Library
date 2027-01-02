import { hashToken } from "@/lib/auth";
import { clock, medal, sql, type Match } from "@/lib/db";
import { allowed } from "@/lib/prefs";
import { term, type Language } from "@/lib/text";
import { WORDS } from "@/lib/words";

const headers = { "Cache-Control": "no-store" };

/** The matches for the Android home screen widget, in its owner's language. */
export async function GET(req: Request) {
  const key = req.headers.get("authorization")?.match(/^Bearer ([\w-]{20,100})$/)?.[1];
  const [user] = key ? await sql`select u.language from widget_keys k join users u on u.id = k.user_id where k.token_hash = ${hashToken(key)} and u.active` : [];
  if (!user) return Response.json({ error: "Connect the widget again" }, { status: 401, headers });
  const w = WORDS[(allowed("language", user.language) ? user.language : "en") as Language];
  const matches = await sql<Match[]>`
    select m.*, e.name as event, a.name as athlete from matches m join events e on e.id = m.event_id join athletes a on a.id = m.athlete_id
    order by e.year desc, e.name, a.name, m.contest_no nulls last, m.youtube_start, m.id`;
  return Response.json({
    matches: matches.map((m) => ({
      id: m.id, athlete: m.athlete, event: term(w, m.event), detail: `${term(w, m.round)}, ${m.weight_class} ${w.kg}`, opponent: m.opponent,
      result: m.result ? `${term(w, m.result)} ${clock(m.contest_seconds)}`.trim() : "", won: m.result === "Won", weight: m.weight_class, medal: medal(m),
    })),
  }, { headers });
}
