import postgres from "postgres";

const g = globalThis as { _sql?: postgres.Sql };
export const sql = (g._sql ??= postgres(process.env.DATABASE_URL ?? "", { prepare: false, max: 3, idle_timeout: 20 }));

export type Match = {
  id: number; event: string; event_id: number; athlete: string; athlete_id: number; state: string;
  weight_class: string; round: string; contest_no: number | null; mat: string | null; opponent: string;
  result: string | null; contest_seconds: number | null; note: string | null; youtube_id: string | null;
  youtube_start: number | null; youtube_end: number | null; video_key: string | null; video_seconds: number | null;
};

export const clock = (s: number | null) =>
  s == null ? "" : `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;

/** The medal that a bout decided, if it did. */
export const medal = (m: Pick<Match, "round" | "result">) =>
  m.round === "Final" ? (m.result === "Won" ? "gold" : m.result === "Lost" ? "silver" : "") : m.round === "Bronze" && m.result === "Won" ? "bronze" : "";
