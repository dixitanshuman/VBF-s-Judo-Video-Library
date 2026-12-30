import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { clock, sql, type Match } from "@/lib/db";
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
  const others = await sql<Match[]>`select id, round, opponent, result from matches
    where athlete_id = ${m.athlete_id} and event_id = ${m.event_id} order by contest_no nulls last, id`;
  const youtube = m.youtube_id && `https://www.youtube.com/watch?v=${m.youtube_id}&t=${m.youtube_start ?? 0}s`;
  const facts: [string, string | number | null][] = [
    [w.event, term(w, m.event)], [w.time, clock(m.contest_seconds)],
    [w.contest, m.contest_no], [w.mat, m.mat], [w.note, m.note],
  ];
  const clip = Boolean(m.video_key && storageReady);
  const title = (
    <>
      <p className="up"><Link href={`/athlete/${m.athlete_id}`}>{fill(w.allFor, { name: m.athlete })}</Link></p>
      <h1>{fill(w.versus, { a: m.athlete, b: m.opponent })}</h1>
      <p className="muted">{term(w, m.round)}, {m.weight_class} {w.kg} {m.result && <b className={`result ${m.result === "Won" ? "won" : "lost"}`}>{term(w, m.result)}</b>}</p>
    </>
  );
  return (
    <>
      {clip || m.youtube_id
        ? <Theatre key={m.id} id={m.id} clip={clip} youtube={m.youtube_id ? { id: m.youtube_id, start: m.youtube_start ?? 0, end: m.youtube_end } : null}>{title}</Theatre>
        : <div className="programme">{title}<p>{w.noVideoYet}</p></div>}
      <div className="programme">
        <p className="row links">
          {clip && <a className="button" href={`/api/play/${m.id}?download=1`}>{w.downloadClip}</a>}
          {youtube && <a className="button plain" href={youtube} target="_blank" rel="noreferrer">{w.openYoutube}</a>}
        </p>
        <dl className="facts">{facts.filter(([, v]) => v !== null && v !== "").map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        <h2>{fill(w.atEvent, { name: m.athlete })}</h2>
        <ul className="others">{others.map((o) => (
          <li key={o.id}><Link href={`/match/${o.id}`} aria-current={o.id === m.id ? "true" : undefined}>
            <span><b>{term(w, o.round)}</b> {o.opponent}</span>
            {o.result && <b className={`result ${o.result === "Won" ? "won" : "lost"}`}>{term(w, o.result)}</b>}
          </Link></li>
        ))}</ul>
      </div>
    </>
  );
}
