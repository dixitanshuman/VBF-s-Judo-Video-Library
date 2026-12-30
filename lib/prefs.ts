import { cache } from "react";
import { cookies } from "next/headers";
import { currentUser } from "./auth";
import { MODES, PALETTES, type Prefs } from "./theme";
import { LANGUAGES } from "./text";
import { WORDS } from "./words";

export const COOKIES: Record<keyof Prefs, string> = { language: "vbf_language", mode: "vbf_theme", palette: "vbf_palette" };
const LISTS = { language: Object.keys(LANGUAGES), mode: MODES, palette: PALETTES } as Record<keyof Prefs, readonly string[]>;
export const allowed = (key: keyof Prefs, value: unknown): value is string => typeof value === "string" && LISTS[key].includes(value);

/** The signed-in person's settings. Anything they never chose, and the sign-in page, falls back to this device's last choice. */
export const prefs = cache(async (): Promise<Prefs> => {
  const [user, jar] = [await currentUser(), await cookies()];
  const read = (key: keyof Prefs, otherwise: string) => [user?.[key], jar.get(COOKIES[key])?.value].find((v) => allowed(key, v)) ?? otherwise;
  return { language: read("language", "en"), mode: read("mode", "auto"), palette: read("palette", "arena") } as Prefs;
});
export const words = async () => WORDS[(await prefs()).language];
