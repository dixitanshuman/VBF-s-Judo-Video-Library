"use client";
import { useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { flushSync } from "react-dom";
import { useWords } from "./words-context";

type Props = {
  /** The list and its filters. Closing the panel scrolls back to its top if needed. */
  mat: RefObject<HTMLDivElement | null>;
  /** The groups of filter buttons. */
  children: ReactNode;
  /** How many filters are on, for the phone button. */
  chosen: number;
  clear: () => void;
  /** The text of the button that closes the panel, such as "Show 12 judoka". */
  done: string;
  search: { id: string; label: string; placeholder: string; value: string; change: (v: string) => void };
  /** "{n} of {all} ..." and its numbers. */
  tally: [text: string, n: number, all: number];
};

/** The filters of a page, with a search box. On a phone the filters are a panel that slides up from the bottom; on wider screens they are always in the page. */
export function Picker({ mat, children, chosen, clear, done, search, tally }: Props) {
  const w = useWords();
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLButtonElement>(null), sheet = useRef<HTMLDivElement>(null);
  function openFilters() {
    flushSync(() => setOpen(true));
    sheet.current?.focus();
  }
  function closeFilters() {
    flushSync(() => setOpen(false));
    opener.current?.focus({ preventScroll: true });
    // A shorter list could leave the page scrolled past its end, so go back to its start.
    if (mat.current && mat.current.getBoundingClientRect().top < 0) mat.current.scrollIntoView();
  }
  /** Keeps the Tab key inside the open panel, and closes it on Escape. */
  function keys(e: KeyboardEvent<HTMLDivElement>) {
    if (!open) return;
    if (e.key === "Escape") closeFilters();
    if (e.key !== "Tab") return;
    const all = [...e.currentTarget.querySelectorAll("button")].filter((b) => b.offsetParent);
    const [first, last] = [all[0], all[all.length - 1]];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === sheet.current)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
  const any = chosen > 0 || search.value !== "";
  const [text, n, all] = tally;
  return (
    <>
      {open && <div className="scrim" onClick={closeFilters} />}
      <div className="picker">
        <div className="sheet" ref={sheet} tabIndex={-1} data-open={open} onKeyDown={keys} {...(open && { role: "dialog", "aria-modal": true, "aria-label": w.filters })}>
          <div className="sheet-top"><strong>{w.filters}</strong><button type="button" onClick={closeFilters} aria-label={w.close}>✕</button></div>
          {children}
          <div className="sheet-end">
            <button type="button" onClick={clear} disabled={!any}>{w.clear}</button>
            <button type="button" className="main" onClick={closeFilters}>{done}</button>
          </div>
        </div>
        <div className="find">
          <label><span>{search.label}</span><input id={search.id} type="search" enterKeyHint="search" autoComplete="off" placeholder={search.placeholder} value={search.value} onChange={(e) => search.change(e.target.value)} /></label>
          <button type="button" className="opener" ref={opener} onClick={openFilters} aria-expanded={open}>{w.filters}{chosen > 0 && <b>{chosen}</b>}</button>
          <p role="status"><span>{text.split(/(\{\w+\})/).map((t) => (t === "{n}" ? <b key={t}>{n}</b> : t === "{all}" ? all : t))}</span>
            {any && <button type="button" className="link" onClick={clear}>{w.clear}</button>}</p>
        </div>
      </div>
    </>
  );
}
