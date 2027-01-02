"use client";
import { useEffect, useRef, type CSSProperties, type PointerEvent } from "react";

/** One turn takes 1.8 seconds, as on a real record player at 33⅓ turns a minute. */
const TURN = 1.8;

type Props = {
  playing: boolean; off: boolean; time: number; length: number; speed: number; label: string; hint: string;
  now: () => number; toggle: () => void;
  /** The record is held: show this moment. */
  drag: (t: number) => void;
  /** The record is let go at this moment. */
  drop: (t: number) => void;
};

/** The play button is a record. It turns with the match, and turning it by hand moves through the match, about 45 pictures in a full turn. */
export function Turntable({ playing, off, time, length, speed, label, hint, now, toggle, drag, drop }: Props) {
  const button = useRef<HTMLButtonElement>(null);
  const hand = useRef<{ angle: number; turned: number; at: number; holds: boolean } | null>(null);
  const skipClick = useRef(false);
  const turn = (t: number) => button.current?.style.setProperty("--turn", `${((t / TURN) % 1).toFixed(4)}turn`);

  useEffect(() => { if (!playing && !hand.current?.holds) turn(time); }, [playing, time]);
  useEffect(() => {
    if (!playing || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let next = 0, last = performance.now(), shown = now();
    const spin = (at: number) => {
      next = requestAnimationFrame(spin);
      shown += ((at - last) / 1000) * speed; last = at;
      // The player reports its time in steps, so the record runs by itself and is only put right when it is clearly off.
      if (Math.abs(now() - shown) > 0.4) shown = now();
      if (!hand.current?.holds) turn(shown);
    };
    next = requestAnimationFrame(spin);
    return () => cancelAnimationFrame(next);
  }, [playing, speed]);

  /** Where the finger is, as an angle around the middle. Close to the middle an angle means nothing. */
  const angle = (e: PointerEvent) => {
    const box = e.currentTarget.getBoundingClientRect(), x = e.clientX - box.left - box.width / 2, y = e.clientY - box.top - box.height / 2;
    return Math.hypot(x, y) < box.width * 0.1 ? null : Math.atan2(y, x) / (2 * Math.PI);
  };
  const down = (e: PointerEvent<HTMLButtonElement>) => {
    if (off || e.button) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    hand.current = { angle: angle(e) ?? NaN, turned: 0, at: now(), holds: false };
  };
  const move = (e: PointerEvent) => {
    const h = hand.current, a = angle(e);
    if (!h || a === null) return;
    const by = Number.isNaN(h.angle) ? 0 : a - h.angle - Math.round(a - h.angle);
    h.angle = a; h.turned += by;
    if (!h.holds) {
      // A tap always shakes a little. Only a real turn takes hold of the record.
      if (Math.abs(h.turned) < 0.02) return;
      h.holds = true; h.at = now();
    }
    h.at = Math.min(Math.max(0, h.at + by * TURN), length);
    turn(h.at); drag(h.at);
  };
  const up = () => {
    const h = hand.current;
    hand.current = null;
    if (!h?.holds) return;
    skipClick.current = true; setTimeout(() => { skipClick.current = false; });
    drop(h.at);
  };
  const begun = playing || time > 0.05;
  return (
    <div className="turntable" data-on={begun} style={{ "--played": length ? Math.min(1, time / length) : 0 } as CSSProperties}>
      <button type="button" className="platter" ref={button} disabled={off} aria-label={label} title={`${label}. ${hint}`}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onClick={() => { if (!skipClick.current) toggle(); }}>
        <i className="rim" /><i className="label" />
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d={playing ? "M7 5h3.500v14H7zM13.500 5H17v14h-3.500z" : "M8 5v14l11-7z"} /></svg>
      </button>
      <i className="tonearm" />
    </div>
  );
}
