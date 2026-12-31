"use client";
import Link from "next/link";
import { useRef, useState, type CSSProperties } from "react";
import { useWords } from "../../words-context";

export type Bout = { id: number; round: string; opponent: string; result: string; outcome: "won" | "lost" | ""; medal: string; weight: string; time: string };

/**
 * One competition, on one shelf however many bouts it has: they stand closer together, and then overlap, as the shelf fills up.
 * Each bout is a record in its sleeve. Pointed at, it comes off the shelf, turns to its back cover and spins.
 */
export function Shelf({ bouts }: { bouts: Bout[] }) {
  const w = useWords();
  const [out, setOut] = useState<number | null>(null);
  const touch = useRef(false);
  return (
    <ul className="shelf" style={{ "--gaps": Math.max(1, bouts.length - 1) } as CSSProperties}>{bouts.map((b) => (
      <li key={b.id} className={out === b.id ? "out" : undefined} data-medal={b.medal}>
        {/* A finger cannot hover, so the first tap takes the record out and the second opens the match. */}
        <Link href={`/match/${b.id}`} onPointerDown={(e) => { touch.current = e.pointerType !== "mouse"; }} onBlur={() => setOut(null)}
          onClick={(e) => { if (touch.current && out !== b.id) { e.preventDefault(); setOut(b.id); e.currentTarget.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" }); } }}>
          <span className="disc" aria-hidden="true"><i>{b.weight}</i></span>
          <span className="sleeve">
            <span className="front" aria-hidden="true">{b.result && <b className={`result ${b.outcome}`}>{b.result}</b>}<strong>{b.round}</strong><span>{b.opponent}</span></span>
            <span className="back">
              <small>{b.round}</small><strong>{b.opponent}</strong>
              <span className="score">
                {b.result && <b className={`result ${b.outcome}`}>{b.result}</b>}
                {b.time && <span><span>{w.time}</span> <b>{b.time}</b></span>}
              </span>
              <em>{w.openMatch}</em>
            </span>
          </span>
        </Link>
      </li>
    ))}</ul>
  );
}
