import { currentUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { signedUrl, storageReady } from "@/lib/r2";

// Photos are sent through the site, not by link, so only signed-in people can open one.
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await currentUser())) return new Response("Sign in first", { status: 401 });
  const { id } = await params;
  const [a] = /^\d{1,9}$/.test(id) ? await sql`select photo_key from athletes where id = ${id}` : [];
  const file = a?.photo_key && storageReady ? await fetch(await signedUrl("GET", a.photo_key, 60), { cache: "no-store" }) : null;
  if (!file?.ok) return new Response("No photo", { status: 404 });
  // The page adds the photo's own fingerprint to the address, so a new photo is a new address.
  return new Response(file.body, { headers: { "Content-Type": "image/webp", "Cache-Control": "private, max-age=604800, immutable" } });
}
