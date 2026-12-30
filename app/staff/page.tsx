import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { hashToken, newToken, requireAdmin } from "@/lib/auth";
import { sql } from "@/lib/db";
import { ActionForm, type State } from "../form";

async function link(userId: number | null): Promise<State> {
  const token = newToken();
  await sql`delete from invites where expires_at < now() or user_id = ${userId}`;
  await sql`insert into invites values (${hashToken(token)}, 'viewer', ${userId}, now() + interval '7 days')`;
  const host = (await headers()).get("host");
  return { label: "Send this link privately. It works once, for 7 days.", secret: `https://${host}/invite/${token}` };
}

// There is one admin. Everyone invited can only watch and download.
async function invite(_: State): Promise<State> {
  "use server";
  await requireAdmin();
  return link(null);
}

async function reset(userId: number, _: State): Promise<State> {
  "use server";
  await requireAdmin();
  return link(userId);
}

async function setActive(userId: number, active: boolean) {
  "use server";
  const me = await requireAdmin();
  if (me.id === userId) return;
  await sql`update users set active = ${active} where id = ${userId}`;
  if (!active) await sql`delete from sessions where user_id = ${userId}`;
  revalidatePath("/staff");
}

async function uploadKey(): Promise<State> {
  "use server";
  const me = await requireAdmin();
  const token = newToken();
  await sql`insert into upload_keys (token_hash, user_id) values (${hashToken(token)}, ${me.id})
    on conflict (user_id) do update set token_hash = excluded.token_hash, created_at = now()`;
  return { label: "Paste this into the upload window. It is shown only once.", secret: token };
}

export default async function Staff() {
  const me = await requireAdmin();
  const users = await sql`select id, name, email, role, active from users order by active desc, name`;
  return (
    <>
      <h1>Staff</h1>
      <div className="table"><table>
        <thead><tr><th>Name</th><th>Email</th><th>Access</th><th>Password</th><th>Status</th></tr></thead>
        <tbody>{users.map((u) => (
          <tr key={u.id}>
            <td>{u.name}</td><td>{u.email}</td><td>{u.role === "admin" ? "Admin" : "Viewer"}</td>
            <td><ActionForm action={reset.bind(null, u.id)} button="New password link" /></td>
            <td>{u.id === me.id ? "You" : (
              <form action={setActive.bind(null, u.id, !u.active)}><button>{u.active ? "Turn off access" : "Restore access"}</button></form>
            )}</td>
          </tr>
        ))}</tbody>
      </table></div>
      <h2>Invite staff</h2>
      <p className="muted">They can watch and download matches. Only you can see this page.</p>
      <ActionForm action={invite} button="Create invitation link" />
      <h2>Upload key</h2>
      <p className="muted">The upload script asks for this key once. A new key replaces your old one.</p>
      <ActionForm action={uploadKey} button="Create upload key" />
    </>
  );
}
