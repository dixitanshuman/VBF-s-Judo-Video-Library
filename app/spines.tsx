"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useWords } from "./words-context";

export type Spine = { id: number; round: string; opponent: string; result: string; outcome: "won" | "lost" | ""; medal: string; weight: string; time: string };

/**
 * The bouts of one competition as records standing on a shelf, seen from the side. One of them is always open: first the last bout,
 * then whichever is pointed at, tapped or reached with the keyboard. A tap on the open one goes to the match.
 */
export function Spines({ bouts }: { bouts: Spine[] }) {
  const w = useWords();
  const [picked, setPicked] = useState<number | null>(null);
  const rail = useRef<HTMLDivElement>(null);
  const opens = useRef(false);
  const open = bouts.some((b) => b.id === picked) ? picked : bouts.at(-1)?.id;

  // Only a long run on a narrow phone is wider than the screen. The open record is then brought into view, without moving the page.
  useEffect(() => {
    const box = rail.current;
    if (!box || box.scrollWidth <= box.clientWidth + 1) return;
    const i = bouts.findIndex((b) => b.id === open);
    box.scrollTo({ left: bouts.length > 1 ? (i / (bouts.length - 1)) * (box.scrollWidth - box.clientWidth) : 0 });
  }, [open, bouts]);

  return (
    <div className="rail" ref={rail}><ol className="spines" style={{ "--rest": Math.max(1, bouts.length - 1) } as CSSProperties}>{bouts.map((b) => (
      <li key={b.id} className={open === b.id ? "out" : undefined} data-medal={b.medal}>
        <Link href={`/match/${b.id}`} onPointerEnter={(e) => { if (e.pointerType === "mouse") setPicked(b.id); }}
          // Noted before the focus arrives, because that opens the record too.
          onPointerDown={(e) => { opens.current = e.pointerType !== "mouse" && open !== b.id; }} onFocus={() => setPicked(b.id)}
          onClick={(e) => { if (e.detail && opens.current) { e.preventDefault(); setPicked(b.id); } opens.current = false; }}>
          <span className="disc" aria-hidden="true"><i>{b.weight}</i></span>
          <span className="cover">
            <span className="spine" aria-hidden="true">{b.result && <b className={`result ${b.outcome}`} />}<strong>{b.round}</strong></span>
            <span className="front">
              <span className="end">{b.result && <b className={`result ${b.outcome}`}>{b.result}</b>}{b.time && <span className="clock"><span className="unseen">{w.time}: </span>{b.time}</span>}</span>
              <strong>{b.round}</strong><span>{b.opponent}</span>
            </span>
          </span>
        </Link>
      </li>
    ))}</ol></div>
  );
}
