import type { Words } from "./words";

export const LANGUAGES = { en: "English", hi: "हिन्दी", gu: "ગુજરાતી", ja: "日本語", es: "Español", ka: "ქართული" };
export type Language = keyof typeof LANGUAGES;

/** Puts values into the {gaps} of a text. */
export const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (_, k) => String(values[k] ?? ""));
/** Picks the form for one or for many, and puts the number in. */
export const count = (text: string, n: number) => fill(text.split("|")[n === 1 ? 0 : 1], { n });

/** Translates a level, round, result or event name from the database. One it does not know stays as recorded. */
export function term(w: Words, value: string | null | undefined): string {
  if (!value) return "";
  const known = (k: string) => (Object.hasOwn(w, k) ? w[k as keyof Words] : undefined);
  const round = value.match(/^Round (\d+)$/), event = value.match(/^(.+) (\d{4})$/);
  if (round) return fill(w.roundN, { n: round[1] });
  if (event && known(event[1])) return `${known(event[1])} ${event[2]}`;
  return known(value) ?? value;
}
