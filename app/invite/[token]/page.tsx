import { redirect } from "next/navigation";
import { hashPassword, hashToken, startSession } from "@/lib/auth";
import { sql } from "@/lib/db";
import { ActionForm, type State } from "../../form";

async function accept(token: string, _: State, form: FormData): Promise<State> {
  "use server";
  const text = (k: string) => String(form.get(k) ?? "").trim().slice(0, 200);
  const password = String(form.get("password") ?? "");
  if (password.length < 10 || password.length > 200) return { error: "Use a password of at least 10 characters." };
  const hash = await hashPassword(password);
  let id: number | null;
  try {
    id = await sql.begin(async (tx) => {
      const [invite] = await tx`delete from invites where token_hash = ${hashToken(token)} and expires_at > now() returning role, user_id`;
      if (!invite) return null;
      if (invite.user_id) {
        await tx`update users set password_hash = ${hash} where id = ${invite.user_id}`;
        await tx`delete from sessions where user_id = ${invite.user_id}`;
        return invite.user_id as number;
      }
      const [user] = await tx`insert into users (email, name, role, password_hash)
        values (${text("email").toLowerCase()}, ${text("name")}, ${invite.role}, ${hash}) returning id`;
      return user.id as number;
    });
  } catch (e) {
    if ((e as { code?: string }).code === "23505") return { error: "That email already has an account. Sign in instead." };
    throw e;
  }
  if (!id) return { error: "This link has expired or was already used. Ask an admin for a new one." };
  await startSession(id);
  redirect("/");
}

export default async function Invite({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [invite] = await sql`select user_id from invites where token_hash = ${hashToken(token)} and expires_at > now()`;
  if (!invite) return <><h1>This link no longer works</h1><p>It has expired or was already used. Ask a library admin for a new one.</p></>;
  return (
    <>
      <h1>{invite.user_id ? "Choose a new password" : "Create your account"}</h1>
      <p className="muted">Use at least 10 characters for the password.</p>
      <ActionForm action={accept.bind(null, token)} button="Save and sign in" className="stack">
        {!invite.user_id && <label>Name<input name="name" autoComplete="name" required /></label>}
        {!invite.user_id && <label>Email<input name="email" type="email" autoComplete="username" required /></label>}
        <label>Password<input name="password" type="password" autoComplete="new-password" minLength={10} required /></label>
      </ActionForm>
    </>
  );
}
