import { requireUser } from "@/lib/auth";
import { clock, medal, sql, type Match } from "@/lib/db";
import { words } from "@/lib/prefs";
import { Board, type Bout, type Competition } from "./board";

type Row = Match & { slug: string; gender: string | null; level: string | null; photo: string | null };

export default async function Competitions() {
  await requireUser();
  const w = await words();
  const events = await sql<Competition[]>`select slug, name, year from events order by year desc, name`;
  const rows = await sql<Row[]>`
    select m.id, m.athlete_id, m.weight_class, m.round, m.opponent, m.result, m.contest_seconds, e.slug,
      a.name as athlete, a.state, a.gender, a.level, a.photo_key as photo
    from matches m join events e on e.id = m.event_id join athletes a on a.id = m.athlete_id
    order by a.name, m.contest_no nulls last, m.youtube_start, m.id`;
  const bouts: Bout[] = rows.map((m) => ({
    id: m.id, competition: m.slug, athleteId: m.athlete_id, athlete: m.athlete, state: m.state, gender: m.gender ?? "", level: m.level ?? "", photo: m.photo,
    weight: m.weight_class, round: m.round, opponent: m.opponent, result: m.result ?? "", time: clock(m.contest_seconds), medal: medal(m),
  }));
  return (
    <div className="events">
      <h1>{w.competitions}</h1>
      <p className="muted">{w.competitionLead}</p>
      <Board competitions={[...events]} bouts={bouts} />
    </div>
  );
}
