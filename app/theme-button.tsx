"use client";
import { savePref } from "./settings/save";
import { useWords } from "./words-context";

/** A small judogi: an outline in the light theme, filled in the dark one. The name of the other theme appears when it is pointed at. */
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
      <svg viewBox="0 0 48 44" width="26" height="24" aria-hidden="true">
        <path className="gi" d="M17 3 6 8 1 24l8 3 3-7v21h24V20l3 7 8-3-5-16-11-5-7 5z" />
        <path className="line" d="M17 3l14 22M31 3 24 14M12 27h24" />
      </svg>
      <span className="on-light">{w.darkTheme}</span>
      <span className="on-dark">{w.lightTheme}</span>
    </button>
  );
}
