import { Archivo } from "next/font/google";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { checkPassword, currentUser, startSession } from "@/lib/auth";
import { sql } from "@/lib/db";
import { words } from "@/lib/prefs";
import { ActionForm, type State } from "../form";
import { Fields } from "./fields";
import { Scene } from "./scene";
import logo from "./vbf-logo.png";

const display = Archivo({ subsets: ["latin"], weight: "800" });

async function signIn(widget: boolean, _: State, form: FormData): Promise<State> {
  "use server";
  const w = await words();
  const email = String(form.get("email") ?? "").trim().toLowerCase().slice(0, 200);
  const password = String(form.get("password") ?? "").slice(0, 200);
  const ip = (await headers()).get("x-real-ip") ?? "unknown";
  await sql`delete from login_failures where at < now() - interval '15 minutes'`;
  const [{ mine, all }] = await sql`
    select count(*) filter (where email = ${email})::int as mine, count(*)::int as all from login_failures where ip = ${ip}`;
  if (mine >= 8 || all >= 40) return { error: w.tooMany };
  const [user] = await sql`select id, password_hash from users where email = ${email} and active`;
  if (!(await checkPassword(password, user?.password_hash))) {
    await sql`insert into login_failures (email, ip) values (${email}, ${ip})`;
    return { error: w.wrong };
  }
  await startSession(user.id);
  redirect(widget ? "/settings?widget=1" : "/");
}

export default async function Login({ searchParams }: { searchParams: Promise<{ widget?: string }> }) {
  const widget = (await searchParams).widget === "1";
  if (await currentUser()) redirect(widget ? "/settings?widget=1" : "/");
  const w = await words();
  return (
    <div className="login">
      <Scene />
      <section>
        <img className="logo" src={logo.src} width={104} height={104} alt="Vijayi Bharat Gujarat" />
        <h1 className={display.className}>{w.site}</h1>
        <p>{w.signInLead}</p>
        <ActionForm action={signIn.bind(null, widget)} button={w.signIn} className="stack"><Fields /></ActionForm>
        <p className="muted">{w.needAccount}</p>
      </section>
    </div>
  );
}
