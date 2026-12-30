import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { clock, sql, type Match } from "@/lib/db";
import { words } from "@/lib/prefs";
import { storageReady } from "@/lib/r2";
import { count, fill, term } from "@/lib/text";
import { Portrait } from "../../roster";
import { Shelf, type Bout } from "./shelf";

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
  const bout = (m: Match): Bout => ({
    id: m.id, round: term(w, m.round), opponent: m.opponent, result: term(w, m.result), won: m.result === "Won", weight: m.weight_class,
    // The sleeve takes the colour of the medal that the bout decided.
    medal: m.round === "Final" ? (m.result === "Won" ? "gold" : m.result === "Lost" ? "silver" : "") : m.round === "Bronze" && m.result === "Won" ? "bronze" : "",
    facts: ([[w.result, term(w, m.result)], [w.time, clock(m.contest_seconds)], [w.mat, m.mat], [w.video, m.video_key && storageReady ? w.savedClip : m.youtube_id ? "YouTube" : w.noVideo]] as [string, string | null][])
      .filter((f): f is [string, string] => !!f[1]),
  });
  const tally = (of: Match[]) => [count(w.nMatches, of.length), ...(["Won", "Lost"] as const).map((r) => count(r === "Won" ? w.nWon : w.nLost, of.filter((m) => m.result === r).length))].join(", ");
  return (
    <div className="career">
      <p><Link href="/">{w.allJudoka}</Link></p>
      <div className="athlete" data-level={a.level}>
        <span className="pic"><Portrait id={a.id} photo={a.photo_key} /></span>
        <div>
          <h1>{a.name}</h1>
          <p>{[a.weight_class && `${a.weight_class} ${w.kg}`, term(w, a.level), a.state].filter(Boolean).join(", ")}</p>
          {matches.length > 0 && <p className="muted">{tally(matches)}</p>}
        </div>
      </div>
      {matches.length === 0 && <div className="cabinet"><p className="empty">{fill(w.noneAdded, { name: a.name })}</p></div>}
      {events.map((event, i) => {
        const bouts = matches.filter((m) => m.event === event);
        return (
          <section key={event} aria-labelledby={`event-${i}`}>
            <div className="cabinet"><Shelf bouts={bouts.map(bout)} /></div>
            <h2 id={`event-${i}`} className="plaque">{term(w, event)}<small>{tally(bouts)}</small></h2>
          </section>
        );
      })}
    </div>
  );
}
