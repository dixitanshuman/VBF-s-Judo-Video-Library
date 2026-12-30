import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { clock, sql, type Match } from "@/lib/db";
import { storageReady } from "@/lib/r2";
import { Filters } from "./filters";

type Query = Record<string, string | string[] | undefined>;

export default async function Library({ searchParams }: { searchParams: Promise<Query> }) {
  await requireUser();
  const query = await searchParams;
  const get = (k: string) => (typeof query[k] === "string" && query[k]) || "";
  const all = await sql<Match[]>`
    select m.*, m.video_bytes::float8 as video_bytes, e.name as event, a.name as athlete, a.state
    from matches m join events e on e.id = m.event_id join athletes a on a.id = m.athlete_id
    order by e.year desc, e.name, a.name, abs(m.weight_class::int), m.contest_no nulls last, m.id`;

  const name = (m: Match) => (m.state ? `${m.athlete} (${m.state})` : m.athlete);
  const filters: [string, string, (m: Match) => string][] = [
    ["athlete", "Athlete", name],
    ["event", "Event", (m) => m.event],
    ["weight", "Weight", (m) => `${m.weight_class} kg`],
    ["round", "Round", (m) => m.round],
    ["result", "Result", (m) => m.result ?? "Not recorded"],
  ];
  const search = get("opponent").trim().toLowerCase();
  const shown = all.filter((m) => m.opponent.toLowerCase().includes(search) && filters.every(([k, , f]) => !get(k) || f(m) === get(k)));
  const count = (r: string) => shown.filter((m) => m.result === r).length;

  return (
    <>
      <h1>Matches</h1>
      <p className="muted">{shown.length} {shown.length === 1 ? "match" : "matches"}: {count("Won")} won, {count("Lost")} lost</p>
      <Filters key={JSON.stringify(query)}>
        {filters.map(([key, label, f]) => (
          <label key={key}>{label}
            <select name={key} defaultValue={get(key)}>
              <option value="">All</option>
              {[...new Set(all.map(f))].map((v) => <option key={v}>{v}</option>)}
            </select>
          </label>
        ))}
        <label>Opponent<input name="opponent" type="search" defaultValue={get("opponent")} placeholder="Name or state" /></label>
      </Filters>
      {shown.length === 0 ? <p>No matches fit these filters. <Link href="/matches">Clear filters</Link></p> : (
        <div className="table"><table>
          <thead><tr><th>Athlete</th><th>Weight</th><th>Round</th><th>Opponent</th><th>Result</th><th>Contest time</th><th>Video</th></tr></thead>
          <tbody>{shown.map((m) => (
            <tr key={m.id}>
              <td><Link href={`/match/${m.id}`} aria-label={`${name(m)}, ${m.round} against ${m.opponent}`}>{name(m)}</Link></td>
              <td>{m.weight_class} kg</td><td>{m.round}</td><td>{m.opponent}</td>
              <td className={m.result === "Lost" ? "lost" : ""}>{m.result}</td>
              <td className="num">{clock(m.contest_seconds)}</td>
              <td className="muted">{m.video_key && storageReady ? <a href={`/api/play/${m.id}?download=1`} aria-label={`Download ${name(m)}, ${m.round}`}>Download</a> : m.video_key ? "Saved clip" : m.youtube_id ? "YouTube" : "No video yet"}</td>
            </tr>
          ))}</tbody>
        </table></div>
      )}
    </>
  );
}
