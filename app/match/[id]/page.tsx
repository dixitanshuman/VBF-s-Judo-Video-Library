import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { medal, sql, type Match } from "@/lib/db";
import { words } from "@/lib/prefs";
import { storageReady } from "@/lib/r2";
import { fill, term } from "@/lib/text";
import { Theatre } from "./player";

export default async function MatchPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const w = await words();
  const { id } = await params;
  if (!/^\d{1,9}$/.test(id)) notFound();
  const [m] = await sql<Match[]>`
    select m.*, e.name as event, a.name as athlete, a.state
    from matches m join events e on e.id = m.event_id join athletes a on a.id = m.athlete_id where m.id = ${id}`;
  if (!m) notFound();
  // The same order as on the athlete's shelves.
  const all = await sql<Match[]>`select m.id, m.round, m.opponent, m.result, m.weight_class from matches m join events e on e.id = m.event_id
    where m.athlete_id = ${m.athlete_id} order by e.year desc, e.name, m.contest_no nulls last, m.youtube_start, m.id`;
  const at = all.findIndex((o) => o.id === m.id);
  const clip = Boolean(m.video_key && storageReady);
  const title = (
    <>
      <p className="up"><Link href={`/athlete/${m.athlete_id}`}>{fill(w.allFor, { name: m.athlete })}</Link></p>
      <h1>{fill(w.versus, { a: m.athlete, b: m.opponent })}</h1>
      <p className="muted">{term(w, m.round)}, {m.weight_class} {w.kg} {m.result && <b className={`result ${m.result === "Won" ? "won" : "lost"}`}>{term(w, m.result)}</b>}</p>
    </>
  );
  // Beside a wide screen each of these is a record. Otherwise they are two plain buttons below the remote.
  const turn = (o: Match | undefined, label: string, rel: "prev" | "next") => o
    ? <Link href={`/match/${o.id}`} rel={rel}>
        <b>{label}</b><span className="line">{term(w, o.round)}, {o.opponent}</span>
        <span className="single" data-medal={medal(o)} aria-hidden="true">
          <span className="disc"><i>{o.weight_class}</i></span>
          <span className="front">{o.result && <b className={`result ${o.result === "Won" ? "won" : "lost"}`}>{term(w, o.result)}</b>}<strong>{term(w, o.round)}</strong><span>{o.opponent}</span></span>
        </span>
      </Link>
    : <span className="end" />;
  const pager = all.length > 1 && <div className="pager" role="group" aria-label={w.matches}>{turn(all[at - 1], w.previousMatch, "prev")}{turn(all[at + 1], w.nextMatch, "next")}</div>;
  return clip || m.youtube_id
    ? <Theatre key={m.id} id={m.id} clip={clip} youtube={m.youtube_id ? { id: m.youtube_id, start: m.youtube_start ?? 0, end: m.youtube_end } : null} pager={pager}>{title}</Theatre>
    : <>{title}<p>{w.noVideoYet}</p>{pager}</>;
}
