import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { clock, sql, type Match } from "@/lib/db";
import { storageReady } from "@/lib/r2";
import { Portrait } from "../../roster";

export default async function Athlete({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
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
      <p><Link href="/">All judoka</Link></p>
      <div className="athlete" data-level={a.level}>
        <Portrait id={a.id} photo={a.photo_key} />
        <div><h1>{a.name}</h1><p className="muted">{[a.weight_class && `${a.weight_class} kg`, a.level, a.state].filter(Boolean).join(", ")}</p></div>
      </div>
      {matches.length === 0 && <p>No matches have been added for {a.name} yet.</p>}
      {events.map((event) => (
        <section key={event}>
          <h2>{event}</h2>
          <ul className="bouts">{matches.filter((m) => m.event === event).map((m) => (
            <li key={m.id}><Link href={`/match/${m.id}`}>
              <strong>{m.round}</strong><span>{m.opponent}</span>
              <span className={m.result === "Lost" ? "lost" : ""}>{[m.result, clock(m.contest_seconds)].filter(Boolean).join(", ")}</span>
              <small>{m.video_key && storageReady ? "Saved clip" : m.youtube_id ? "YouTube" : "No video yet"}</small>
            </Link></li>
          ))}</ul>
        </section>
      ))}
    </>
  );
}
