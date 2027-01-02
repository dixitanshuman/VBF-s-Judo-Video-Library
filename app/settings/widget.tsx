"use client";
import { useState } from "react";
import { useWords } from "../words-context";

/** Hands the Android app a key for its widget. The address names the app, so no other app can receive the key. */
export function Widget({ connect }: { connect: () => Promise<string> }) {
  const w = useWords();
  const [state, setState] = useState<"" | "busy" | "failed">("");
  const [address, setAddress] = useState("");
  async function start() {
    setState("busy");
    try {
      const to = `intent://widget?key=${await connect()}#Intent;scheme=vbfjudo;package=org.vijayibharat.judolibrary;end`;
      setAddress(to); setState("");
      location.href = to;
    } catch { setState("failed"); }
  }
  return (
    <section className="account install">
      <img src="/app/icon-192.png" width={64} height={64} alt="" />
      <p role="status"><b>{w.widget}</b><br />{state === "failed" ? w.saveError : w.widgetLead}</p>
      {/* On a slow connection the browser may want a second tap before it opens an app. */}
      {address ? <a className="button main" href={address}>{w.widgetOpen}</a> : <button type="button" className="main" disabled={state === "busy"} onClick={start}>{state === "busy" ? w.wait : w.widgetConnect}</button>}
    </section>
  );
}
