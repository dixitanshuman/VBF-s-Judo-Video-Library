import { cookies } from "next/headers";
import { hashToken, newToken } from "./auth";
import { sql } from "./db";

// The Android widget has its own key, which can only read the list of matches. This cookie remembers, by its hash, the key that
// this phone made, so that connecting again replaces it and signing out on this phone removes it.
const COOKIE = "vbf_widget";

export async function newWidgetKey(userId: number) {
  const key = newToken(), hash = hashToken(key), jar = await cookies();
  await sql.begin(async (tx) => {
    await tx`delete from widget_keys where user_id = ${userId} and token_hash = ${jar.get(COOKIE)?.value ?? ""}`;
    await tx`insert into widget_keys (token_hash, user_id) values (${hash}, ${userId})`;
    // Enough for everyone's phones. Older ones are keys that no widget uses any more.
    await tx`delete from widget_keys where user_id = ${userId} and token_hash not in
      (select token_hash from widget_keys where user_id = ${userId} order by created_at desc, token_hash = ${hash} desc limit 5)`;
  });
  jar.set(COOKIE, hash, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 400 * 86400 });
  return key;
}

export async function dropWidgetKey() {
  const jar = await cookies(), hash = jar.get(COOKIE)?.value;
  if (hash) await sql`delete from widget_keys where token_hash = ${hash}`;
  jar.delete(COOKIE);
}
