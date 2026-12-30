"use server";
import { cookies } from "next/headers";
import { currentUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { allowed, COOKIES } from "@/lib/prefs";
import type { Prefs } from "@/lib/theme";

/** Saves one setting to the account, and on this device for the sign-in page. Changing a cookie also redraws the page. */
export async function savePref(key: keyof Prefs, value: string) {
  if (!Object.hasOwn(COOKIES, key) || !allowed(key, value)) return;
  const user = await currentUser();
  if (user) await sql`update users set ${sql({ [key]: value })} where id = ${user.id}`;
  (await cookies()).set(COOKIES[key], value, { path: "/", maxAge: 31536000, sameSite: "lax" });
}
