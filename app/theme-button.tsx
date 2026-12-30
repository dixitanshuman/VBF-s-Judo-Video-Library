"use client";
import { savePref } from "./settings/save";
import { useWords } from "./words-context";

const SPOKES = [0, 60, 120, 180, 240, 300];

/** One reel: the wound tape, which grows and shrinks, and a hub that spins. */
function Reel({ x, side }: { x: number; side: "left" | "right" }) {
  return (
    <g transform={`translate(${x} 19)`}>
      <g className={`pack ${side}`}><circle r="15" />{[13, 11, 9].map((r) => <circle key={r} r={r} className="groove" />)}<path d="M0 0-3.500-14.600A15 15 0 0 1 3.500-14.600ZM0 0-3.500 14.600A15 15 0 0 0 3.500 14.600Z" className="shine" /></g>
      <g className="hub"><circle r="6" />{SPOKES.map((a) => <path key={a} d="M0-2V-4.300" transform={`rotate(${a})`} />)}</g>
    </g>
  );
}

/**
 * The light and dark switch, drawn as a tape deck. In the light theme the tape is on the left reel.
 * Changing to dark plays it across to the right reel, and changing back rewinds it. The CSS drives all of it from one number, --tape.
 * The name of the other theme appears when it is pointed at.
 */
export function ThemeButton() {
  const w = useWords();
  function change() {
    const root = document.documentElement;
    const now = root.dataset.theme ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    const next = now === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    savePref("mode", next).catch(() => {});
  }
  return (
    <button type="button" className="theme" onClick={change}>
      <svg viewBox="0 0 84 40" width="80" height="38" aria-hidden="true">
        <rect x="1" y="1" width="82" height="38" rx="19" className="deck" />
        <path d="M42 34H22.700" className="tape left" /><path d="M42 34H61.300" className="tape right" />
        <Reel x={21} side="left" /><Reel x={63} side="right" />
        <circle cx="21" cy="19" r="16.500" className="ring" />
        <rect x="37.500" y="30.500" width="9" height="7" rx="1.500" className="tape-head" />
      </svg>
      <span className="on-light">{w.darkTheme}</span>
      <span className="on-dark">{w.lightTheme}</span>
    </button>
  );
}
