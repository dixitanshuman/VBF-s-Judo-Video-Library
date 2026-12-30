import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { words } from "@/lib/prefs";
import { Roster, type Judoka } from "./roster";

export default async function Home() {
  await requireUser();
  const w = await words();
  const judoka = await sql<Judoka[]>`
    select a.id, a.name, a.state, a.gender, a.level, a.weight_class as weight, a.photo_key as photo, count(m.id)::int as matches,
      (count(*) filter (where m.result = 'Won'))::int as won, (count(*) filter (where m.result = 'Lost'))::int as lost
    from athletes a left join matches m on m.athlete_id = a.id
    where a.current group by a.id order by count(m.id) desc, a.name`;
  return (
    <div className="home">
      <section className="hero">
        <span className="brush" aria-hidden="true" />
        <h1 className="title"><span>VBF</span> <b data-text={w.judoka}>{w.judoka}</b></h1>
        <p>{w.lead}</p>
      </section>
      <Roster judoka={[...judoka]} />
    </div>
  );
}
