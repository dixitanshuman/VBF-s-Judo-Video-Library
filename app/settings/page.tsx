import { redirect } from "next/navigation";
import { currentUser, endSession, requireUser } from "@/lib/auth";
import { prefs, words } from "@/lib/prefs";
import { dropWidgetKey, newWidgetKey } from "@/lib/widget";
import { Choices } from "./choices";
import { Install } from "./install";
import { Widget } from "./widget";

async function signOut() {
  "use server";
  await dropWidgetKey();
  await endSession();
  redirect("/login");
}

async function connectWidget() {
  "use server";
  return newWidgetKey((await requireUser()).id);
}

export default async function Settings({ searchParams }: { searchParams: Promise<{ widget?: string }> }) {
  // The Android app opens this page with ?widget=1. Someone who still has to sign in comes back to it.
  const widget = (await searchParams).widget === "1";
  if (widget && !(await currentUser())) redirect("/login?widget=1");
  const user = await requireUser();
  const w = await words();
  return (
    <>
      <h1>{w.settings}</h1>
      <p className="muted">{w.settingsLead}</p>
      {widget && <Widget connect={connectWidget} />}
      <Choices now={await prefs()} />
      <Install />
      <form action={signOut} className="account"><p><b>{user.name}</b><br />{user.email}</p><button>{w.signOut}</button></form>
    </>
  );
}
