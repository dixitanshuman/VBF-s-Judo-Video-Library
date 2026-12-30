import { requireUser } from "@/lib/auth";
import { prefs, words } from "@/lib/prefs";
import { Choices } from "./choices";

export default async function Settings() {
  await requireUser();
  const w = await words();
  return (
    <>
      <h1>{w.settings}</h1>
      <p className="muted">{w.settingsLead}</p>
      <Choices now={await prefs()} />
    </>
  );
}
