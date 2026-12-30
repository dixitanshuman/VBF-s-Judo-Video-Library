"use client";
import { useOptimistic, useState, useTransition, type ReactNode } from "react";
import { MODES, PALETTES, type Prefs } from "@/lib/theme";
import { LANGUAGES, type Language } from "@/lib/text";
import { useWords } from "../words-context";
import { savePref } from "./save";

export function Choices({ now }: { now: Prefs }) {
  const w = useWords();
  const [, start] = useTransition();
  const [shown, show] = useOptimistic(now, (old, change: Partial<Prefs>) => ({ ...old, ...change }));
  const [failed, setFailed] = useState(false);

  function choose(key: keyof Prefs, value: string) {
    start(async () => {
      show({ [key]: value });
      try { await savePref(key, value); setFailed(false); } catch { setFailed(true); }
    });
  }
  const option = (key: keyof Prefs, value: string, label: ReactNode) => (
    <label key={value}><input type="radio" name={key} value={value} checked={shown[key] === value} onChange={() => choose(key, value)} />{label}</label>
  );
  return (
    <div className="choices">
      {failed && <p className="error" role="alert">{w.saveError}</p>}
      <fieldset><legend>{w.language}</legend><div>
        {(Object.keys(LANGUAGES) as Language[]).map((l) => option("language", l, <b lang={l}>{LANGUAGES[l]}</b>))}
      </div></fieldset>
      <fieldset><legend>{w.theme}</legend><div>
        {PALETTES.map((p) => option("palette", p, <><span className="preview" data-palette={p} aria-hidden="true"><i /><i /><i /></span><b>{w[p]}</b></>))}
      </div></fieldset>
      <fieldset><legend>{w.brightness}</legend><div>
        {MODES.map((m) => option("mode", m, <b>{w[m === "auto" ? "device" : m]}</b>))}
      </div></fieldset>
    </div>
  );
}
