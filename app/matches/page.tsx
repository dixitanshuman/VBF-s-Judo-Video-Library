import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { clock, sql, type Match } from "@/lib/db";
import { words } from "@/lib/prefs";
import { storageReady } from "@/lib/r2";
import { count as number, fill, term } from "@/lib/text";
import { Filters } from "./filters";

type Query = Record<string, string | string[] | undefined>;

export default async function Library({ searchParams }: { searchParams: Promise<Query> }) {
  await requireUser();
  const w = await words();
  const query = await searchParams;
  const get = (k: string) => (typeof query[k] === "string" && query[k]) || "";
  const all = await sql<Match[]>`
    select m.*, m.video_bytes::float8 as video_bytes, e.name as event, a.name as athlete, a.state
    from matches m join events e on e.id = m.event_id join athletes a on a.id = m.athlete_id
    order by e.year desc, e.name, a.name, abs(m.weight_class::int), m.contest_no nulls last, m.id`;

  const name = (m: Match) => (m.state ? `${m.athlete} (${m.state})` : m.athlete);
  // Each filter has its address name, its label, and the value it reads. Values stay in English in the address; "say" translates them.
  const say = (v: string) => (v === "Not recorded" ? w.notRecorded : term(w, v).replace(/ kg$/, ` ${w.kg}`));
  const filters: [string, string, (m: Match) => string][] = [
    ["athlete", w.athlete, name],
    ["event", w.event, (m) => m.event],
    ["weight", w.weight, (m) => `${m.weight_class} kg`],
    ["round", w.round, (m) => m.round],
    ["result", w.result, (m) => m.result ?? "Not recorded"],
  ];
  const search = get("opponent").trim().toLowerCase();
  const shown = all.filter((m) => m.opponent.toLowerCase().includes(search) && filters.every(([k, , f]) => !get(k) || f(m) === get(k)));
  const count = (r: string) => shown.filter((m) => m.result === r).length;

  return (
    <>
      <h1>{w.matches}</h1>
      <p className="muted">{number(w.nMatches, shown.length)}: {number(w.nWon, count("Won"))}, {number(w.nLost, count("Lost"))}</p>
      <Filters key={JSON.stringify(query)}>
        {filters.map(([key, label, f]) => (
          <label key={key}>{label}
            <select name={key} defaultValue={get(key)}>
              <option value="">{w.all}</option>
              {[...new Set(all.map(f))].map((v) => <option key={v} value={v}>{say(v)}</option>)}
            </select>
          </label>
        ))}
        <label>{w.opponent}<input name="opponent" type="search" defaultValue={get("opponent")} placeholder={w.nameOrState} /></label>
      </Filters>
      {shown.length === 0 ? <p>{w.noMatchFits} <Link href="/matches">{w.clear}</Link></p> : (
        <div className="table rows"><table>
          <thead><tr>{[w.athlete, w.weight, w.round, w.opponent, w.result, w.time, w.video].map((t) => <th key={t}>{t}</th>)}</tr></thead>
          <tbody>{shown.map((m) => (
            <tr key={m.id}>
              <td><Link href={`/match/${m.id}`} aria-label={`${fill(w.versus, { a: name(m), b: m.opponent })}, ${term(w, m.round)}`}>{name(m)}</Link></td>
              <td>{m.weight_class} {w.kg}</td><td>{term(w, m.round)}</td><td>{m.opponent}</td>
              <td className={m.result === "Lost" ? "lost" : ""}>{term(w, m.result)}</td>
              <td className="num">{clock(m.contest_seconds)}</td>
              <td className="muted">{m.video_key && storageReady ? <a href={`/api/play/${m.id}?download=1`} aria-label={`${w.download}: ${name(m)}, ${term(w, m.round)}`}>{w.download}</a> : m.video_key ? w.savedClip : m.youtube_id ? "YouTube" : w.noVideo}</td>
            </tr>
          ))}</tbody>
        </table></div>
      )}
    </>
  );
}
