"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { useWords } from "../../words-context";

export type Bout = { id: number; round: string; opponent: string; result: string; won: boolean; medal: string; weight: string; facts: [string, string][] };

/** One competition: each bout is a record in its sleeve. Pointed at, it comes off the shelf, turns to its back cover and spins. */
export function Shelf({ bouts }: { bouts: Bout[] }) {
  const w = useWords();
  const [out, setOut] = useState<number | null>(null);
  const touch = useRef(false);
  return (
    <ul className="shelf">{bouts.map((b, i) => (
      <li key={b.id} className={out === b.id ? "out" : undefined} data-medal={b.medal} data-won={b.won} data-art={i % 5}>
        {/* A finger cannot hover, so the first tap takes the record out and the second opens the match. */}
        <Link href={`/match/${b.id}`} onPointerDown={(e) => { touch.current = e.pointerType !== "mouse"; }} onBlur={() => setOut(null)}
          onClick={(e) => { if (touch.current && out !== b.id) { e.preventDefault(); setOut(b.id); e.currentTarget.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" }); } }}>
          <span className="disc" aria-hidden="true"><i>{b.weight}</i></span>
          <span className="sleeve">
            <span className="front" aria-hidden="true"><small>{b.result}</small><strong>{b.round}</strong><span>{b.opponent}</span></span>
            <span className="back">
              <small>{b.round}</small><strong>{b.opponent}</strong>
              {b.facts.map(([name, value]) => <span key={name}><span>{name}</span> <b>{value}</b></span>)}
              <em>{w.openMatch}</em>
            </span>
          </span>
        </Link>
      </li>
    ))}</ul>
  );
}
