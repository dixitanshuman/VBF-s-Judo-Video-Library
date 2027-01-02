import { redirect } from "next/navigation";
import { endSession, requireUser } from "@/lib/auth";
import { prefs, words } from "@/lib/prefs";
import { Choices } from "./choices";
import { Install } from "./install";

async function signOut() {
  "use server";
  await endSession();
  redirect("/login");
}

export default async function Settings() {
  const user = await requireUser();
  const w = await words();
  return (
    <>
      <h1>{w.settings}</h1>
      <p className="muted">{w.settingsLead}</p>
      <Choices now={await prefs()} />
      <Install />
      <form action={signOut} className="account"><p><b>{user.name}</b><br />{user.email}</p><button>{w.signOut}</button></form>
    </>
  );
}
