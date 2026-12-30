import { Archivo } from "next/font/google";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { checkPassword, currentUser, startSession } from "@/lib/auth";
import { sql } from "@/lib/db";
import { ActionForm, type State } from "../form";
import { Fields } from "./fields";
import { Scene } from "./scene";
import logo from "./vbf-logo.png";

const display = Archivo({ subsets: ["latin"], weight: "800" });

async function signIn(_: State, form: FormData): Promise<State> {
  "use server";
  const email = String(form.get("email") ?? "").trim().toLowerCase().slice(0, 200);
  const password = String(form.get("password") ?? "").slice(0, 200);
  const ip = (await headers()).get("x-real-ip") ?? "unknown";
  await sql`delete from login_failures where at < now() - interval '15 minutes'`;
  const [{ mine, all }] = await sql`
    select count(*) filter (where email = ${email})::int as mine, count(*)::int as all from login_failures where ip = ${ip}`;
  if (mine >= 8 || all >= 40) return { error: "Too many attempts. Try again in 15 minutes." };
  const [user] = await sql`select id, password_hash from users where email = ${email} and active`;
  if (!(await checkPassword(password, user?.password_hash))) {
    await sql`insert into login_failures (email, ip) values (${email}, ${ip})`;
    return { error: "That email and password don't match." };
  }
  await startSession(user.id);
  redirect("/");
}

export default async function Login() {
  if (await currentUser()) redirect("/");
  return (
    <div className="login">
      <Scene />
      <section>
        <img className="logo" src={logo.src} width={104} height={104} alt="Vijayi Bharat Gujarat" />
        <h1 className={display.className}>VBF x Judo Video Library</h1>
        <p>Sign in to watch and download match clips.</p>
        <ActionForm action={signIn} button="Sign in" className="stack"><Fields /></ActionForm>
        <p className="muted">Need an account or forgot your password? Ask a library admin for a link.</p>
      </section>
    </div>
  );
}
