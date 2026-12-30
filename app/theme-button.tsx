"use client";
import { savePref } from "./settings/save";
import { useWords } from "./words-context";

/** A judogi that changes between the two contest colours: white for the light theme, blue for the dark one. */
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
      <svg viewBox="0 0 48 44" width="34" height="31" aria-hidden="true">
        <path className="gi" d="M17 3 6 8 1 24l8 3 3-7v21h24V20l3 7 8-3-5-16-11-5-7 5z" />
        <path className="line" d="M17 3l14 22M31 3 24 14M12 20l1-6M36 20l-1-6" />
        <path className="belt" d="M12 27h24v4.500H12zM22 29l-4 10 3 1 3-8 3 8 3-1-4-10z" />
      </svg>
      <span className="on-light">{w.blueJudogi}<small>{w.darkTheme}</small></span>
      <span className="on-dark">{w.whiteJudogi}<small>{w.lightTheme}</small></span>
    </button>
  );
}
