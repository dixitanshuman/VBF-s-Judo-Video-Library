import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { clock, sql, type Match } from "@/lib/db";
import { words } from "@/lib/prefs";
import { storageReady } from "@/lib/r2";
import { fill, term } from "@/lib/text";
import { Portrait } from "../../roster";

export default async function Athlete({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const w = await words();
  const { id } = await params;
  if (!/^\d{1,9}$/.test(id)) notFound();
  const [a] = await sql`select id, name, state, level, weight_class, photo_key from athletes where id = ${id}`;
  if (!a) notFound();
  const matches = await sql<Match[]>`
    select m.*, e.name as event from matches m join events e on e.id = m.event_id
    where m.athlete_id = ${id} order by e.year desc, e.name, m.contest_no nulls last, m.youtube_start, m.id`;
  const events = [...new Set(matches.map((m) => m.event))];
  return (
    <>
      <p><Link href="/">{w.allJudoka}</Link></p>
      <div className="athlete" data-level={a.level}>
        <Portrait id={a.id} photo={a.photo_key} />
        <div><h1>{a.name}</h1><p className="muted">{[a.weight_class && `${a.weight_class} ${w.kg}`, term(w, a.level), a.state].filter(Boolean).join(", ")}</p></div>
      </div>
      {matches.length === 0 && <p>{fill(w.noneAdded, { name: a.name })}</p>}
      {events.map((event) => (
        <section key={event}>
          <h2>{term(w, event)}</h2>
          <ul className="bouts">{matches.filter((m) => m.event === event).map((m) => (
            <li key={m.id}><Link href={`/match/${m.id}`}>
              <strong>{term(w, m.round)}</strong><span>{m.opponent}</span>
              <span className={m.result === "Lost" ? "lost" : ""}>{[term(w, m.result), clock(m.contest_seconds)].filter(Boolean).join(", ")}</span>
              <small>{m.video_key && storageReady ? w.savedClip : m.youtube_id ? "YouTube" : w.noVideo}</small>
            </Link></li>
          ))}</ul>
        </section>
      ))}
    </>
  );
}
