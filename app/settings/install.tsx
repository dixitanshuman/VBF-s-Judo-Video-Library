"use client";
import { useEffect, useState } from "react";
import { useWords } from "../words-context";

type Offer = Event & { prompt(): Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
type Installable = Window & { installOffer?: Offer | null };

/** Puts the library on the home screen as an app. It shows nothing where that isn't possible, such as on an iPhone or inside the app itself. */
export function Install() {
  const w = useWords();
  const [state, setState] = useState<"" | "offer" | "menu" | "done">("");
  useEffect(() => {
    if (matchMedia("(display-mode: standalone)").matches) return;
    const look = () => setState((was) => was === "done" ? was : (window as Installable).installOffer ? "offer" : /Android/i.test(navigator.userAgent) ? "menu" : "");
    const done = () => { (window as Installable).installOffer = null; setState("done"); };
    look();
    addEventListener("installoffer", look); addEventListener("appinstalled", done);
    return () => { removeEventListener("installoffer", look); removeEventListener("appinstalled", done); };
  }, []);
  async function install() {
    const win = window as Installable, offer = win.installOffer;
    if (!offer) return;
    // An offer works once. After a "no" the browser's own menu is still there.
    win.installOffer = null;
    await offer.prompt();
    setState((await offer.userChoice).outcome === "accepted" ? "done" : "menu");
  }
  if (!state) return null;
  return (
    <section className="account install">
      <img src="/app/icon-192.png" width={64} height={64} alt="" />
      <p role="status"><b>{w.app}</b><br />{state === "done" ? w.appDone : state === "menu" ? w.appMenu : w.appLead}</p>
      {state === "offer" && <button type="button" className="main" onClick={install}>{w.install}</button>}
    </section>
  );
}
