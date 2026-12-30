import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { sql } from "./db";

const COOKIE = "vbf_session";
const DAYS = 14;
const derive = promisify(scrypt) as (p: string, s: Buffer, n: number) => Promise<Buffer>;

export type User = { id: number; name: string; email: string; role: "admin" | "viewer"; language: string | null; mode: string | null; palette: string | null };
export const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");
export const newToken = () => randomBytes(32).toString("base64url");

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return `${salt.toString("hex")}:${(await derive(password, salt, 64)).toString("hex")}`;
}

export async function checkPassword(password: string, stored: string | undefined) {
  // Do the same work for an unknown email, so timing does not reveal who has an account.
  const [salt, hash] = (stored ?? `${"0".repeat(32)}:${"0".repeat(128)}`).split(":").map((h) => Buffer.from(h, "hex"));
  return timingSafeEqual(await derive(password, salt, 64), hash) && !!stored;
}

export async function startSession(userId: number) {
  const token = newToken();
  await sql`delete from sessions where expires_at < now()`;
  await sql`insert into sessions values (${hashToken(token)}, ${userId}, now() + make_interval(days => ${DAYS}))`;
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: DAYS * 86400,
  });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await sql`delete from sessions where token_hash = ${hashToken(token)}`;
  jar.delete(COOKIE);
}

export const currentUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const [user] = await sql<User[]>`
    select u.id, u.name, u.email, u.role, u.language, u.mode, u.palette from sessions s join users u on u.id = s.user_id
    where s.token_hash = ${hashToken(token)} and s.expires_at > now() and u.active`;
  return user ?? null;
});

export async function requireUser() {
  return (await currentUser()) ?? redirect("/login");
}

export async function requireAdmin() {
  const user = await requireUser();
  return user.role === "admin" ? user : redirect("/");
}
