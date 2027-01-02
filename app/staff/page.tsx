import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { hashToken, newToken, requireAdmin } from "@/lib/auth";
import { sql } from "@/lib/db";
import { words } from "@/lib/prefs";
import { ActionForm, type State } from "../form";

async function link(userId: number | null): Promise<State> {
  const token = newToken();
  await sql`delete from invites where expires_at < now() or user_id = ${userId}`;
  await sql`insert into invites values (${hashToken(token)}, 'viewer', ${userId}, now() + interval '7 days')`;
  const host = (await headers()).get("host");
  return { label: (await words()).linkReady, secret: `https://${host}/invite/${token}` };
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
  if (!active) {
    await sql`delete from sessions where user_id = ${userId}`;
    await sql`delete from widget_keys where user_id = ${userId}`;
  }
  revalidatePath("/staff");
}

async function uploadKey(): Promise<State> {
  "use server";
  const me = await requireAdmin();
  const token = newToken();
  await sql`insert into upload_keys (token_hash, user_id) values (${hashToken(token)}, ${me.id})
    on conflict (user_id) do update set token_hash = excluded.token_hash, created_at = now()`;
  return { label: (await words()).keyReady, secret: token };
}

export default async function Staff() {
  const me = await requireAdmin();
  const w = await words();
  const users = await sql`select id, name, email, role, active from users order by active desc, name`;
  return (
    <>
      <h1>{w.staff}</h1>
      <div className="table people"><table>
        <thead><tr>{[w.name, w.email, w.access, w.password, w.status].map((t) => <th key={t}>{t}</th>)}</tr></thead>
        <tbody>{users.map((u) => (
          <tr key={u.id}>
            <td>{u.name}</td><td>{u.email}</td><td>{u.role === "admin" ? w.admin : w.viewer}</td>
            <td><ActionForm action={reset.bind(null, u.id)} button={w.newPassword} /></td>
            <td>{u.id === me.id ? w.you : (
              <form action={setActive.bind(null, u.id, !u.active)}><button>{u.active ? w.turnOff : w.restore}</button></form>
            )}</td>
          </tr>
        ))}</tbody>
      </table></div>
      <h2>{w.invite}</h2>
      <p className="muted">{w.inviteHelp}</p>
      <ActionForm action={invite} button={w.createInvite} />
      <h2>{w.uploadKey}</h2>
      <p className="muted">{w.uploadHelp}</p>
      <ActionForm action={uploadKey} button={w.createKey} />
    </>
  );
}
