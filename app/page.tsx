import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { Roster, type Judoka } from "./roster";

// The looks being compared. The first is what people see; the others open with ?look=.
const LOOKS = ["belt", "tatami", "arena", "crest"];

export default async function Home({ searchParams }: { searchParams: Promise<{ look?: string }> }) {
  await requireUser();
  const { look } = await searchParams;
  const judoka = await sql<Judoka[]>`
    select a.id, a.name, a.state, a.gender, a.level, a.weight_class as weight, count(m.id)::int as matches,
      (count(*) filter (where m.result = 'Won'))::int as won, (count(*) filter (where m.result = 'Lost'))::int as lost
    from athletes a left join matches m on m.athlete_id = a.id
    where a.current group by a.id order by count(m.id) desc, a.name`;
  return (
    <div className="home" data-look={look && LOOKS.includes(look) ? look : LOOKS[0]}>
      <section className="hero">
        <h1>VBF judoka</h1><p>Pick an athlete to watch their matches.</p>
      </section>
      <Roster judoka={[...judoka]} />
    </div>
  );
}
