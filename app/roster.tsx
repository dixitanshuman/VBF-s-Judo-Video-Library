"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

export type Judoka = {
  id: number; name: string; state: string; gender: "Female" | "Male"; level: string; weight: string;
  matches: number; won: number; lost: number;
};
type Picked = { level: string; weight: string; name: string };
const LEVELS = ["Sub-Junior", "Cadet", "Junior", "Senior"];
const GROUPS = [["Women", "Female"], ["Men", "Male"]] as const;
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function Roster({ judoka }: { judoka: Judoka[] }) {
  const query = useSearchParams();
  const [picked, setPicked] = useState<Picked>({ level: query.get("level") ?? "", weight: query.get("weight") ?? "", name: query.get("name") ?? "" });
  // The choice is kept in the address, so going back from an athlete returns to the same tiles.
  function pick(change: Partial<Picked>) {
    const next = { ...picked, ...change };
    setPicked(next);
    const query = new URLSearchParams(Object.entries(next).filter(([, v]) => v)).toString();
    history.replaceState(null, "", query ? `/?${query}` : "/");
  }
  // Weight classes are per gender, so -60 kg men and a future -60 kg women's class would stay apart.
  const weightKey = (j: Judoka) => `${j.gender === "Female" ? "W" : "M"}${j.weight}`;
  const search = picked.name.trim().toLowerCase();
  const fits = (j: Judoka, skip?: keyof Picked) =>
    (skip === "level" || !picked.level || j.level === picked.level) &&
    (skip === "weight" || !picked.weight || weightKey(j) === picked.weight) &&
    j.name.toLowerCase().includes(search);
  const shown = judoka.filter((j) => fits(j));
  const count = (key: "level" | "weight", value: string) =>
    judoka.filter((j) => fits(j, key) && (key === "level" ? j.level : weightKey(j)) === value).length;
  const heaviest = (w: string) => Math.abs(Number(w)) + (w.startsWith("+") ? 0.5 : 0);
  const chip = (key: "level" | "weight", value: string, label: string) => (
    <button key={value} type="button" className="chip" aria-pressed={picked[key] === value}
      onClick={() => pick({ [key]: picked[key] === value ? "" : value })}>
      {label}<small aria-label={plural(count(key, value), "judoka", "judoka")}>{count(key, value)}</small>
    </button>
  );

  return (
    <div className="mat">
      <div className="picker">
        <div role="group" aria-label="Level"><strong>Level</strong>{LEVELS.map((l) => chip("level", l, l))}</div>
        {GROUPS.map(([label, gender]) => (
          <div key={gender} role="group" aria-label={`${label}'s weight`}><strong>{label}, kg</strong>
            {[...new Set(judoka.filter((j) => j.gender === gender).map((j) => j.weight))].sort((a, b) => heaviest(a) - heaviest(b))
              .map((w) => chip("weight", `${gender === "Female" ? "W" : "M"}${w}`, w))}
          </div>
        ))}
        <label><strong>Name</strong><input id="judoka-name" type="search" value={picked.name} onChange={(e) => pick({ name: e.target.value })} /></label>
        <p role="status">{shown.length} of {judoka.length} judoka
          {(picked.level || picked.weight || picked.name) && <button type="button" className="link" onClick={() => pick({ level: "", weight: "", name: "" })}>Clear filters</button>}</p>
      </div>
      {shown.length === 0 ? <p className="none">No judoka fit these filters.</p> : (
        <ul className="tiles">{shown.map((j) => (
          <li key={j.id}><Link href={`/athlete/${j.id}`} className={j.matches ? "tile" : "tile quiet"}>
            <Judogi code={j.state} />
            <h2>{j.name}</h2>
            <p>{j.weight} kg, {j.level}</p>
            <p className="record">{j.matches === 0 ? "No matches yet" : <><b>{plural(j.matches, "match", "matches")}</b> {j.won} won, {j.lost} lost</>}</p>
          </Link></li>
        ))}</ul>
      )}
    </div>
  );
}

/** The back of a judogi with the state on its patch. It stands where the athlete's photo will go. */
export function Judogi({ code }: { code: string }) {
  return (
    <svg className="judogi" viewBox="0 0 240 168" aria-hidden="true">
      <path className="cloth" d="M92 20 48 36Q27 45 20 70L2 168H238L220 70Q213 45 192 36L148 20Q120 34 92 20Z" />
      <path className="shade" d="M20 70 2 168H46L54 92ZM220 70 238 168H194L186 92Z" />
      <path className="collar" d="M92 20Q120 34 148 20L154 27Q120 46 86 27Z" />
      <path className="seam" d="M54 92 46 168M186 92 194 168M48 36Q58 60 54 92M192 36Q182 60 186 92M120 40V64" />
      <rect className="patch" x="70" y="64" width="100" height="78" rx="2" />
      <rect className="stitch" x="74" y="68" width="92" height="70" rx="1" />
      <text x="120" y="117" textAnchor="middle">{code}</text>
    </svg>
  );
}
