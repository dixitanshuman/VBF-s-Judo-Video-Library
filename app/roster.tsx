"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { flushSync } from "react-dom";
import { count as number, fill, term } from "@/lib/text";
import { useWords } from "./words-context";

export type Judoka = {
  id: number; name: string; state: string; gender: "Female" | "Male"; level: string; weight: string; photo: string | null;
  matches: number; won: number; lost: number;
};
/** Several levels and weight classes can be picked together. An empty list means all of them. */
type Picked = { gender: string; level: string[]; weight: string[]; name: string };
const NOTHING: Picked = { gender: "", level: [], weight: [], name: "" };
const LEVELS = ["Sub-Junior", "Cadet", "Junior", "Senior"];
const GENDERS = [["", "all"], ["Female", "women"], ["Male", "men"]] as const;
const heaviest = (w: string) => Math.abs(Number(w)) + (w.startsWith("+") ? 0.5 : 0);
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
/** On a phone the moving tiles would fly over the filter panel and the menu, so they change without moving. */
const phone = () => matchMedia("(max-width: 640px)").matches;

/** Leans a tile towards the pointer and moves the shine on its glass there. */
function lean(e: PointerEvent<HTMLElement>) {
  if (e.pointerType !== "mouse" || calm()) return;
  const box = e.currentTarget.getBoundingClientRect();
  const [x, y] = [(e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height];
  const tile = e.currentTarget.firstElementChild as HTMLElement;
  tile.style.setProperty("--ry", `${(x - 0.5) * 44}deg`);
  tile.style.setProperty("--rx", `${(0.5 - y) * 26}deg`);
  tile.style.setProperty("--dx", `${(0.5 - x) * 26}px`);
  tile.style.setProperty("--mx", `${x * 100}%`);
  tile.style.setProperty("--my", `${y * 100}%`);
}
function settle(e: PointerEvent<HTMLElement>) {
  (e.currentTarget.firstElementChild as HTMLElement).removeAttribute("style");
}

export function Roster({ judoka }: { judoka: Judoka[] }) {
  const w = useWords();
  const query = useSearchParams();
  const classes = (gender: string) => [...new Set(judoka.filter((j) => !gender || j.gender === gender).map((j) => j.weight))]
    .sort((a, b) => heaviest(a) - heaviest(b));
  const [picked, setPicked] = useState<Picked>(() => {
    const read = (key: keyof Picked) => query.get(key) ?? "";
    const list = (key: "level" | "weight", known: string[]) => known.filter((v) => read(key).split(",").includes(v));
    const gender = read("gender");
    return { gender, level: list("level", LEVELS), weight: list("weight", classes(gender)), name: read("name") };
  });

  // The choice is kept in the address, so going back from an athlete returns to the same tiles.
  function pick(change: Partial<Picked>) {
    const next = { ...picked, ...change };
    next.weight = classes(next.gender).filter((kg) => next.weight.includes(kg));
    // Picking every one of them is the same as "All".
    if (next.weight.length === classes(next.gender).length) next.weight = [];
    if (next.level.length === LEVELS.length) next.level = [];
    // Tiles slide to their new places, except while typing a name, where it would get in the way.
    if (document.startViewTransition && change.name === undefined && !calm() && !phone()) document.startViewTransition(() => flushSync(() => setPicked(next)));
    else setPicked(next);
    const address = new URLSearchParams(Object.entries(next).map(([k, v]) => [k, String(v)]).filter(([, v]) => v)).toString();
    history.replaceState(null, "", address ? `/?${address}` : "/");
  }

  /** Adds the choice, or takes it away if it was already picked. */
  const toggle = (key: "level" | "weight", value: string) =>
    pick({ [key]: picked[key].includes(value) ? picked[key].filter((v) => v !== value) : [...picked[key], value] });

  // On a phone the filters are a panel that slides up from the bottom. On wider screens they are always in the page.
  const [open, setOpen] = useState(false);
  const mat = useRef<HTMLDivElement>(null), opener = useRef<HTMLButtonElement>(null), sheet = useRef<HTMLDivElement>(null);
  function openFilters() {
    flushSync(() => setOpen(true));
    sheet.current?.focus();
  }
  function closeFilters() {
    flushSync(() => setOpen(false));
    opener.current?.focus({ preventScroll: true });
    // A shorter list could leave the page scrolled past its end, so go back to the first tile.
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

  const search = picked.name.trim().toLowerCase();
  const fits = (j: Judoka, skip?: keyof Picked) =>
    (!picked.gender || j.gender === picked.gender) &&
    (skip === "level" || !picked.level.length || picked.level.includes(j.level)) &&
    (skip === "weight" || !picked.weight.length || picked.weight.includes(j.weight)) &&
    j.name.toLowerCase().includes(search);
  const shown = judoka.filter((j) => fits(j));
  const count = (key: "level" | "weight", value: string) => judoka.filter((j) => fits(j, key) && (!value || j[key] === value)).length;
  const weights = classes(picked.gender).map((kg) => ({ kg, n: count("weight", kg) }));
  const chosen = (picked.gender ? 1 : 0) + picked.level.length + picked.weight.length;
  const most = Math.max(1, ...weights.map(({ n }) => n));

  return (
    <div className="mat" ref={mat}>
      {open && <div className="scrim" onClick={closeFilters} />}
      <div className="picker">
        <div className="sheet" ref={sheet} tabIndex={-1} data-open={open} onKeyDown={keys} {...(open && { role: "dialog", "aria-modal": true, "aria-label": w.filters })}>
          <div className="sheet-top"><strong>{w.filters}</strong><button type="button" onClick={closeFilters} aria-label={w.close}>✕</button></div>
          <fieldset className="sides"><legend>{w.gender}</legend><div>{GENDERS.map(([value, label]) => (
            <button key={value} type="button" aria-pressed={picked.gender === value} onClick={() => pick({ gender: value })}>{w[label]}</button>
          ))}</div></fieldset>
          <fieldset className="levels"><legend>{w.level} <small>{w.several}</small></legend><div>{["", ...LEVELS].map((l) => (
            <button key={l} type="button" data-level={l} aria-pressed={l ? picked.level.includes(l) : !picked.level.length} onClick={() => (l ? toggle("level", l) : pick({ level: [] }))}>
              {term(w, l) || w.all}<small aria-label={fill(w.nJudoka, { n: count("level", l) })}>{count("level", l)}</small>
            </button>
          ))}</div></fieldset>
          <fieldset className="weights"><legend>{w.weightKg} <small>{w.several}</small></legend><div>
            <button type="button" aria-pressed={!picked.weight.length} onClick={() => pick({ weight: [] })}><span>{w.all}</span></button>
            {weights.map(({ kg, n }) => (
              <button key={kg} type="button" data-empty={n === 0} aria-pressed={picked.weight.includes(kg)} style={{ "--share": n / most } as CSSProperties}
                onClick={() => toggle("weight", kg)}>
                <i /><small aria-label={fill(w.nJudoka, { n })}>{n}</small><span>{kg}</span>
              </button>
            ))}
          </div></fieldset>
          <div className="sheet-end">
            <button type="button" onClick={() => pick(NOTHING)} disabled={!chosen && !picked.name}>{w.clear}</button>
            <button type="button" className="main" onClick={closeFilters}>{fill(w.showN, { n: shown.length })}</button>
          </div>
        </div>
        <div className="find">
          <label><span>{w.name}</span><input id="judoka-name" type="search" enterKeyHint="search" autoComplete="off" placeholder={w.searchName} value={picked.name} onChange={(e) => pick({ name: e.target.value })} /></label>
          <button type="button" className="opener" ref={opener} onClick={openFilters} aria-expanded={open}>{w.filters}{chosen > 0 && <b>{chosen}</b>}</button>
          <p role="status"><span>{w.ofAll.split(/(\{\w+\})/).map((t) => (t === "{n}" ? <b key={t}>{shown.length}</b> : t === "{all}" ? judoka.length : t))}</span>
            {(chosen > 0 || picked.name) && <button type="button" className="link" onClick={() => pick(NOTHING)}>{w.clear}</button>}</p>
        </div>
      </div>
      {shown.length === 0 ? <p className="none">{w.noJudoka} <button type="button" className="link" onClick={() => pick(NOTHING)}>{w.everyone}</button></p> : (
        <ul className="tiles">{shown.map((j) => (
          <li key={j.id} data-level={j.level} style={{ viewTransitionName: `judoka-${j.id}` }} onPointerMove={lean} onPointerLeave={settle}>
            <Link href={`/athlete/${j.id}`} className={j.matches ? "tile" : "tile quiet"}>
              <div className="art"><strong>{j.weight}<small> {w.kg}</small></strong><span>{j.state}</span><Portrait id={j.id} photo={j.photo} /></div>
              <div className="plate">
                <p>{term(w, j.level)}</p>
                <h2>{j.name}</h2>
                <div className="record">
                  <div className="bar" aria-hidden="true">{Array.from({ length: j.won + j.lost }, (_, i) => <i key={i} className={i < j.won ? "win" : ""} />)}</div>
                  {j.matches === 0 ? w.noMatches : <><b>{number(w.nMatches, j.matches)}</b> <span>{number(w.nWon, j.won)}, {number(w.nLost, j.lost)}</span></>}
                </div>
              </div>
            </Link>
          </li>
        ))}</ul>
      )}
    </div>
  );
}

/** The athlete's photo, or the drawn figure for those without one. */
export function Portrait({ id, photo }: { id: number; photo: string | null }) {
  return photo ? <img className="figure photo" src={`/api/photo/${id}?v=${photo.slice(-21, -5)}`} width={480} height={480} alt="" loading="lazy" /> : <Figure />;
}

/** A judoka in a white judogi, with no face or skin, so it stands for anyone. It is used until an athlete has a photo. */
function Figure() {
  return (
    <svg className="figure" viewBox="0 0 200 200" aria-hidden="true">
      <path className="head-dark" d="M82 78H118V112L100 130 82 112Z" />
      <path className="head" d="M70 40 76 20 90 10H100V92H90L75 72Z" />
      <path className="head-dark" d="M100 10H110L124 20 130 40 125 72 110 92H100Z" />
      <path className="gi-mid" d="M80 96 40 112 16 142 4 200H196L184 142 160 112 120 96 100 130Z" />
      <path className="gi" d="M80 96 40 112 16 142 52 160 100 200 104 140Z" />
      <path className="gi-dark" d="M16 142 4 200H46L52 160ZM184 142 196 200H154L148 160Z" />
      <path className="gi" d="M80 96 70 100 118 186 130 176 100 130Z" />
      {/* Left lapel over right, as a judogi is always worn. */}
      <path className="gi" d="M120 96 130 100 82 186 70 176 100 130Z" />
      <path className="gi-dark" d="M120 96 130 100 82 186 78 183 124 99Z" />
      <path className="belt" d="M48 184H152V200H46Z" />
    </svg>
  );
}
