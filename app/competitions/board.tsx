"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useRef, useState, type CSSProperties } from "react";
import { count as number, fill, term } from "@/lib/text";
import { columns } from "../athlete/[id]/shelf";
import { Picker } from "../picker";
import { heaviest, Portrait } from "../roster";
import { useWords } from "../words-context";

export type Competition = { slug: string; name: string; year: number };
export type Bout = {
  id: number; competition: string; athleteId: number; athlete: string; state: string; gender: string; level: string; photo: string | null;
  weight: string; round: string; opponent: string; result: string; time: string; medal: string;
};
/** One competition at a time, or all of them when none is picked. Several weight classes can be picked together. */
type Picked = { event: string; gender: string; result: string; weight: string[]; name: string };
const NOTHING = { gender: "", result: "", weight: [], name: "" };
const GENDERS = [["", "all"], ["Female", "women"], ["Male", "men"]] as const;
const RESULTS = [["", "all"], ["Won", "Won"], ["Lost", "Lost"]] as const;
const MEDALS = ["gold", "silver", "bronze"] as const;

/** Every competition is a ticket. Below them, each athlete's way through the competition, bout by bout. */
export function Board({ competitions, bouts }: { competitions: Competition[]; bouts: Bout[] }) {
  const w = useWords();
  const query = useSearchParams();
  const mat = useRef<HTMLDivElement>(null);
  const classes = (p: Pick<Picked, "event" | "gender">) => [...new Set(bouts.filter((b) => (!p.event || b.competition === p.event) && (!p.gender || b.gender === p.gender)).map((b) => b.weight))]
    .sort((a, b) => heaviest(a) - heaviest(b));
  /** Drops weight classes that nobody has in the picked competitions. */
  const tidy = (p: Picked) => ({ ...p, weight: classes(p).filter((kg) => p.weight.includes(kg)) });
  const [picked, setPicked] = useState<Picked>(() => {
    const read = (key: keyof Picked) => query.get(key) ?? "";
    return tidy({ event: competitions.find((c) => c.slug === read("event"))?.slug ?? "", gender: read("gender"), result: read("result"), weight: read("weight").split(","), name: read("name") });
  });

  // The choice is kept in the address, so going back from a match returns to the same list.
  function pick(change: Partial<Picked>) {
    const next = tidy({ ...picked, ...change });
    setPicked(next);
    const address = new URLSearchParams(Object.entries(next).map(([k, v]) => [k, String(v)]).filter(([, v]) => v)).toString();
    history.replaceState(null, "", address ? `/competitions?${address}` : "/competitions");
  }
  const toggleWeight = (kg: string) => pick({ weight: picked.weight.includes(kg) ? picked.weight.filter((v) => v !== kg) : [...picked.weight, kg] });

  const search = picked.name.trim().toLowerCase();
  const inEvent = bouts.filter((b) => !picked.event || b.competition === picked.event);
  const fits = (b: Bout, skip?: "weight" | "result") =>
    (!picked.gender || b.gender === picked.gender) &&
    (skip === "result" || !picked.result || b.result === picked.result) &&
    (skip === "weight" || !picked.weight.length || picked.weight.includes(b.weight)) &&
    (b.athlete.toLowerCase().includes(search) || b.opponent.toLowerCase().includes(search));
  const shown = inEvent.filter((b) => fits(b));
  const weights = classes(picked).map((kg) => ({ kg, n: inEvent.filter((b) => fits(b, "weight") && b.weight === kg).length }));
  const most = Math.max(1, ...weights.map(({ n }) => n));
  const won = (of: Bout[], result: string) => of.filter((b) => b.result === result).length;

  return (
    <>
      <div className="tickets" role="group" aria-label={w.competitions}>{competitions.map((c) => {
        const all = bouts.filter((b) => b.competition === c.slug);
        return (
          <button key={c.slug} type="button" className="ticket" aria-pressed={picked.event === c.slug} onClick={() => pick({ event: picked.event === c.slug ? "" : c.slug })}>
            <span className="body">
              <small>{fill(w.nJudoka, { n: new Set(all.map((b) => b.athleteId)).size })} · {number(w.nMatches, all.length)}</small>
              {/* The year is on the stub, so the name leaves it out. */}
              <strong>{term(w, c.name).replace(` ${c.year}`, "")}</strong>
              <span className="medals">
                {MEDALS.map((m) => <span key={m} data-medal={m}><i aria-hidden="true" /><span className="unseen">{w[m]}: </span>{all.filter((b) => b.medal === m).length}</span>)}
                <span>{number(w.nWon, won(all, "Won"))}, {number(w.nLost, won(all, "Lost"))}</span>
              </span>
            </span>
            <span className="stub"><b>{c.year}</b></span>
          </button>
        );
      })}</div>
      <div className="mat" ref={mat}>
        <Picker mat={mat} chosen={(picked.gender ? 1 : 0) + (picked.result ? 1 : 0) + picked.weight.length} clear={() => pick(NOTHING)} done={fill(w.showMatches, { n: shown.length })}
          tally={[w.matchesOfAll, shown.length, inEvent.length]} search={{ id: "match-name", label: w.name, placeholder: w.athleteOrOpponent, value: picked.name, change: (name) => pick({ name }) }}>
          <fieldset className="sides"><legend>{w.gender}</legend><div>{GENDERS.map(([value, label]) => (
            <button key={value} type="button" aria-pressed={picked.gender === value} onClick={() => pick({ gender: value })}>{w[label]}</button>
          ))}</div></fieldset>
          <fieldset className="sides"><legend>{w.result}</legend><div>{RESULTS.map(([value, label]) => {
            const n = inEvent.filter((b) => fits(b, "result") && (!value || b.result === value)).length;
            return <button key={value} type="button" aria-pressed={picked.result === value} onClick={() => pick({ result: value })}>{w[label]}<small aria-label={number(w.nMatches, n)}>{n}</small></button>;
          })}</div></fieldset>
          <fieldset className="weights"><legend>{w.weightKg} <small>{w.several}</small></legend><div>
            <button type="button" aria-pressed={!picked.weight.length} onClick={() => pick({ weight: [] })}><span>{w.all}</span></button>
            {weights.map(({ kg, n }) => (
              <button key={kg} type="button" data-empty={n === 0} aria-pressed={picked.weight.includes(kg)} style={{ "--share": n / most } as CSSProperties} onClick={() => toggleWeight(kg)}>
                <i /><small aria-label={number(w.nMatches, n)}>{n}</small><span>{kg}</span>
              </button>
            ))}
          </div></fieldset>
        </Picker>
        {shown.length === 0 && <p className="none">{w.noMatchFits} <button type="button" className="link" onClick={() => pick(NOTHING)}>{w.clear}</button></p>}
        {competitions.map((c) => {
          const here = shown.filter((b) => b.competition === c.slug);
          const rank = (id: number) => { const i = MEDALS.findIndex((m) => bouts.some((b) => b.competition === c.slug && b.athleteId === id && b.medal === m)); return i < 0 ? 3 : i; };
          const athletes = [...new Set(here.map((b) => b.athleteId))].sort((a, b) => rank(a) - rank(b));
          return here.length > 0 && (
            <section key={c.slug} className="event" aria-labelledby={`event-${c.slug}`}>
              <h2 id={`event-${c.slug}`}>{term(w, c.name)}</h2>
              <ul className="lanes">{athletes.map((id) => {
                const own = here.filter((b) => b.athleteId === id), a = own[0], best = MEDALS[rank(id)];
                return (
                  <li key={id} data-level={a.level}>
                    <Link href={`/athlete/${id}`} className="who">
                      <span className="pic"><Portrait id={id} photo={a.photo} /></span>
                      <span><b>{a.athlete}</b><span>{[...new Set(own.map((b) => `${b.weight} ${w.kg}`)), term(w, a.level), a.state].filter(Boolean).join(", ")}</span>
                        {best && <span className="medals"><span data-medal={best}><i aria-hidden="true" />{w[best]}</span></span>}</span>
                    </Link>
                    {/* Every bout is a record in its sleeve, the same as on the athlete's own shelf. */}
                    <div className="rail"><ol className="way" style={{ "--n": own.length, "--cols": columns(own.length) } as CSSProperties}>{own.map((b) => (
                      <li key={b.id} data-medal={b.medal}><Link href={`/match/${b.id}`}>
                        <span className="disc" aria-hidden="true"><i>{b.weight}</i></span>
                        <span className="front">
                          <span className="end">{b.result && <b className={`result ${b.result === "Won" ? "won" : "lost"}`}>{term(w, b.result)}</b>}{b.time && <span className="clock"><span className="unseen">{w.time}: </span>{b.time}</span>}</span>
                          <strong>{term(w, b.round)}</strong><span>{b.opponent}</span>
                        </span>
                      </Link></li>
                    ))}</ol></div>
                  </li>
                );
              })}</ul>
            </section>
          );
        })}
      </div>
    </>
  );
}
