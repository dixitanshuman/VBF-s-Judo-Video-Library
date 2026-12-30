import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { clock, sql, type Match } from "@/lib/db";
import { words } from "@/lib/prefs";
import { storageReady } from "@/lib/r2";
import { fill, term } from "@/lib/text";
import { Player } from "./player";

export default async function MatchPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const w = await words();
  const { id } = await params;
  if (!/^\d{1,9}$/.test(id)) notFound();
  const [m] = await sql<Match[]>`
    select m.*, e.name as event, a.name as athlete, a.state
    from matches m join events e on e.id = m.event_id join athletes a on a.id = m.athlete_id where m.id = ${id}`;
  if (!m) notFound();
  const others = await sql<Match[]>`select id, round, opponent, result from matches
    where athlete_id = ${m.athlete_id} and event_id = ${m.event_id} order by contest_no nulls last, id`;
  const youtube = m.youtube_id && `https://www.youtube.com/watch?v=${m.youtube_id}&t=${m.youtube_start ?? 0}s`;
  const facts: [string, string | number | null][] = [
    [w.event, term(w, m.event)], [w.result, term(w, m.result)], [w.time, clock(m.contest_seconds)],
    [w.contest, m.contest_no], [w.mat, m.mat], [w.note, m.note],
  ];
  return (
    <>
      <p className="up"><Link href={`/athlete/${m.athlete_id}`}>{fill(w.allFor, { name: m.athlete })}</Link></p>
      <h1>{fill(w.versus, { a: m.athlete, b: m.opponent })}</h1>
      <p className="muted">{term(w, m.round)}, {m.weight_class} {w.kg}</p>
      {m.video_key && storageReady ? <Player id={m.id} /> : m.youtube_id ? (
        <iframe title={w.onYoutube} allow="fullscreen; encrypted-media; picture-in-picture" allowFullScreen
          src={`https://www.youtube-nocookie.com/embed/${m.youtube_id}?start=${m.youtube_start ?? 0}${m.youtube_end ? `&end=${m.youtube_end}` : ""}&rel=0`} />
      ) : <p>{w.noVideoYet}</p>}
      <p className="row links">
        {m.video_key && storageReady && <a className="button" href={`/api/play/${m.id}?download=1`}>{w.downloadClip}</a>}
        {youtube && <a className="button plain" href={youtube} target="_blank" rel="noreferrer">{w.openYoutube}</a>}
      </p>
      <dl>{facts.filter(([, v]) => v !== null && v !== "").map(([k, v]) => [<dt key={k}>{k}</dt>, <dd key={k + "v"}>{v}</dd>])}</dl>
      <h2>{fill(w.atEvent, { name: m.athlete })}</h2>
      <ul className="others">{others.map((o) => (
        <li key={o.id}><Link href={`/match/${o.id}`} aria-current={o.id === m.id ? "true" : undefined}>
          <span><b>{term(w, o.round)}</b> {o.opponent}</span>
          {o.result && <b className={`result ${o.result === "Won" ? "won" : "lost"}`}>{term(w, o.result)}</b>}
        </Link></li>
      ))}</ul>
    </>
  );
}
