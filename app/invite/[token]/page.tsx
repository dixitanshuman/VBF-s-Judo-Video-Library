import { redirect } from "next/navigation";
import { hashPassword, hashToken, startSession } from "@/lib/auth";
import { sql } from "@/lib/db";
import { words } from "@/lib/prefs";
import { ActionForm, type State } from "../../form";

async function accept(token: string, _: State, form: FormData): Promise<State> {
  "use server";
  const w = await words();
  const text = (k: string) => String(form.get(k) ?? "").trim().slice(0, 200);
  const password = String(form.get("password") ?? "");
  if (password.length < 10 || password.length > 200) return { error: w.short };
  const hash = await hashPassword(password);
  let id: number | null;
  try {
    id = await sql.begin(async (tx) => {
      const [invite] = await tx`delete from invites where token_hash = ${hashToken(token)} and expires_at > now() returning role, user_id`;
      if (!invite) return null;
      if (invite.user_id) {
        await tx`update users set password_hash = ${hash} where id = ${invite.user_id}`;
        await tx`delete from sessions where user_id = ${invite.user_id}`;
        await tx`delete from widget_keys where user_id = ${invite.user_id}`;
        return invite.user_id as number;
      }
      const [user] = await tx`insert into users (email, name, role, password_hash)
        values (${text("email").toLowerCase()}, ${text("name")}, ${invite.role}, ${hash}) returning id`;
      return user.id as number;
    });
  } catch (e) {
    if ((e as { code?: string }).code === "23505") return { error: w.taken };
    throw e;
  }
  if (!id) return { error: w.expired };
  await startSession(id);
  redirect("/");
}

export default async function Invite({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const w = await words();
  const [invite] = await sql`select user_id from invites where token_hash = ${hashToken(token)} and expires_at > now()`;
  if (!invite) return <><h1>{w.deadLink}</h1><p>{w.expired}</p></>;
  return (
    <>
      <h1>{invite.user_id ? w.choosePassword : w.createAccount}</h1>
      <p className="muted">{w.passwordHelp}</p>
      <ActionForm action={accept.bind(null, token)} button={w.saveSignIn} className="stack">
        {!invite.user_id && <label>{w.name}<input name="name" autoComplete="name" required /></label>}
        {!invite.user_id && <label>{w.email}<input name="email" type="email" autoComplete="username" required /></label>}
        <label>{w.password}<input name="password" type="password" autoComplete="new-password" minLength={10} required /></label>
      </ActionForm>
    </>
  );
}
